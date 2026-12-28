<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';

interface Props {
  open: boolean;
  isVerifying: boolean;
  errorMessage: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  close: [];
  submit: [password: string];
}>();

const formId = `edit-mode-unlock-form-${useId()}`;
const passwordInput = ref('');
const showPassword = ref(false);
const inputRef = ref<HTMLInputElement | null>(null);

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      passwordInput.value = '';
      showPassword.value = false;
      await nextTick();
      inputRef.value?.focus();
    }
  },
);

watch(
  () => props.errorMessage,
  async (msg) => {
    if (msg !== '' && props.open) {
      await nextTick();
      inputRef.value?.focus();
      inputRef.value?.select();
    }
  },
);

function handleSubmit(): void {
  if (props.isVerifying) {
    return;
  }
  emit('submit', passwordInput.value);
}
</script>

<template>
  <BaseModal
    :open="props.open"
    title="開啟編輯模式"
    subtitle="請輸入編輯模式密碼以解鎖新增、修改、刪除與備份還原功能"
    @close="emit('close')"
  >
    <form :id="formId" novalidate class="space-y-4" @submit.prevent="handleSubmit">
      <div
        class="border-border bg-surface-muted/60 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border px-3.5 py-2.5 text-xs"
      >
        <span class="text-ink-secondary">
          目前為唯讀檢視模式，解鎖後即可編輯月度開銷與年度固定支出。
        </span>
        <BaseBadge tone="brand">AES-256-GCM 驗證</BaseBadge>
      </div>

      <div>
        <label for="edit-mode-password" class="text-ink block text-sm font-medium">
          編輯模式密碼
        </label>
        <div class="relative mt-1.5">
          <input
            id="edit-mode-password"
            ref="inputRef"
            v-model="passwordInput"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="off"
            inputmode="numeric"
            placeholder="請輸入密碼..."
            :disabled="props.isVerifying"
            class="border-border bg-surface text-ink placeholder:text-ink-muted focus:border-brand w-full rounded-[var(--radius-control)] border py-2.5 pr-16 pl-3.5 font-mono text-sm tracking-widest focus:outline-none disabled:opacity-60"
          />
          <button
            type="button"
            class="text-ink-secondary hover:text-ink absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded px-2 py-1 text-xs font-medium transition-colors"
            :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? '隱藏' : '顯示' }}
          </button>
        </div>
      </div>

      <p
        v-if="props.errorMessage"
        role="alert"
        class="border-danger/30 bg-danger-soft text-danger rounded-[var(--radius-control)] border px-3 py-2 text-xs font-medium"
      >
        {{ props.errorMessage }}
      </p>
    </form>

    <template #footer>
      <BaseButton variant="secondary" :disabled="props.isVerifying" @click="emit('close')">
        取消
      </BaseButton>
      <BaseButton
        type="button"
        :disabled="props.isVerifying || passwordInput.trim().length === 0"
        @click="handleSubmit"
      >
        {{ props.isVerifying ? '驗證中...' : '確認解鎖編輯模式' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>
