<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import AnnualExpenseModal from '@/components/annual/AnnualExpenseModal.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseEmptyState from '@/components/ui/BaseEmptyState.vue';
import BaseStatTile from '@/components/ui/BaseStatTile.vue';
import { useBudgetStore } from '@/composables/useBudgetStore';
import { useEditMode } from '@/composables/useEditMode';
import { useSectionReveal } from '@/composables/useMotion';
import type { AnnualExpenseCategory, AnnualFixedExpense } from '@/types/budget';
import { buildAnnualDueCalendar, computeAnnualFixedTotals } from '@/utils/budgetStats';
import { formatCurrency } from '@/utils/formatters';

const store = useBudgetStore();
const editMode = useEditMode();
const pageRef = ref<HTMLElement | null>(null);
useSectionReveal(pageRef);

const selectedCategory = ref<'all' | AnnualExpenseCategory>('all');
const selectedMonth = ref<number | null>(null);
const keyword = ref('');
const targetApplyYear = ref(2027);

const modalOpen = ref(false);
const editingItem = ref<AnnualFixedExpense | null>(null);

watch(editMode.isEditMode, (enabled) => {
  if (!enabled) {
    modalOpen.value = false;
  }
});

const filteredItems = computed(() => {
  const q = keyword.value.trim().toLowerCase();
  return store.annualFixedExpenses.value.filter((item) => {
    if (selectedCategory.value !== 'all' && item.category !== selectedCategory.value) {
      return false;
    }
    if (selectedMonth.value !== null && item.dueMonth !== selectedMonth.value) {
      return false;
    }
    if (q !== '' && !`${item.category} ${item.name} ${item.note}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
});

const allTotals = computed(() => computeAnnualFixedTotals(store.annualFixedExpenses.value));
const filteredTotals = computed(() => computeAnnualFixedTotals(filteredItems.value));
const calendarBuckets = computed(() => buildAnnualDueCalendar(store.annualFixedExpenses.value));

const maxBucketAmount = computed(() => {
  let max = 0;
  for (const b of calendarBuckets.value) {
    if (b.totalAmount > max) max = b.totalAmount;
  }
  return max || 1;
});

function categoryTone(category: AnnualExpenseCategory): 'brand' | 'accent' | 'neutral' {
  if (category === '稅') return 'accent';
  if (category === '保險') return 'brand';
  return 'neutral';
}

function openCreate(): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  editingItem.value = null;
  modalOpen.value = true;
}

function openEdit(item: AnnualFixedExpense): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  editingItem.value = item;
  modalOpen.value = true;
}

function handleSave(item: AnnualFixedExpense): void {
  store.upsertAnnualExpense(item);
  modalOpen.value = false;
}

function handleDelete(id: string): void {
  store.deleteAnnualExpense(id);
  modalOpen.value = false;
}

function handleApplyToMonth(item: AnnualFixedExpense): void {
  if (!editMode.isEditMode.value || item.annualAmount <= 0) {
    return;
  }
  store.applyAnnualExpenseToMonth(item, targetApplyYear.value);
}

const categoryTabs: readonly { id: 'all' | AnnualExpenseCategory; label: string }[] = [
  { id: 'all', label: '全部類別' },
  { id: '稅', label: '稅' },
  { id: '保險', label: '保險' },
  { id: 'AI', label: 'AI 訂閱' },
];
</script>

<template>
  <div ref="pageRef" class="space-y-6">
    <header data-reveal class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-ink font-serif text-2xl font-bold sm:text-3xl">年度固定支出與月均攤提</h1>
        <p class="text-ink-secondary mt-1 text-sm">
          對應原試算表「年度支出」分頁（稅／保險／AI），掌握全年大額繳費月份並可一鍵入帳至月度帳本之「額外支出」
        </p>
      </div>
      <BaseButton v-if="editMode.isEditMode.value" @click="openCreate">
        + 新增年度支出項目
      </BaseButton>
    </header>

    <!-- 摘要指標 -->
    <section data-reveal class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <BaseStatTile
        label="年度固定支出年繳總計"
        :value="formatCurrency(allTotals.totalAnnual)"
        :subtext="`共 ${store.annualFixedExpenses.value.length} 筆年度計畫項目`"
        accent-color="var(--color-brand)"
      />
      <BaseStatTile
        label="每月應提撥平均金額（÷12）"
        :value="`${formatCurrency(allTotals.monthlyAverage)} / 月`"
        subtext="對應試算表年度支出月平均攤提"
        accent-color="var(--color-accent)"
      />
      <BaseStatTile
        label="目前篩選項目年繳合計"
        :value="formatCurrency(filteredTotals.totalAnnual)"
        :subtext="`篩選月均 ${formatCurrency(filteredTotals.monthlyAverage)} / 月（${filteredItems.length} 筆）`"
        accent-color="var(--color-cat-extra)"
      />
    </section>

    <!-- 12 個月繳費熱度行事曆 -->
    <BaseCard data-reveal padding="md">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-ink font-serif text-lg font-bold">12 個月繳費高峰分布</h2>
          <p class="text-ink-secondary text-xs">點擊任一月份方塊即可篩選當月應繳項目</p>
        </div>
        <BaseButton
          v-if="selectedMonth !== null"
          size="sm"
          variant="ghost"
          @click="selectedMonth = null"
        >
          清除月份篩選（{{ selectedMonth }} 月）
        </BaseButton>
      </div>

      <div class="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
        <button
          v-for="bucket in calendarBuckets"
          :key="bucket.month"
          type="button"
          class="cursor-pointer rounded-[var(--radius-control)] border p-3 text-left transition-colors"
          :class="
            selectedMonth === bucket.month
              ? 'border-brand bg-brand-soft'
              : 'border-border bg-surface-muted/40 hover:bg-surface-muted'
          "
          @click="selectedMonth = selectedMonth === bucket.month ? null : bucket.month"
        >
          <div class="flex items-center justify-between text-xs">
            <span class="text-ink font-mono font-bold">{{ bucket.month }} 月</span>
            <span class="text-ink-muted text-[11px]">{{ bucket.items.length }} 項</span>
          </div>
          <p
            class="mt-1.5 font-serif text-sm font-bold tabular-nums"
            :class="bucket.totalAmount > 0 ? 'text-brand' : 'text-ink-muted'"
          >
            {{ formatCurrency(bucket.totalAmount) }}
          </p>
          <div class="bg-border/60 mt-2 h-1.5 w-full overflow-hidden rounded-full">
            <div
              class="bg-accent h-full rounded-full transition-all duration-300"
              :style="{ width: `${Math.round((bucket.totalAmount / maxBucketAmount) * 100)}%` }"
            />
          </div>
        </button>
      </div>
    </BaseCard>

    <!-- 篩選列與清單 -->
    <BaseCard data-reveal padding="md">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="tab in categoryTabs"
            :key="tab.id"
            type="button"
            class="cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors"
            :class="
              selectedCategory === tab.id
                ? 'border-brand bg-brand text-ink-inverse'
                : 'border-border bg-surface text-ink-secondary hover:bg-surface-muted'
            "
            @click="selectedCategory = tab.id"
          >
            {{ tab.label }}
          </button>

          <input
            v-model="keyword"
            type="search"
            placeholder="搜尋項目名稱..."
            aria-label="搜尋年度支出項目"
            class="border-border bg-surface text-ink placeholder:text-ink-muted focus:border-brand rounded-[var(--radius-control)] border px-3 py-1 text-xs focus:outline-none"
          />
        </div>

        <div
          v-if="editMode.isEditMode.value"
          class="text-ink-secondary flex items-center gap-2 text-xs"
        >
          <label for="apply-year">一鍵入帳目標年份：</label>
          <select
            id="apply-year"
            v-model.number="targetApplyYear"
            class="border-border bg-surface text-ink rounded-[var(--radius-control)] border px-2.5 py-1 font-mono text-xs"
          >
            <option v-for="y in [2025, 2026, 2027, 2028, 2029, 2030]" :key="y" :value="y">
              {{ y }} 年
            </option>
          </select>
        </div>
      </div>

      <div
        v-if="filteredItems.length > 0"
        class="border-border overflow-x-auto rounded-[var(--radius-control)] border"
      >
        <table class="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr
              class="border-border bg-surface-muted/80 text-ink-secondary border-b text-xs font-semibold"
            >
              <th class="px-3 py-2.5 text-left">類別</th>
              <th class="px-3 py-2.5 text-left">項目</th>
              <th class="px-3 py-2.5 text-right">年繳金額</th>
              <th class="px-3 py-2.5 text-center">繳費月份</th>
              <th class="px-3 py-2.5 text-right">月平均金額 (÷12)</th>
              <th v-if="editMode.isEditMode.value" class="px-3 py-2.5 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-border/70 divide-y tabular-nums">
            <tr
              v-for="item in filteredItems"
              :key="item.id"
              class="hover:bg-brand-soft/20 transition-colors"
            >
              <td class="px-3 py-2.5">
                <BaseBadge :tone="categoryTone(item.category)">{{ item.category }}</BaseBadge>
              </td>
              <td class="text-ink px-3 py-2.5 font-medium">
                {{ item.name }}
                <p v-if="item.note" class="text-ink-muted text-xs font-normal">{{ item.note }}</p>
              </td>
              <td class="text-ink px-3 py-2.5 text-right font-semibold">
                {{ formatCurrency(item.annualAmount) }}
              </td>
              <td class="text-ink-secondary px-3 py-2.5 text-center font-mono text-xs">
                {{ item.dueMonth }} 月
              </td>
              <td class="text-brand px-3 py-2.5 text-right">
                {{ formatCurrency(Math.round(item.annualAmount / 12)) }}
              </td>
              <td v-if="editMode.isEditMode.value" class="px-3 py-2.5 text-right">
                <div class="inline-flex items-center gap-1.5">
                  <BaseButton
                    size="sm"
                    variant="ghost"
                    :disabled="item.annualAmount <= 0"
                    @click="handleApplyToMonth(item)"
                  >
                    入帳至 {{ targetApplyYear }}/{{ String(item.dueMonth).padStart(2, '0') }}
                  </BaseButton>
                  <BaseButton size="sm" variant="secondary" @click="openEdit(item)">
                    編輯
                  </BaseButton>
                </div>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr
              class="border-border-strong bg-surface-muted text-ink border-t-2 font-bold tabular-nums"
            >
              <td colspan="2" class="px-3 py-3 text-left text-xs">篩選項目總計</td>
              <td class="px-3 py-3 text-right">{{ formatCurrency(filteredTotals.totalAnnual) }}</td>
              <td class="text-ink-muted px-3 py-3 text-center text-xs font-normal">—</td>
              <td class="text-brand px-3 py-3 text-right">
                {{ formatCurrency(filteredTotals.monthlyAverage) }}
              </td>
              <td v-if="editMode.isEditMode.value" class="px-3 py-3" />
            </tr>
          </tfoot>
        </table>
      </div>

      <BaseEmptyState
        v-else
        title="沒有符合條件的年度支出項目"
        description="請調整類別、月份或搜尋關鍵字，或新增一筆年度支出項目。"
      >
        <template #action>
          <BaseButton
            variant="secondary"
            @click="
              selectedCategory = 'all';
              selectedMonth = null;
              keyword = '';
            "
          >
            重設篩選
          </BaseButton>
        </template>
      </BaseEmptyState>
    </BaseCard>

    <AnnualExpenseModal
      :open="editMode.isEditMode.value && modalOpen"
      :item="editingItem"
      @close="modalOpen = false"
      @save="handleSave"
      @delete="handleDelete"
    />
  </div>
</template>
