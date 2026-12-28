<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
});

const variantClass = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-brand text-ink-inverse hover:bg-brand-hover border-transparent';
    case 'secondary':
      return 'bg-surface text-ink border-border hover:bg-surface-muted';
    case 'danger':
      return 'bg-danger-soft text-danger border-danger/30 hover:bg-danger hover:text-ink-inverse';
    case 'ghost':
      return 'bg-transparent text-ink-secondary border-transparent hover:bg-surface-muted hover:text-ink';
    default:
      return 'bg-brand text-ink-inverse border-transparent';
  }
});

const sizeClass = computed(() =>
  props.size === 'sm' ? 'px-3 py-1.5 text-xs gap-1.5' : 'px-4 py-2 text-sm gap-2',
);
</script>

<template>
  <button
    :type="props.type"
    :disabled="props.disabled"
    class="focus-visible:outline-brand inline-flex cursor-pointer items-center justify-center rounded-[var(--radius-control)] border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    :class="[variantClass, sizeClass]"
  >
    <slot />
  </button>
</template>
