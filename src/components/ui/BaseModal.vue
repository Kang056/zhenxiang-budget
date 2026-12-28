<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';

interface Props {
  open: boolean;
  title: string;
  subtitle?: string;
}

const props = withDefaults(defineProps<Props>(), {
  subtitle: '',
});

const emit = defineEmits<{
  close: [];
}>();

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && props.open) {
    emit('close');
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.open"
      class="bg-ink/50 fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      :aria-label="props.title"
      @click.self="emit('close')"
    >
      <div
        class="animate-fade-slide-up border-border bg-surface max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-card)] border shadow-[var(--shadow-elevated)]"
      >
        <div class="border-border flex items-start justify-between gap-4 border-b px-6 py-4">
          <div>
            <h2 class="text-ink font-serif text-xl font-bold">{{ props.title }}</h2>
            <p v-if="props.subtitle" class="text-ink-secondary mt-1 text-xs">
              {{ props.subtitle }}
            </p>
          </div>
          <button
            type="button"
            class="text-ink-secondary hover:bg-surface-muted hover:text-ink cursor-pointer rounded-[var(--radius-control)] p-1.5 transition-colors"
            aria-label="關閉視窗"
            @click="emit('close')"
          >
            <svg
              class="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="px-6 py-5">
          <slot />
        </div>

        <div
          v-if="$slots.footer"
          class="border-border bg-surface-muted/50 flex flex-wrap items-center justify-end gap-2 border-t px-6 py-3.5"
        >
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>
