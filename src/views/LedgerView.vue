<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ExpenseEditorModal from '@/components/ledger/ExpenseEditorModal.vue';
import LedgerFilterBar from '@/components/ledger/LedgerFilterBar.vue';
import LedgerTable from '@/components/ledger/LedgerTable.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseEmptyState from '@/components/ui/BaseEmptyState.vue';
import BaseStatTile from '@/components/ui/BaseStatTile.vue';
import { useBudgetFilter } from '@/composables/useBudgetFilter';
import { useBudgetStore } from '@/composables/useBudgetStore';
import { useEditMode } from '@/composables/useEditMode';
import { useSectionReveal } from '@/composables/useMotion';
import type { ComputedMonthlyRecord, MonthlyExpenseRecord } from '@/types/budget';
import { generateMonthlyRecordsCsv, triggerTextFileDownload } from '@/utils/exporters';
import { formatCurrency } from '@/utils/formatters';

const store = useBudgetStore();
const editMode = useEditMode();
const pageRef = ref<HTMLElement | null>(null);
useSectionReveal(pageRef);

const {
  filter,
  filteredRecords,
  summaryMetrics,
  activeFilterCount,
  toggleCategory,
  selectAllCategories,
  selectLivingOnlyCategories,
  resetFilters,
} = useBudgetFilter(
  () => store.monthlyRecords.value,
  () => store.mortgageConfig.value,
);

const viewMode = ref<'table' | 'cards'>('table');
const editorOpen = ref(false);
const editingRecord = ref<MonthlyExpenseRecord | null>(null);

watch(editMode.isEditMode, (enabled) => {
  if (!enabled) {
    editorOpen.value = false;
  }
});

const existingIds = computed(() => store.monthlyRecords.value.map((rec) => rec.id));

function openEdit(record: ComputedMonthlyRecord): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  editingRecord.value = store.monthlyRecords.value.find((item) => item.id === record.id) ?? null;
  editorOpen.value = true;
}

function openCreate(): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  editingRecord.value = null;
  editorOpen.value = true;
}

function handleSave(record: MonthlyExpenseRecord, applyRateToFuture: boolean): void {
  store.upsertMonthlyRecord(record, applyRateToFuture);
  editorOpen.value = false;
}

function handleDelete(id: string): void {
  store.deleteMonthlyRecord(id);
  editorOpen.value = false;
}

function handleExportFilteredCsv(): void {
  const csv = generateMonthlyRecordsCsv(filteredRecords.value);
  triggerTextFileDownload(
    csv,
    `振翔收支篩選明細_${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8',
  );
}
</script>

<template>
  <div ref="pageRef" class="space-y-6">
    <header data-reveal class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-ink font-serif text-2xl font-bold sm:text-3xl">月度帳本與多維度篩選</h1>
        <p class="text-ink-secondary mt-1 text-sm">
          支援依日期區間、支出項目、金額區間與關鍵字即時過濾，所有篩選條件自動同步至網址列
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <div
          class="border-border bg-surface inline-flex rounded-[var(--radius-control)] border p-0.5 text-xs"
          role="group"
          aria-label="檢視模式切換"
        >
          <button
            type="button"
            class="cursor-pointer rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 font-medium transition-colors"
            :class="
              viewMode === 'table'
                ? 'bg-brand text-ink-inverse'
                : 'text-ink-secondary hover:text-ink'
            "
            @click="viewMode = 'table'"
          >
            總覽表
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 font-medium transition-colors"
            :class="
              viewMode === 'cards'
                ? 'bg-brand text-ink-inverse'
                : 'text-ink-secondary hover:text-ink'
            "
            @click="viewMode = 'cards'"
          >
            卡片檢視
          </button>
        </div>

        <BaseButton size="sm" variant="secondary" @click="handleExportFilteredCsv">
          匯出篩選 CSV
        </BaseButton>
        <BaseButton v-if="editMode.isEditMode.value" size="sm" @click="openCreate">
          + 新增月份紀錄
        </BaseButton>
      </div>
    </header>

    <!-- 多維度篩選器 -->
    <div data-reveal>
      <LedgerFilterBar
        :filter="filter"
        :available-years="store.availableYears.value"
        :active-years="store.activeYears.value"
        :active-filter-count="activeFilterCount"
        :result-count="filteredRecords.length"
        @update:query="filter.query = $event"
        @update:year="filter.year = $event"
        @update:from-month="filter.fromMonth = $event"
        @update:to-month="filter.toMonth = $event"
        @update:min-amount="filter.minAmount = $event"
        @update:max-amount="filter.maxAmount = $event"
        @update:only-active="filter.onlyActive = $event"
        @update:sort-by="filter.sortBy = $event"
        @toggle-category="toggleCategory"
        @select-all-categories="selectAllCategories"
        @select-living-only="selectLivingOnlyCategories"
        @reset="resetFilters"
      />
    </div>

    <!-- 篩選即時統計摘要 -->
    <section data-reveal class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <BaseStatTile
        label="所選項目合計"
        :value="formatCurrency(summaryMetrics.totalSelected)"
        :subtext="`涵蓋 ${summaryMetrics.recordCount} 期・已選 ${filter.categories.length} 項支出`"
        accent-color="var(--color-brand)"
      />
      <BaseStatTile
        label="篩選區間生活合計"
        :value="formatCurrency(summaryMetrics.totalLiving)"
        :subtext="`已入帳月均 ${formatCurrency(summaryMetrics.averageLivingPerActiveMonth)}`"
        accent-color="var(--color-cat-management)"
      />
      <BaseStatTile
        label="篩選區間房貸合計"
        :value="formatCurrency(summaryMetrics.totalMortgage)"
        :subtext="`含房貸總計 ${formatCurrency(summaryMetrics.totalGrand)}`"
        accent-color="var(--color-cat-mortgage)"
      />
      <BaseStatTile
        label="最高生活支出月份"
        :value="
          summaryMetrics.peakLivingRecord
            ? formatCurrency(summaryMetrics.peakLivingRecord.livingTotal)
            : '$0'
        "
        :subtext="
          summaryMetrics.peakLivingRecord
            ? `${summaryMetrics.peakLivingRecord.id}${summaryMetrics.peakLivingRecord.extraNote ? `・${summaryMetrics.peakLivingRecord.extraNote}` : ''}`
            : '無已入帳資料'
        "
        accent-color="var(--color-accent)"
      />
    </section>

    <!-- 帳本主列表 -->
    <section data-reveal>
      <LedgerTable
        v-if="filteredRecords.length > 0"
        :records="filteredRecords"
        :summary="summaryMetrics"
        :selected-categories="filter.categories"
        :view-mode="viewMode"
        :editable="editMode.isEditMode.value"
        @edit="openEdit"
      />
      <BaseEmptyState
        v-else
        title="找不到符合篩選條件的月份紀錄"
        description="請嘗試放寬日期範圍、金額區間、關鍵字或支出項目勾選條件。"
      >
        <template #action>
          <BaseButton variant="secondary" @click="resetFilters">重設所有篩選條件</BaseButton>
        </template>
      </BaseEmptyState>
    </section>

    <ExpenseEditorModal
      :open="editMode.isEditMode.value && editorOpen"
      :record="editingRecord"
      :mortgage-config="store.mortgageConfig.value"
      :default-rate="store.latestKnownMortgageRate.value"
      :existing-ids="existingIds"
      @close="editorOpen = false"
      @save="handleSave"
      @delete="handleDelete"
    />
  </div>
</template>
