<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import CategoryDonutChart from '@/components/charts/CategoryDonutChart.vue';
import StackedMonthlyBarChart from '@/components/charts/StackedMonthlyBarChart.vue';
import TrendLineChart from '@/components/charts/TrendLineChart.vue';
import YearlyComparisonBarChart from '@/components/charts/YearlyComparisonBarChart.vue';
import BaseAnimatedCurrency from '@/components/ui/BaseAnimatedCurrency.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useBudgetStore } from '@/composables/useBudgetStore';
import { useSectionReveal } from '@/composables/useMotion';
import type { ComputedMonthlyRecord, ExpenseCategoryKey } from '@/types/budget';
import {
  buildYearlySummaryRows,
  computeCategoryShares,
  computeSummaryMetrics,
} from '@/utils/budgetStats';
import { formatInterestRate } from '@/utils/formatters';
import {
  buildMortgageSensitivityTable,
  EXPENSE_CATEGORIES,
  LIVING_CATEGORY_KEYS,
} from '@/utils/mortgage';

const router = useRouter();
const store = useBudgetStore();
const pageRef = ref<HTMLElement | null>(null);
useSectionReveal(pageRef);

const yearRangeMode = ref<'active' | 'all' | 'custom'>('active');
const fromYear = ref(2025);
const toYear = ref(2027);
const includeMortgage = ref(false);
const selectedCategories = ref<ExpenseCategoryKey[]>([...LIVING_CATEGORY_KEYS]);
const simRatePercent = ref(Number((store.latestKnownMortgageRate.value * 100).toFixed(3)));

const scopedRecords = computed<readonly ComputedMonthlyRecord[]>(() => {
  const all = store.computedMonthlyRecords.value;
  if (yearRangeMode.value === 'all') {
    return all;
  }
  if (yearRangeMode.value === 'active') {
    const activeYearsSet = new Set(store.activeYears.value);
    return all.filter((rec) => activeYearsSet.has(rec.year));
  }
  return all.filter((rec) => rec.year >= fromYear.value && rec.year <= toYear.value);
});

const yearlyRows = computed(() => buildYearlySummaryRows(scopedRecords.value));
const summary = computed(() => computeSummaryMetrics(scopedRecords.value));
const categoryShares = computed(() =>
  computeCategoryShares(
    scopedRecords.value,
    includeMortgage.value,
    includeMortgage.value ? [...selectedCategories.value, 'mortgage'] : selectedCategories.value,
  ),
);

const chartCategories = computed<readonly ExpenseCategoryKey[]>(() =>
  includeMortgage.value ? [...selectedCategories.value, 'mortgage'] : selectedCategories.value,
);

const sensitivityRows = computed(() => {
  const safeRate = Math.max(0, Math.min(0.25, simRatePercent.value / 100));
  return buildMortgageSensitivityTable(safeRate, store.mortgageConfig.value);
});

function toggleLivingCategory(key: ExpenseCategoryKey): void {
  if (key === 'mortgage') return;
  if (selectedCategories.value.includes(key)) {
    if (selectedCategories.value.length === 1) return;
    selectedCategories.value = selectedCategories.value.filter((c) => c !== key);
  } else {
    selectedCategories.value = [...selectedCategories.value, key];
  }
}

function handleSelectYear(year: number): void {
  void router.push({ path: '/ledger', query: { year: String(year) } });
}

function handleSelectRecord(record: ComputedMonthlyRecord): void {
  void router.push({ path: '/ledger', query: { year: String(record.year), q: record.id } });
}

const livingCategoryMeta = EXPENSE_CATEGORIES.filter((cat) => cat.key !== 'mortgage');
</script>

