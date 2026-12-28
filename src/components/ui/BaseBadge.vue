<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  tone?: 'brand' | 'accent' | 'neutral' | 'danger' | 'success';
}

const props = withDefaults(defineProps<Props>(), {
  tone: 'neutral',
});

const toneClass = computed(() => {
  switch (props.tone) {
    case 'brand':
      return 'bg-brand-soft text-brand border-brand/20';
    case 'accent':
      return 'bg-accent-soft text-accent border-accent/25';
    case 'danger':
      return 'bg-danger-soft text-danger border-danger/25';
    case 'success':
      return 'bg-success-soft text-success border-success/25';
    default:
      return 'bg-surface-muted text-ink-secondary border-border';
  }
});
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
    :class="toneClass"
  >
    <slot />
  </span>
</template>
