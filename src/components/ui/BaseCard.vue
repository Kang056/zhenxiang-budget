<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevated?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  padding: 'md',
  elevated: false,
});

const paddingClass = computed(() => {
  switch (props.padding) {
    case 'none':
      return 'p-0';
    case 'sm':
      return 'p-4';
    case 'lg':
      return 'p-6 sm:p-8';
    default:
      return 'p-5 sm:p-6';
  }
});
</script>

<template>
  <section
    class="border-border bg-surface rounded-[var(--radius-card)] border transition-colors"
    :class="[
      paddingClass,
      props.elevated ? 'shadow-[var(--shadow-elevated)]' : 'shadow-[var(--shadow-card)]',
    ]"
  >
    <slot />
  </section>
</template>
