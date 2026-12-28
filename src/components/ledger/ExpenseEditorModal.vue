<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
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
  existingIds: readonly string[];
}

const props = defineProps<Props>();

const emit = defineEmits<{
  close: [];
  save: [record: MonthlyExpenseRecord, applyRateToFuture: boolean];
  delete: [id: string];
}>();

const isEditMode = computed(() => props.record !== null);

const form = reactive({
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

watch(
  () => [props.open, props.record] as const,
  ([isOpen, rec]) => {
    if (!isOpen) return;
    validationError.value = '';
    form.applyRateToFuture = false;
    if (rec) {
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

const currentId = computed(() => formatYearMonth(form.year, form.month));

const parsedRateDecimal = computed<number | null>(() => {
  const trimmed = form.ratePercent.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 30) {
    return null;
  }
  return Number((parsed / 100).toFixed(6));
});

const previewLivingTotal = computed(
  () =>
    Math.max(0, Math.round(form.electricity)) +
    Math.max(0, Math.round(form.water)) +
    Math.max(0, Math.round(form.gas)) +
    Math.max(0, Math.round(form.management)) +
    Math.max(0, Math.round(form.telecom)) +
    Math.max(0, Math.round(form.extra)),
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

const isOverwriteWarning = computed(
  () => !isEditMode.value && props.existingIds.includes(currentId.value),
);

function handleSubmit(): void {
  if (form.year < 2000 || form.year > 2100 || form.month < 1 || form.month > 12) {
    validationError.value = '請輸入有效的年份（2000–2100）與月份（1–12）。';
    return;
  }
  if (form.ratePercent.trim() !== '' && parsedRateDecimal.value === null) {
    validationError.value = '房貸年利率需介於 0% 至 30% 之間。';
    return;
  }

  const record: MonthlyExpenseRecord = {
    id: currentId.value,
    year: Math.round(form.year),
    month: Math.round(form.month),
    electricity: Math.max(0, Math.round(Number(form.electricity) || 0)),
    water: Math.max(0, Math.round(Number(form.water) || 0)),
    gas: Math.max(0, Math.round(Number(form.gas) || 0)),
    management: Math.max(0, Math.round(Number(form.management) || 0)),
    telecom: Math.max(0, Math.round(Number(form.telecom) || 0)),
    extra: Math.max(0, Math.round(Number(form.extra) || 0)),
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
    <form id="monthly-expense-form" class="space-y-5" @submit.prevent="handleSubmit">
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
            min="2025"
            max="2060"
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

      <p
        v-if="isOverwriteWarning"
        class="bg-accent-soft text-accent rounded-[var(--radius-control)] px-3 py-2 text-xs"
      >
        提示：{{ currentId }} 已存在於帳本中，儲存後將會覆蓋該月份既有數值。
      </p>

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
            type="number"
            min="0"
            max="30"
            step="0.005"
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

      <p v-if="validationError" class="text-danger text-xs font-medium">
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
          <BaseButton type="submit" form="monthly-expense-form">儲存開銷</BaseButton>
        </div>
      </div>
    </template>
  </BaseModal>
</template>
