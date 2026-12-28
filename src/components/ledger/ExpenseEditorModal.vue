<script setup lang="ts">
import { computed, reactive, ref, useId, watch } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import type { MonthlyExpenseRecord, MortgageConfig } from '@/types/budget';
import { calculateMonthlyMortgage, getMortgagePeriodIndex } from '@/utils/mortgage';
import { formatCurrency, formatYearMonth } from '@/utils/formatters';

interface Props {
  open: boolean;
  record: MonthlyExpenseRecord | null;
  mortgageConfig: MortgageConfig;
  defaultRate: number;
  existingRecords: readonly MonthlyExpenseRecord[];
}

const props = defineProps<Props>();

const emit = defineEmits<{
  close: [];
  save: [record: MonthlyExpenseRecord, applyRateToFuture: boolean];
  delete: [id: string];
}>();

const formId = `monthly-expense-form-${useId()}`;
const isEditMode = computed(() => props.record !== null);

interface ExpenseFormState {
  year: number | string;
  month: number;
  electricity: number | string;
  water: number | string;
  gas: number | string;
  management: number | string;
  telecom: number | string;
  extra: number | string;
  extraNote: string;
  ratePercent: string | number;
  applyRateToFuture: boolean;
}

const form = reactive<ExpenseFormState>({
  year: 2026,
  month: 1,
  electricity: 0,
  water: 0,
  gas: 0,
  management: 1788,
  telecom: 999,
  extra: 0,
  extraNote: '',
  ratePercent: '2.600',
  applyRateToFuture: false,
});

const validationError = ref('');

function toSafeNonNegativeInt(value: number | string): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return 0;
  }
  return Math.round(num);
}

function normalizeRateText(value: string | number): string {
  return String(value ?? '').trim();
}

function populateFromRecord(rec: MonthlyExpenseRecord): void {
  form.year = rec.year;
  form.month = rec.month;
  form.electricity = rec.electricity;
  form.water = rec.water;
  form.gas = rec.gas;
  form.management = rec.management;
  form.telecom = rec.telecom;
  form.extra = rec.extra;
  form.extraNote = rec.extraNote;
  form.ratePercent = rec.mortgageRate !== null ? (rec.mortgageRate * 100).toFixed(3) : '';
}

watch(
  () => [props.open, props.record] as const,
  ([isOpen, rec]) => {
    if (!isOpen) return;
    validationError.value = '';
    form.applyRateToFuture = false;
    if (rec) {
      populateFromRecord(rec);
    } else {
      const now = new Date();
      form.year = now.getFullYear();
      form.month = now.getMonth() + 1;
      form.electricity = 0;
      form.water = 0;
      form.gas = 0;
      form.management = 1788;
      form.telecom = 999;
      form.extra = 0;
      form.extraNote = '';
      form.ratePercent = (props.defaultRate * 100).toFixed(3);
    }
  },
  { immediate: true },
);

const parsedYear = computed(() => Math.round(Number(form.year) || 0));

const currentId = computed(() => {
  const safeYear = parsedYear.value >= 1000 && parsedYear.value <= 9999 ? parsedYear.value : 2026;
  const safeMonth = form.month >= 1 && form.month <= 12 ? form.month : 1;
  return formatYearMonth(safeYear, safeMonth);
});

const matchedExistingRecord = computed<MonthlyExpenseRecord | null>(() => {
  if (isEditMode.value) {
    return null;
  }
  return props.existingRecords.find((item) => item.id === currentId.value) ?? null;
});

const parsedRateDecimal = computed<number | null>(() => {
  const trimmed = normalizeRateText(form.ratePercent);
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 30) {
    return null;
  }
  return Number((parsed / 100).toFixed(6));
});

const previewLivingTotal = computed(
  () =>
    toSafeNonNegativeInt(form.electricity) +
    toSafeNonNegativeInt(form.water) +
    toSafeNonNegativeInt(form.gas) +
    toSafeNonNegativeInt(form.management) +
    toSafeNonNegativeInt(form.telecom) +
    toSafeNonNegativeInt(form.extra),
);

const previewPeriodIndex = computed(() =>
  getMortgagePeriodIndex(currentId.value, props.mortgageConfig),
);

