<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import CategoryDonutChart from '@/components/charts/CategoryDonutChart.vue';
import StackedMonthlyBarChart from '@/components/charts/StackedMonthlyBarChart.vue';
import ExpenseEditorModal from '@/components/ledger/ExpenseEditorModal.vue';
import BaseAnimatedCurrency from '@/components/ui/BaseAnimatedCurrency.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseStatTile from '@/components/ui/BaseStatTile.vue';
import { useBudgetStore } from '@/composables/useBudgetStore';
import { useEditMode } from '@/composables/useEditMode';
import { useSectionReveal } from '@/composables/useMotion';
import type { ComputedMonthlyRecord, MonthlyExpenseRecord } from '@/types/budget';
import {
  computeAnnualFixedTotals,
  computeCategoryShares,
  computeSummaryMetrics,
  findTopLivingCategory,
} from '@/utils/budgetStats';
import { generateMonthlyRecordsCsv, triggerTextFileDownload } from '@/utils/exporters';
import { formatCurrency, formatInterestRate } from '@/utils/formatters';
import { computeMortgageAmortizationSummary, LIVING_CATEGORY_KEYS } from '@/utils/mortgage';

const router = useRouter();
const store = useBudgetStore();
const editMode = useEditMode();
const pageRef = ref<HTMLElement | null>(null);
useSectionReveal(pageRef);

const scope = ref<'active' | '2025' | '2026' | '2027' | 'all'>('active');
const includeMortgageInCharts = ref(false);

const editingRecord = ref<MonthlyExpenseRecord | null>(null);
const editorOpen = ref(false);
const importFeedback = ref('');
const importFileInput = ref<HTMLInputElement | null>(null);

watch(editMode.isEditMode, (enabled) => {
  if (!enabled) {
    editorOpen.value = false;
  }
});

const scopedRecords = computed<readonly ComputedMonthlyRecord[]>(() => {
  const all = store.computedMonthlyRecords.value;
  if (scope.value === 'all') {
    return all;
  }
  if (scope.value === 'active') {
    return all.filter((rec) => rec.hasLivingExpense);
  }
  const yearNum = Number(scope.value);
  return all.filter((rec) => rec.year === yearNum);
});

const metrics = computed(() => computeSummaryMetrics(scopedRecords.value));
const categoryShares = computed(() =>
  computeCategoryShares(scopedRecords.value, includeMortgageInCharts.value),
);
const annualFixedTotals = computed(() => computeAnnualFixedTotals(store.annualFixedExpenses.value));
const topLiving = computed(() => findTopLivingCategory(metrics.value));

const recentActiveRecords = computed(() =>
  [...store.computedMonthlyRecords.value]
    .filter((rec) => rec.hasLivingExpense)
    .sort((a, b) => b.id.localeCompare(a.id))
    .slice(0, 6),
);

const missingRateCount = computed(
  () => store.monthlyRecords.value.filter((rec) => rec.mortgageRate === null).length,
);

const mortgageSummary = computed(() =>
  computeMortgageAmortizationSummary(
    store.computedMonthlyRecords.value,
    store.mortgageConfig.value,
    store.latestKnownMortgageRate.value,
  ),
);

function openEditModal(record: ComputedMonthlyRecord): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  const raw = store.monthlyRecords.value.find((item) => item.id === record.id) ?? null;
  editingRecord.value = raw;
  editorOpen.value = true;
}

function openCreateModal(): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  editingRecord.value = null;
  editorOpen.value = true;
}

function handleSaveRecord(record: MonthlyExpenseRecord, applyRateToFuture: boolean): void {
  store.upsertMonthlyRecord(record, applyRateToFuture);
  editorOpen.value = false;
}

function handleDeleteRecord(id: string): void {
  store.deleteMonthlyRecord(id);
  editorOpen.value = false;
}

