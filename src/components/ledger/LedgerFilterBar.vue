<script setup lang="ts">
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import type { BudgetFilterState, ExpenseCategoryKey, LedgerSortOption } from '@/types/budget';
import { EXPENSE_CATEGORIES } from '@/utils/mortgage';

interface Props {
  filter: BudgetFilterState;
  availableYears: readonly number[];
  activeYears: readonly number[];
  activeFilterCount: number;
  resultCount: number;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:query': [value: string];
  'update:year': [value: string];
  'update:fromMonth': [value: string];
  'update:toMonth': [value: string];
  'update:minAmount': [value: number | null];
  'update:maxAmount': [value: number | null];
  'update:onlyActive': [value: boolean];
  'update:sortBy': [value: LedgerSortOption];
  toggleCategory: [key: ExpenseCategoryKey];
  selectAllCategories: [];
  selectLivingOnly: [];
  reset: [];
}>();

function onNumberInput(raw: string): number | null {
  if (raw.trim() === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : null;
}

function normalizeMonthInput(raw: string): string {
  // <input type="month"> 回傳 YYYY-MM，轉成系統標準 YYYY/MM
  return raw ? raw.replace('-', '/') : '';
}

function toHtmlMonthValue(ym: string): string {
  return ym ? ym.replace('/', '-') : '';
}
</script>

<template>
  <BaseCard padding="md">
    <div class="space-y-4">
      <!-- 第一列：搜尋、年度與日期範圍 -->
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
        <div class="lg:col-span-2">
          <label for="ledger-search" class="text-ink-secondary mb-1 block text-xs font-medium">
            關鍵字搜尋（月份／額外支出說明）
          </label>
          <input
            id="ledger-search"
            type="search"
            :value="props.filter.query"
            placeholder="例如：房屋稅、地價稅、2026/05、管理費..."
            class="border-border bg-surface text-ink placeholder:text-ink-muted focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
            @input="emit('update:query', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div>
          <label for="ledger-year" class="text-ink-secondary mb-1 block text-xs font-medium">
            年度快捷篩選
          </label>
          <select
            id="ledger-year"
            :value="props.filter.year"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
            @change="emit('update:year', ($event.target as HTMLSelectElement).value)"
          >
            <option value="active">僅顯示已入帳生活開銷（推薦）</option>
            <option value="all">全部 30 年（360 期）</option>
            <optgroup label="已入帳年度">
              <option v-for="y in props.activeYears" :key="`active-${y}`" :value="String(y)">
                {{ y }} 年
              </option>
            </optgroup>
            <optgroup label="所有年度">
              <option v-for="y in props.availableYears" :key="y" :value="String(y)">
                {{ y }} 年
              </option>
            </optgroup>
          </select>
        </div>

        <div>
          <label for="ledger-from" class="text-ink-secondary mb-1 block text-xs font-medium">
            起始月份
          </label>
          <input
            id="ledger-from"
            type="month"
            :value="toHtmlMonthValue(props.filter.fromMonth)"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
            @input="
              emit(
                'update:fromMonth',
                normalizeMonthInput(($event.target as HTMLInputElement).value),
              )
            "
          />
        </div>

        <div>
          <label for="ledger-to" class="text-ink-secondary mb-1 block text-xs font-medium">
            結束月份
          </label>
          <input
            id="ledger-to"
            type="month"
            :value="toHtmlMonthValue(props.filter.toMonth)"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
            @input="
              emit('update:toMonth', normalizeMonthInput(($event.target as HTMLInputElement).value))
            "
          />
        </div>
      </div>

      <!-- 第二列：支出項目複選膠囊 -->
      <div class="border-border/70 space-y-2 border-t pt-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-ink-secondary text-xs font-medium">
            支出項目過濾（勾選項目將同步影響下方統計合計與篩選結果）
          </span>
          <div class="flex items-center gap-2 text-xs">
            <button
              type="button"
              class="text-brand cursor-pointer font-medium hover:underline"
              @click="emit('selectAllCategories')"
            >
              全選 7 項
            </button>
            <span class="text-border-strong">|</span>
            <button
              type="button"
              class="text-brand cursor-pointer font-medium hover:underline"
              @click="emit('selectLivingOnly')"
            >
              僅 6 項生活開銷（不含房貸）
            </button>
          </div>
        </div>

        <div class="flex flex-wrap gap-2" role="group" aria-label="支出項目篩選">
          <button
            v-for="cat in EXPENSE_CATEGORIES"
            :key="cat.key"
            type="button"
            :aria-pressed="props.filter.categories.includes(cat.key)"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors"
            :class="
              props.filter.categories.includes(cat.key)
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-border bg-surface text-ink-muted hover:bg-surface-muted'
            "
            @click="emit('toggleCategory', cat.key)"
          >
            <span
              class="h-2.5 w-2.5 rounded-full"
              :style="{ backgroundColor: cat.colorVar }"
              aria-hidden="true"
            />
            {{ cat.label }}
          </button>
        </div>
      </div>

      <!-- 第三列：金額區間、排序與重設 -->
      <div class="border-border/70 flex flex-wrap items-end justify-between gap-3 border-t pt-3">
        <div class="flex flex-wrap items-end gap-3">
          <div>
            <label for="ledger-min" class="text-ink-secondary mb-1 block text-xs font-medium">
              所選小計最低金額
            </label>
            <input
              id="ledger-min"
              type="number"
              min="0"
              step="100"
              :value="props.filter.minAmount ?? ''"
              placeholder="不限"
              class="border-border bg-surface text-ink focus:border-brand w-32 rounded-[var(--radius-control)] border px-2.5 py-1.5 text-sm tabular-nums focus:outline-none"
              @input="
                emit('update:minAmount', onNumberInput(($event.target as HTMLInputElement).value))
              "
            />
          </div>

          <div>
            <label for="ledger-max" class="text-ink-secondary mb-1 block text-xs font-medium">
              所選小計最高金額
            </label>
            <input
              id="ledger-max"
              type="number"
              min="0"
              step="100"
              :value="props.filter.maxAmount ?? ''"
              placeholder="不限"
              class="border-border bg-surface text-ink focus:border-brand w-32 rounded-[var(--radius-control)] border px-2.5 py-1.5 text-sm tabular-nums focus:outline-none"
              @input="
                emit('update:maxAmount', onNumberInput(($event.target as HTMLInputElement).value))
              "
            />
          </div>

          <div>
            <label for="ledger-sort" class="text-ink-secondary mb-1 block text-xs font-medium">
              排序方式
            </label>
            <select
              id="ledger-sort"
              :value="props.filter.sortBy"
              class="border-border bg-surface text-ink focus:border-brand rounded-[var(--radius-control)] border px-3 py-1.5 text-sm focus:outline-none"
              @change="
                emit(
                  'update:sortBy',
                  ($event.target as HTMLSelectElement).value as LedgerSortOption,
                )
              "
            >
              <option value="date-desc">月份：由新到舊</option>
              <option value="date-asc">月份：由舊到新</option>
              <option value="living-desc">生活合計：由高到低</option>
              <option value="living-asc">生活合計：由低到高</option>
              <option value="grand-desc">含房貸總計：由高到低</option>
              <option value="grand-asc">含房貸總計：由低到高</option>
            </select>
          </div>

          <label
            class="text-ink-secondary inline-flex cursor-pointer items-center gap-2 py-1.5 text-xs"
          >
            <input
              type="checkbox"
              :checked="props.filter.onlyActive"
              class="accent-brand h-4 w-4"
              @change="emit('update:onlyActive', ($event.target as HTMLInputElement).checked)"
            />
            僅顯示有生活開銷月份
          </label>
        </div>

        <div class="flex items-center gap-3">
          <span class="text-ink-secondary text-xs tabular-nums">
            符合 <strong class="text-ink">{{ props.resultCount }}</strong> 期
          </span>
          <BaseButton
            v-if="props.activeFilterCount > 0"
            variant="ghost"
            size="sm"
            @click="emit('reset')"
          >
            重設篩選 ({{ props.activeFilterCount }})
          </BaseButton>
        </div>
      </div>
    </div>
  </BaseCard>
</template>