const previewMortgage = computed(() =>
  previewPeriodIndex.value !== null
    ? calculateMonthlyMortgage(parsedRateDecimal.value, props.mortgageConfig)
    : 0,
);

const previewGrandTotal = computed(() => previewLivingTotal.value + previewMortgage.value);

function handleLoadExisting(): void {
  if (!matchedExistingRecord.value) {
    return;
  }
  populateFromRecord(matchedExistingRecord.value);
  validationError.value = '';
}

function handleSubmit(): void {
  validationError.value = '';
  const yearNum = Number(form.year);
  if (
    !Number.isInteger(yearNum) ||
    yearNum < 2000 ||
    yearNum > 2100 ||
    form.month < 1 ||
    form.month > 12
  ) {
    validationError.value = '請輸入有效的年份（2000–2100）與月份（1–12）。';
    return;
  }

  const rateText = normalizeRateText(form.ratePercent);
  if (rateText !== '' && parsedRateDecimal.value === null) {
    validationError.value = '房貸年利率需為 0% 至 30% 之間的數字。';
    return;
  }

  const record: MonthlyExpenseRecord = {
    id: formatYearMonth(yearNum, Math.round(form.month)),
    year: yearNum,
    month: Math.round(form.month),
    electricity: toSafeNonNegativeInt(form.electricity),
    water: toSafeNonNegativeInt(form.water),
    gas: toSafeNonNegativeInt(form.gas),
    management: toSafeNonNegativeInt(form.management),
    telecom: toSafeNonNegativeInt(form.telecom),
    extra: toSafeNonNegativeInt(form.extra),
    extraNote: form.extraNote.trim(),
    mortgageRate: parsedRateDecimal.value,
    mortgageOverride: null,
  };

  emit('save', record, form.applyRateToFuture);
}
</script>

