<script setup lang="ts">
interface Props {
  title: string;
  description: string;
}

const props = defineProps<Props>();
</script>

<template>
  <div
    class="border-border-strong bg-surface-muted/40 flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed px-6 py-12 text-center"
  >
    <p class="text-ink font-serif text-lg font-semibold">{{ props.title }}</p>
    <p class="text-ink-secondary mt-1.5 max-w-md text-sm">{{ props.description }}</p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
