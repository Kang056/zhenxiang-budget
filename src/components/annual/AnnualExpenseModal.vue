<script setup lang="ts">
import { computed, reactive, ref, useId, watch } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import type { AnnualExpenseCategory, AnnualFixedExpense } from '@/types/budget';
import { formatCurrency } from '@/utils/formatters';

interface Props {
  open: boolean;
  item: AnnualFixedExpense | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  close: [];
  save: [item: AnnualFixedExpense];
  delete: [id: string];
}>();

const formId = `annual-expense-form-${useId()}`;
const isEditMode = computed(() => props.item !== null);

const form = reactive<{
  category: AnnualExpenseCategory;
  name: string;
  annualAmount: number | string;
  dueMonth: number;
  note: string;
}>({
  category: '稅',
  name: '',
  annualAmount: 0,
  dueMonth: 5,
  note: '',
});

const errorMsg = ref('');

watch(
  () => [props.open, props.item] as const,
  ([isOpen, item]) => {
    if (!isOpen) return;
    errorMsg.value = '';
    if (item) {
      form.category = item.category;
      form.name = item.name;
      form.annualAmount = item.annualAmount;
      form.dueMonth = item.dueMonth;
      form.note = item.note;
    } else {
      form.category = '稅';
      form.name = '';
      form.annualAmount = 0;
      form.dueMonth = 5;
      form.note = '';
    }
  },
  { immediate: true },
);

const monthlyPreview = computed(() => {
  const numericAmount = Number(form.annualAmount);
  if (!Number.isFinite(numericAmount) || numericAmount < 0) {
    return 0;
  }
  return Math.round(numericAmount / 12);
});

function handleSubmit(): void {
  if (form.name.trim() === '') {
    errorMsg.value = '請輸入支出項目名稱。';
    return;
  }
  const id = props.item ? props.item.id : `annual-${Date.now()}`;
  emit('save', {
    id,
    category: form.category,
    name: form.name.trim(),
    annualAmount: Math.max(0, Math.round(Number(form.annualAmount) || 0)),
    dueMonth: form.dueMonth,
    note: form.note.trim(),
  });
}
</script>

<template>
  <BaseModal
    :open="props.open"
    :title="isEditMode ? '編輯年度固定支出' : '新增年度固定支出'"
    subtitle="系統自動依年繳金額除以 12 計算月均攤提金額"
    @close="emit('close')"
  >
    <form :id="formId" novalidate class="space-y-4" @submit.prevent="handleSubmit">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="annual-cat" class="text-ink-secondary mb-1 block text-xs font-medium">
            類別
          </label>
          <select
            id="annual-cat"
            v-model="form.category"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
          >
            <option value="稅">稅</option>
            <option value="保險">保險</option>
            <option value="AI">AI</option>
          </select>
        </div>

        <div>
          <label for="annual-due" class="text-ink-secondary mb-1 block text-xs font-medium">
            繳費月份
          </label>
          <select
            id="annual-due"
            v-model.number="form.dueMonth"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
          >
            <option v-for="m in 12" :key="m" :value="m">{{ m }} 月</option>
          </select>
        </div>
      </div>

      <div>
        <label for="annual-name" class="text-ink-secondary mb-1 block text-xs font-medium">
          項目名稱
        </label>
        <input
          id="annual-name"
          v-model="form.name"
          type="text"
          placeholder="例如：房屋稅、地震/火險、Google AI Plus..."
          class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
        />
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="annual-amount" class="text-ink-secondary mb-1 block text-xs font-medium">
            年繳金額（TWD）
          </label>
          <input
            id="annual-amount"
            v-model.number="form.annualAmount"
            type="number"
            min="0"
            class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>
        <div
          class="bg-brand-soft/60 flex flex-col justify-end rounded-[var(--radius-control)] px-4 py-2"
        >
          <span class="text-ink-secondary text-xs">月平均攤提（年繳 ÷ 12）</span>
          <span class="text-brand font-serif text-lg font-bold tabular-nums">
            {{ formatCurrency(monthlyPreview) }} / 月
          </span>
        </div>
      </div>

      <div>
        <label for="annual-note" class="text-ink-secondary mb-1 block text-xs font-medium">
          備註（選填）
        </label>
        <input
          id="annual-note"
          v-model="form.note"
          type="text"
          placeholder="例如：信用卡扣款、自動續約提醒..."
          class="border-border bg-surface text-ink focus:border-brand w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm focus:outline-none"
        />
      </div>

      <p v-if="errorMsg" role="alert" class="text-danger text-xs font-medium">{{ errorMsg }}</p>
    </form>

    <template #footer>
      <div class="flex w-full items-center justify-between gap-2">
        <div>
          <BaseButton
            v-if="isEditMode && props.item"
            variant="danger"
            size="sm"
            @click="emit('delete', props.item.id)"
          >
            刪除項目
          </BaseButton>
        </div>
        <div class="flex items-center gap-2">
          <BaseButton variant="secondary" @click="emit('close')">取消</BaseButton>
          <BaseButton type="button" @click="handleSubmit">儲存項目</BaseButton>
        </div>
      </div>
    </template>
  </BaseModal>
</template>