<template>
  <BaseModal
    :open="props.open"
    :title="isEditMode ? `編輯 ${currentId} 月度開銷` : '新增／更新月度開銷紀錄'"
    subtitle="輸入新台幣整數金額，系統將即時依照 PMT 公式重算房貸與單月合計"
    @close="emit('close')"
  >
    <form :id="formId" novalidate class="space-y-5" @submit.prevent="handleSubmit">
      <!-- 年月選擇 -->
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="edit-year" class="text-ink-secondary mb-1 block text-xs font-medium">
            年份
          </label>
          <input
            id="edit-year"
            v-model.number="form.year"
            type="number"
            min="2000"
            max="2100"
            :disabled="isEditMode"
            class="border-border bg-surface text-ink disabled:bg-surface-muted w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label for="edit-month" class="text-ink-secondary mb-1 block text-xs font-medium">
            月份
          </label>
          <select
            id="edit-month"
            v-model.number="form.month"
            :disabled="isEditMode"
            class="border-border bg-surface text-ink disabled:bg-surface-muted w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm"
          >
            <option v-for="m in 12" :key="m" :value="m">{{ m }} 月</option>
          </select>
        </div>
      </div>

      <div
        v-if="matchedExistingRecord"
        class="bg-accent-soft text-accent flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] px-3 py-2 text-xs"
      >
        <span>提示：{{ currentId }} 已存在於帳本中，儲存後將會覆蓋該月份既有數值。</span>
        <BaseButton size="sm" variant="secondary" @click="handleLoadExisting">
          載入 {{ currentId }} 既有數值
        </BaseButton>
      </div>

      <!-- 六大生活開銷 -->
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <label for="edit-electricity" class="text-ink-secondary mb-1 block text-xs font-medium">
            電費（偶數月）
          </label>
          <input
            id="edit-electricity"
            v-model.number="form.electricity"
            type="number"
            min="0"
            step="1"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>
        <div>
          <label for="edit-water" class="text-ink-secondary mb-1 block text-xs font-medium">
            水費（奇數月）
          </label>
          <input
            id="edit-water"
            v-model.number="form.water"
            type="number"
            min="0"
            step="1"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>
        <div>
          <label for="edit-gas" class="text-ink-secondary mb-1 block text-xs font-medium">
            瓦斯費（奇數月）
          </label>
          <input
            id="edit-gas"
            v-model.number="form.gas"
            type="number"
            min="0"
            step="1"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>
        <div>
          <label for="edit-management" class="text-ink-secondary mb-1 block text-xs font-medium">
            管理費
          </label>
          <input
            id="edit-management"
            v-model.number="form.management"
            type="number"
            min="0"
            step="1"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>
        <div>
          <label for="edit-telecom" class="text-ink-secondary mb-1 block text-xs font-medium">
            電信費
          </label>
          <input
            id="edit-telecom"
            v-model.number="form.telecom"
            type="number"
            min="0"
            step="1"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>
        <div>
          <label for="edit-extra" class="text-ink-secondary mb-1 block text-xs font-medium">
            額外支出
          </label>
          <input
            id="edit-extra"
            v-model.number="form.extra"
            type="number"
            min="0"
            step="1"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>
      </div>

      <!-- 額外支出說明 -->
      <div>
        <label for="edit-extra-note" class="text-ink-secondary mb-1 block text-xs font-medium">
          額外支出說明（選填）
        </label>
        <input
          id="edit-extra-note"
          v-model="form.extraNote"
          type="text"
          placeholder="例如：房屋稅 $6,315、地震火險 $1,938、瓦斯管線更換..."
          class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
        />
      </div>

      <!-- 房貸年利率 -->
      <div
        class="border-border bg-surface-muted/50 space-y-2.5 rounded-[var(--radius-control)] border p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label for="edit-rate" class="text-ink text-xs font-semibold">
            房貸年利率（%，留空則為無息本金預估 $17,362）
          </label>
          <span class="text-ink-muted text-xs">
            本金 {{ formatCurrency(props.mortgageConfig.principal) }} /
            {{ props.mortgageConfig.totalMonths }} 期
          </span>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <input
            id="edit-rate"
            v-model="form.ratePercent"
            type="text"
            inputmode="decimal"
            placeholder="例如 2.600"
            class="border-border bg-surface text-ink focus:border-brand w-36 rounded-[var(--radius-control)] border px-3 py-1.5 font-mono text-sm tabular-nums focus:outline-none"
          />
          <span class="text-ink-secondary text-xs">
            即時試算房貸：
            <strong class="text-ink tabular-nums">{{ formatCurrency(previewMortgage) }}</strong>
            <span v-if="previewPeriodIndex !== null" class="text-ink-muted ml-1">
              (第 {{ previewPeriodIndex }} 期)
            </span>
          </span>
        </div>
        <label class="text-ink-secondary inline-flex cursor-pointer items-center gap-2 text-xs">
          <input v-model="form.applyRateToFuture" type="checkbox" class="accent-brand h-4 w-4" />
          將此房貸年利率同步套用至 {{ currentId }} 之後的所有月份
        </label>
      </div>

      <!-- 即時總計預覽 -->
      <div
        class="bg-brand-soft/60 grid grid-cols-3 gap-3 rounded-[var(--radius-control)] p-4 text-center tabular-nums"
      >
        <div>
          <p class="text-ink-secondary text-xs">單月生活合計</p>
          <p class="text-brand mt-1 font-serif text-lg font-bold">
            {{ formatCurrency(previewLivingTotal) }}
          </p>
        </div>
        <div>
          <p class="text-ink-secondary text-xs">當月房貸</p>
          <p class="text-ink mt-1 font-serif text-lg font-bold">
            {{ formatCurrency(previewMortgage) }}
          </p>
        </div>
        <div>
          <p class="text-ink-secondary text-xs">單月含房貸總計</p>
          <p class="text-ink mt-1 font-serif text-lg font-bold">
            {{ formatCurrency(previewGrandTotal) }}
          </p>
        </div>
      </div>

      <p v-if="validationError" role="alert" class="text-danger text-xs font-medium">
        {{ validationError }}
      </p>
    </form>

    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-between gap-2">
        <div>
          <BaseButton
            v-if="isEditMode && props.record"
            variant="danger"
            size="sm"
            @click="emit('delete', props.record.id)"
          >
            刪除此月紀錄
          </BaseButton>
        </div>
        <div class="flex items-center gap-2">
          <BaseButton variant="secondary" @click="emit('close')">取消</BaseButton>
          <BaseButton type="button" @click="handleSubmit">儲存開銷</BaseButton>
        </div>
      </div>
    </template>
  </BaseModal>
</template>