<template>
  <div ref="pageRef" class="space-y-6">
    <header data-reveal="text-fly" class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-ink font-serif text-2xl font-bold sm:text-3xl">歷年統計與互動圖表</h1>
        <p class="text-ink-secondary mt-1 text-sm">
          對應並升級原試算表「歷年總表」與各年度圖表，支援跨年篩選、項目結構分析與房貸升息敏感度試算
        </p>
      </div>
    </header>

    <!-- 篩選控制列 -->
    <BaseCard data-reveal="zoom-pop" padding="md">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
            :class="
              yearRangeMode === 'active'
                ? 'border-brand bg-brand text-ink-inverse'
                : 'border-border bg-surface-muted/50 text-ink-secondary hover:bg-surface-muted'
            "
            @click="yearRangeMode = 'active'"
          >
            已入帳年度（2025–2027）
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
            :class="
              yearRangeMode === 'all'
                ? 'border-brand bg-brand text-ink-inverse'
                : 'border-border bg-surface-muted/50 text-ink-secondary hover:bg-surface-muted'
            "
            @click="yearRangeMode = 'all'"
          >
            完整 30 年（2025–2055）
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
            :class="
              yearRangeMode === 'custom'
                ? 'border-brand bg-brand text-ink-inverse'
                : 'border-border bg-surface-muted/50 text-ink-secondary hover:bg-surface-muted'
            "
            @click="yearRangeMode = 'custom'"
          >
            自訂年份區間
          </button>

          <div v-if="yearRangeMode === 'custom'" class="ml-2 flex items-center gap-2 text-xs">
            <select
              v-model.number="fromYear"
              aria-label="起始年份"
              class="border-border bg-surface text-ink rounded-[var(--radius-control)] border px-2.5 py-1"
            >
              <option v-for="y in store.availableYears.value" :key="`from-${y}`" :value="y">
                {{ y }}
              </option>
            </select>
            <span class="text-ink-muted">至</span>
            <select
              v-model.number="toYear"
              aria-label="結束年份"
              class="border-border bg-surface text-ink rounded-[var(--radius-control)] border px-2.5 py-1"
            >
              <option v-for="y in store.availableYears.value" :key="`to-${y}`" :value="y">
                {{ y }}
              </option>
            </select>
          </div>
        </div>

        <label
          class="text-ink-secondary inline-flex cursor-pointer items-center gap-2 text-xs font-medium"
        >
          <input v-model="includeMortgage" type="checkbox" class="accent-brand h-4 w-4" />
          圖表納入房貸項目
        </label>
      </div>

      <div class="border-border/70 mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
        <span class="text-ink-secondary text-xs font-medium">生活支出圖表項目：</span>
        <button
          v-for="cat in livingCategoryMeta"
          :key="cat.key"
          type="button"
          :aria-pressed="selectedCategories.includes(cat.key)"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors"
          :class="
            selectedCategories.includes(cat.key)
              ? 'border-brand bg-brand-soft text-brand'
              : 'border-border bg-surface text-ink-muted hover:bg-surface-muted'
          "
          @click="toggleLivingCategory(cat.key)"
        >
          <span
            class="h-2.5 w-2.5 rounded-full"
            :style="{ backgroundColor: cat.colorVar }"
            aria-hidden="true"
          />
          {{ cat.label }}
        </button>
      </div>
    </BaseCard>

    <!-- 四大互動式 SVG 圖表 -->
    <section class="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
      <BaseCard data-reveal="slide-left" padding="md">
        <YearlyComparisonBarChart
          :rows="yearlyRows"
          :include-mortgage="includeMortgage"
          title="歷年年度開銷堆疊比較圖"
          @select-year="handleSelectYear"
        />
      </BaseCard>

      <BaseCard data-reveal="rotate-in" padding="md">
        <CategoryDonutChart
          :items="categoryShares"
          title="所選區間支出結構佔比"
          :center-label="includeMortgage ? '含房貸總計' : '所選生活合計'"
        />
      </BaseCard>
    </section>

    <section class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <BaseCard data-reveal="slide-left" padding="md">
        <StackedMonthlyBarChart
          :records="scopedRecords"
          :include-mortgage="includeMortgage"
          :selected-categories="chartCategories"
          title="單月開銷結構堆疊圖（最近 24 期）"
          action-hint="點擊長條可跳轉至月度帳本檢視該月明細"
          @select-record="handleSelectRecord"
        />
      </BaseCard>

      <BaseCard data-reveal="slide-right" padding="md">
        <TrendLineChart
          :records="scopedRecords"
          :include-mortgage="includeMortgage"
          :title="includeMortgage ? '含房貸單月總支出趨勢圖' : '生活開銷單月波動趨勢圖'"
        />
      </BaseCard>
    </section>

    <!-- 歷年總表（還原並強化 歷年總表 分頁） -->
    <BaseCard data-reveal="fade-up" padding="md">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-ink font-serif text-lg font-bold">歷年總表（年度彙總明細）</h2>
          <p class="text-ink-secondary text-xs">
            點擊年度列可直接跳轉至該年度月度帳本；已精確對齊 360 期房貸（2025/06–2055/05）
          </p>
        </div>
        <BaseBadge tone="brand">共 {{ yearlyRows.length }} 個年度</BaseBadge>
      </div>

      <div
        class="border-border max-h-[75vh] overflow-auto rounded-[var(--radius-control)] border xl:max-h-none xl:overflow-visible"
      >
        <table class="w-full min-w-[880px] border-collapse text-right text-sm tabular-nums">
          <thead>
            <tr class="text-ink-secondary text-xs font-semibold">
              <th
                class="bg-surface-muted sticky top-0 z-20 px-3 py-2.5 text-left shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                年份
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-2.5 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                電費
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-2.5 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                水費
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-2.5 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                瓦斯費
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-2.5 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                管理費
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-2.5 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                電信費
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-2.5 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                額外支出
              </th>
              <th
                class="bg-brand-soft text-brand sticky top-0 z-20 px-3 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                整年生活合計
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-3 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                房貸
              </th>
              <th
                class="bg-surface-muted text-ink sticky top-0 z-20 px-3 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                整年含房貸合計
              </th>
            </tr>
          </thead>
          <tbody class="divide-border/70 divide-y">
            <tr
              v-for="row in yearlyRows"
              :key="row.year"
              class="hover:bg-brand-soft/25 cursor-pointer transition-colors"
              @click="handleSelectYear(row.year)"
            >
              <td class="text-ink px-3 py-2.5 text-left font-mono font-bold">
                {{ row.year }}
                <span class="text-ink-muted ml-1 text-[11px] font-normal"
                  >({{ row.monthCount }}期)</span
                >
              </td>
              <td class="px-2.5 py-2.5">
                <BaseAnimatedCurrency :amount="row.electricity" />
              </td>
              <td class="px-2.5 py-2.5">
                <BaseAnimatedCurrency :amount="row.water" />
              </td>
              <td class="px-2.5 py-2.5">
                <BaseAnimatedCurrency :amount="row.gas" />
              </td>
              <td class="px-2.5 py-2.5">
                <BaseAnimatedCurrency :amount="row.management" />
              </td>
              <td class="px-2.5 py-2.5">
                <BaseAnimatedCurrency :amount="row.telecom" />
              </td>
              <td class="px-2.5 py-2.5">
                <BaseAnimatedCurrency :amount="row.extra" />
              </td>
              <td class="bg-brand-soft/20 text-brand px-3 py-2.5 font-semibold">
                <BaseAnimatedCurrency :amount="row.livingTotal" />
              </td>
              <td class="text-ink-secondary px-3 py-2.5">
                <BaseAnimatedCurrency :amount="row.mortgageTotal" />
              </td>
              <td class="bg-surface-muted/35 text-ink px-3 py-2.5 font-bold">
                <BaseAnimatedCurrency :amount="row.grandTotal" />
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="border-border-strong bg-surface-muted text-ink border-t-2 font-bold">
              <td class="px-3 py-3 text-left text-xs">項目總計</td>
              <td class="px-2.5 py-3">
                <BaseAnimatedCurrency :amount="summary.categoryTotals.electricity" />
              </td>
              <td class="px-2.5 py-3">
                <BaseAnimatedCurrency :amount="summary.categoryTotals.water" />
              </td>
              <td class="px-2.5 py-3">
                <BaseAnimatedCurrency :amount="summary.categoryTotals.gas" />
              </td>
              <td class="px-2.5 py-3">
                <BaseAnimatedCurrency :amount="summary.categoryTotals.management" />
              </td>
              <td class="px-2.5 py-3">
                <BaseAnimatedCurrency :amount="summary.categoryTotals.telecom" />
              </td>
              <td class="px-2.5 py-3">
                <BaseAnimatedCurrency :amount="summary.categoryTotals.extra" />
              </td>
              <td class="bg-brand-soft/60 text-brand px-3 py-3">
                <BaseAnimatedCurrency :amount="summary.totalLiving" />
              </td>
              <td class="px-3 py-3"><BaseAnimatedCurrency :amount="summary.totalMortgage" /></td>
              <td class="px-3 py-3"><BaseAnimatedCurrency :amount="summary.totalGrand" /></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </BaseCard>

    <!-- 房貸升息敏感度試算面板 -->
    <BaseCard data-reveal="rotate-in" padding="md">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="text-ink font-serif text-lg font-bold">房貸利率敏感度試算（本息平均攤還）</h2>
          <p class="text-ink-secondary mt-1 text-xs">
            依原試算表公式 ROUNDUP(PMT(年利率/12, 360, -6250000), 0)，即時評估央行升降息對月付金與
            30 年總利息的影響
          </p>
        </div>
        <div class="flex items-center gap-2 text-xs">
          <label for="sim-rate" class="text-ink-secondary font-medium">基準試算年利率（%）：</label>
          <input
            id="sim-rate"
            v-model.number="simRatePercent"
            type="number"
            min="0"
            max="10"
            step="0.125"
            class="border-border bg-surface text-ink focus:border-brand w-24 rounded-[var(--radius-control)] border px-2.5 py-1.5 font-mono text-sm tabular-nums focus:outline-none"
          />
        </div>
      </div>

      <div
        class="border-border mt-4 max-h-[75vh] overflow-auto rounded-[var(--radius-control)] border xl:max-h-none xl:overflow-visible"
      >
        <table class="w-full min-w-[640px] border-collapse text-right text-sm tabular-nums">
          <thead>
            <tr class="text-ink-secondary text-xs font-semibold">
              <th
                class="bg-surface-muted sticky top-0 z-20 px-3 py-2.5 text-left shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                情境年利率
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-3 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                每月房貸（PMT）
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-3 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                與基準月付差額
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-3 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                30 年總還款金額
              </th>
              <th
                class="bg-surface-muted sticky top-0 z-20 px-3 py-2.5 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
              >
                30 年預估總利息
              </th>
            </tr>
          </thead>
          <tbody class="divide-border/70 divide-y">
            <tr
              v-for="row in sensitivityRows"
              :key="row.rate"
              :class="row.diffFromBaseMonthly === 0 ? 'bg-brand-soft/45 font-semibold' : ''"
            >
              <td class="px-3 py-2.5 text-left font-mono">
                {{ formatInterestRate(row.rate) }}
                <BaseBadge v-if="row.diffFromBaseMonthly === 0" tone="brand" class="ml-1.5">
                  目前基準
                </BaseBadge>
              </td>
              <td class="text-ink px-3 py-2.5 font-semibold">
                <BaseAnimatedCurrency :amount="row.monthlyPayment" />
              </td>
              <td
                class="px-3 py-2.5"
                :class="
                  row.diffFromBaseMonthly > 0
                    ? 'text-danger'
                    : row.diffFromBaseMonthly < 0
                      ? 'text-success'
                      : 'text-ink-muted'
                "
              >
                <template v-if="row.diffFromBaseMonthly === 0">—</template>
                <BaseAnimatedCurrency
                  v-else
                  :amount="Math.abs(row.diffFromBaseMonthly)"
                  :prefix="row.diffFromBaseMonthly > 0 ? '+' : '-'"
                  suffix=" / 月"
                />
              </td>
              <td class="text-ink-secondary px-3 py-2.5">
                <BaseAnimatedCurrency :amount="row.totalPayment" />
              </td>
              <td class="text-accent px-3 py-2.5">
                <BaseAnimatedCurrency :amount="row.totalInterest" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </BaseCard>
  </div>
</template>