function handleExportCsv(): void {
  const csv = generateMonthlyRecordsCsv(scopedRecords.value);
  triggerTextFileDownload(
    csv,
    `振翔收支_${scope.value}_${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8',
  );
}

function handleExportJson(): void {
  const json = store.exportBackupJson();
  triggerTextFileDownload(
    json,
    `振翔收支完整備份_${new Date().toISOString().slice(0, 10)}.json`,
    'application/json;charset=utf-8',
  );
}

function triggerImport(): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  importFileInput.value?.click();
}

async function handleImportFile(event: Event): Promise<void> {
  if (!editMode.isEditMode.value) {
    return;
  }
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const text = await file.text();
  const result = store.importBackupJson(text);
  importFeedback.value = result.ok ? '' : result.message;
  input.value = '';
}

function handleResetBaseline(): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  if (window.confirm('確定要清除本機編輯並重設回原始 收支.xlsx 基準資料嗎？')) {
    store.resetToBaseline();
  }
}

function handleFillMissingRates(): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  store.fillMissingMortgageRates(store.latestKnownMortgageRate.value);
}

const scopeTabs = [
  { id: 'active', label: '全部已入帳月份' },
  { id: '2025', label: '2025 年' },
  { id: '2026', label: '2026 年' },
  { id: '2027', label: '2027 年' },
  { id: 'all', label: '完整 30 年（360 期）' },
] as const;
</script>

<template>
  <div ref="pageRef" class="space-y-6">
    <!-- 頂部敘事橫幅與快速範圍切換 -->
    <section
      data-reveal="zoom-pop"
      class="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div data-reveal="text-fly" class="space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <BaseBadge tone="brand">年度居家收支帳本</BaseBadge>
            <BaseBadge tone="neutral">
              房貸本金 {{ formatCurrency(store.mortgageConfig.value.principal) }}・360 期
            </BaseBadge>
          </div>
          <h1 class="text-ink font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            居家開銷與房貸總覽儀表板
          </h1>
          <p class="text-ink-secondary max-w-2xl text-sm leading-relaxed">
            完整承載 2025/06 至 2055/05
            居家六大開銷、房貸本息攤還與年度固定稅保攤提。所有輸入與修改均即時試算並儲存在本機，並已修正原試算表誤加年利率浮點數與期數重疊問題。
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <BaseButton v-if="editMode.isEditMode.value" @click="openCreateModal">
            + 新增／修改月度開銷
          </BaseButton>
          <BaseButton variant="secondary" @click="router.push('/ledger')">
            前往完整帳本篩選 →
          </BaseButton>
        </div>
      </div>

      <!-- 範圍選擇列 -->
      <div
        class="border-border mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
      >
        <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="儀表板時間範圍">
          <button
            v-for="tab in scopeTabs"
            :key="tab.id"
            type="button"
            class="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
            :class="
              scope === tab.id
                ? 'border-brand bg-brand text-ink-inverse'
                : 'border-border bg-surface-muted/50 text-ink-secondary hover:bg-surface-muted hover:text-ink'
            "
            @click="scope = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <label
          class="text-ink-secondary inline-flex cursor-pointer items-center gap-2 text-xs font-medium"
        >
          <input v-model="includeMortgageInCharts" type="checkbox" class="accent-brand h-4 w-4" />
          圖表納入房貸（預設聚焦六大生活開銷）
        </label>
      </div>
    </section>

    <!-- 核心 KPI 指標卡片 -->
    <section
      data-reveal="stagger-cards"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <BaseStatTile
        label="所選區間生活開銷合計"
        :value="formatCurrency(metrics.totalLiving)"
        :subtext="`${metrics.activeMonthCount} 個已入帳月・月均 ${formatCurrency(metrics.averageLivingPerActiveMonth)}`"
        accent-color="var(--color-brand)"
      />
      <BaseStatTile
        label="所選區間房貸合計"
        :value="formatCurrency(metrics.totalMortgage)"
        :subtext="`共 ${metrics.recordCount} 期・最新已知利率 ${formatInterestRate(store.latestKnownMortgageRate.value)}`"
        accent-color="var(--color-cat-mortgage)"
      />
      <BaseStatTile
        label="所選區間含房貸總支出"
        :value="formatCurrency(metrics.totalGrand)"
        :subtext="
          topLiving
            ? `最高生活開銷項目：${topLiving.label} (${formatCurrency(topLiving.amount)})`
            : '尚無生活開銷資料'
        "
        accent-color="var(--color-accent)"
      />
      <BaseStatTile
        label="年度固定支出月攤提"
        :value="`${formatCurrency(annualFixedTotals.monthlyAverage)} / 月`"
        :subtext="`年繳總計 ${formatCurrency(annualFixedTotals.totalAnnual)}（稅／保險／AI）`"
        accent-color="var(--color-cat-extra)"
      />
    </section>

    <!-- 雙欄主圖表：月度堆疊長條圖 + 結構佔比圓環圖 -->
    <section class="grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_1fr]">
      <BaseCard data-reveal="slide-left" padding="md">
        <StackedMonthlyBarChart
          :records="scopedRecords"
          :include-mortgage="includeMortgageInCharts"
          :selected-categories="
            includeMortgageInCharts ? [...LIVING_CATEGORY_KEYS, 'mortgage'] : LIVING_CATEGORY_KEYS
          "
          title="月度開銷堆疊長條圖"
          :action-hint="
            editMode.isEditMode.value
              ? '點擊長條可直接編輯該月開銷'
              : '游標移至長條可檢視各項開銷明細'
          "
          :interactive="editMode.isEditMode.value"
          @select-record="openEditModal"
        />
      </BaseCard>

      <BaseCard data-reveal="rotate-in" padding="md">
        <CategoryDonutChart
          :items="categoryShares"
          title="支出項目結構佔比"
          :center-label="includeMortgageInCharts ? '含房貸總計' : '生活開銷合計'"
        />
      </BaseCard>
    </section>

    <!-- 下半部：近期開銷速覽 + 房貸健檢與備份管理 -->
    <section class="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
      <BaseCard data-reveal="slide-left" padding="md">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-ink font-serif text-lg font-bold">近期已入帳月度開銷</h2>
            <p class="text-ink-secondary text-xs">
              {{
                editMode.isEditMode.value
                  ? '點擊任一月份可快速開啟編輯彈窗修改金額或備註'
                  : '近期六個月已入帳之生活開銷與房貸摘要（開啟編輯模式即可修改）'
              }}
            </p>
          </div>
          <BaseButton size="sm" variant="ghost" @click="router.push('/ledger')">
            查看全部 →
          </BaseButton>
        </div>

        <div class="divide-border/80 mt-4 divide-y">
          <div
            v-for="rec in recentActiveRecords"
            :key="rec.id"
            class="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
          >
            <div>
              <div class="flex items-center gap-2">
                <span class="text-ink font-mono font-bold">{{ rec.id }}</span>
                <BaseBadge tone="brand">
                  生活 <BaseAnimatedCurrency :amount="rec.livingTotal" />
                </BaseBadge>
                <span class="text-ink-muted text-xs tabular-nums">
                  房貸 <BaseAnimatedCurrency :amount="rec.mortgageAmount" />
                </span>
              </div>
              <p v-if="rec.extraNote" class="text-accent mt-1 text-xs">備註：{{ rec.extraNote }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-ink font-serif font-bold tabular-nums">
                <BaseAnimatedCurrency :amount="rec.grandTotal" />
              </span>
              <BaseButton
                v-if="editMode.isEditMode.value"
                size="sm"
                variant="secondary"
                @click="openEditModal(rec)"
              >
                編輯
              </BaseButton>
            </div>
          </div>
        </div>
      </BaseCard>

      <div class="space-y-6">
        <!-- 房貸進度與未設利率健檢 -->
        <BaseCard data-reveal="slide-right" padding="md">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-ink font-serif text-lg font-bold">30 年房貸進度與利率健檢</h2>
            <BaseBadge tone="neutral">
              估算利率 {{ formatInterestRate(store.latestKnownMortgageRate.value) }}
            </BaseBadge>
          </div>

          <div class="mt-3 space-y-4">
            <!-- 期數與本金償還雙進度條 -->
            <div class="space-y-2">
              <div
                class="text-ink-secondary flex items-center justify-between text-xs tabular-nums"
              >
                <span>
                  已繳期數：{{ mortgageSummary.paidPeriods }} /
                  {{ mortgageSummary.totalPeriods }} 期（剩餘
                  {{ mortgageSummary.remainingPeriods }} 期）
                </span>
                <span class="text-brand font-semibold">
                  {{ mortgageSummary.periodProgressPercent }}%
                </span>
              </div>
              <div class="bg-surface-muted h-2.5 w-full overflow-hidden rounded-full">
                <div
                  class="bg-brand h-full rounded-full transition-all duration-300"
                  :style="{ width: `${Math.max(2, mortgageSummary.periodProgressPercent)}%` }"
                />
              </div>
              <div
                class="text-ink-muted flex items-center justify-between text-[11px] tabular-nums"
              >
                <span>本金償還進度</span>
                <span class="text-ink-secondary font-medium">
                  {{ mortgageSummary.principalProgressPercent }}%
                </span>
              </div>
            </div>

            <!-- 房貸總額 / 已繳金額 / 剩餘金額（本金與利息明細） -->
            <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div
                class="border-border bg-surface-muted/45 rounded-[var(--radius-control)] border p-3 text-xs tabular-nums"
              >
                <p class="text-ink-secondary font-medium">房貸總額（30 年預估）</p>
                <p class="text-ink mt-1 font-serif text-base font-bold">
                  <BaseAnimatedCurrency :amount="mortgageSummary.totalAmount" />
                </p>
                <div class="border-border/70 mt-2 space-y-0.5 border-t pt-1.5 text-[11px]">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-ink-muted">本金</span>
                    <span class="text-ink font-medium">
                      <BaseAnimatedCurrency :amount="mortgageSummary.totalPrincipal" />
                    </span>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-ink-muted">利息</span>
                    <span class="text-accent font-medium">
                      <BaseAnimatedCurrency :amount="mortgageSummary.totalInterest" />
                    </span>
                  </div>
                </div>
              </div>

              <div
                class="border-brand/25 bg-brand-soft/45 rounded-[var(--radius-control)] border p-3 text-xs tabular-nums"
              >
                <p class="text-brand font-medium">
                  已繳金額（{{ mortgageSummary.paidPeriods }} 期）
                </p>
                <p class="text-brand mt-1 font-serif text-base font-bold">
                  <BaseAnimatedCurrency :amount="mortgageSummary.paidAmount" />
                </p>
                <div class="border-brand/20 mt-2 space-y-0.5 border-t pt-1.5 text-[11px]">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-ink-secondary">本金</span>
                    <span class="text-ink font-medium">
                      <BaseAnimatedCurrency :amount="mortgageSummary.paidPrincipal" />
                    </span>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-ink-secondary">利息</span>
                    <span class="text-accent font-medium">
                      <BaseAnimatedCurrency :amount="mortgageSummary.paidInterest" />
                    </span>
                  </div>
                </div>
              </div>

              <div
                class="border-border bg-surface-muted/45 rounded-[var(--radius-control)] border p-3 text-xs tabular-nums"
              >
                <p class="text-ink-secondary font-medium">
                  剩餘金額（{{ mortgageSummary.remainingPeriods }} 期）
                </p>
                <p class="text-ink mt-1 font-serif text-base font-bold">
                  <BaseAnimatedCurrency :amount="mortgageSummary.remainingAmount" />
                </p>
                <div class="border-border/70 mt-2 space-y-0.5 border-t pt-1.5 text-[11px]">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-ink-muted">本金</span>
                    <span class="text-ink font-medium">
                      <BaseAnimatedCurrency :amount="mortgageSummary.remainingPrincipal" />
                    </span>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-ink-muted">利息</span>
                    <span class="text-accent font-medium">
                      <BaseAnimatedCurrency :amount="mortgageSummary.remainingInterest" />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="missingRateCount > 0"
              class="border-accent/30 bg-accent-soft/70 rounded-[var(--radius-control)] border p-3.5 text-xs"
            >
              <p class="text-ink font-semibold">
                偵測到 {{ missingRateCount }} 期未來月份尚未設定房貸年利率
              </p>
              <p class="text-ink-secondary mt-1">
                上方長期總額與剩餘利息已先以最新已知利率（{{
                  formatInterestRate(store.latestKnownMortgageRate.value)
                }}）推估；原試算表未填利率月份則以無息本金 $17,362 計算。
              </p>
              <BaseButton
                v-if="editMode.isEditMode.value"
                size="sm"
                variant="secondary"
                class="mt-2.5"
                @click="handleFillMissingRates"
              >
                套用 {{ formatInterestRate(store.latestKnownMortgageRate.value) }} 至未設期數
              </BaseButton>
            </div>
          </div>
        </BaseCard>

        <!-- 資料匯出、JSON 備份與還原 -->
        <BaseCard data-reveal="zoom-pop" padding="md">
          <h2 class="text-ink font-serif text-lg font-bold">資料匯出與本機備份</h2>
          <p class="text-ink-secondary mt-1 text-xs">
            支援匯出 Excel / Google Sheets 相容之 UTF-8 CSV，以及完整 JSON 備份還原。
          </p>
          <div class="mt-4 flex flex-wrap gap-2">
            <BaseButton size="sm" variant="secondary" @click="handleExportCsv">
              匯出目前區間 CSV
            </BaseButton>
            <BaseButton size="sm" variant="secondary" @click="handleExportJson">
              下載 JSON 備份
            </BaseButton>
            <BaseButton
              v-if="editMode.isEditMode.value"
              size="sm"
              variant="secondary"
              @click="triggerImport"
            >
              匯入 JSON 還原
            </BaseButton>
            <BaseButton
              v-if="editMode.isEditMode.value && store.isCustomized.value"
              size="sm"
              variant="danger"
              @click="handleResetBaseline"
            >
              重設回試算表基準
            </BaseButton>
          </div>
          <input
            ref="importFileInput"
            type="file"
            accept="application/json,.json"
            class="hidden"
            @change="handleImportFile"
          />
          <p v-if="importFeedback" class="text-danger mt-2 text-xs font-medium">
            {{ importFeedback }}
          </p>
        </BaseCard>
      </div>
    </section>

    <ExpenseEditorModal
      :open="editMode.isEditMode.value && editorOpen"
      :record="editingRecord"
      :mortgage-config="store.mortgageConfig.value"
      :default-rate="store.latestKnownMortgageRate.value"
      :existing-records="store.monthlyRecords.value"
      @close="editorOpen = false"
      @save="handleSaveRecord"
      @delete="handleDeleteRecord"
    />
  </div>
</template>
