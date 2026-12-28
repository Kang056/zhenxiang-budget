<script setup lang="ts">
interface Props {
  label: string;
  value: string;
  subtext?: string;
  accentColor?: string;
}

const props = withDefaults(defineProps<Props>(), {
  subtext: '',
  accentColor: 'var(--color-brand)',
});
</script>

<template>
  <div
    class="border-border bg-surface relative overflow-hidden rounded-[var(--radius-card)] border p-4 shadow-[var(--shadow-card)] sm:p-5"
  >
    <span
      class="absolute inset-x-0 top-0 h-1"
      :style="{ backgroundColor: props.accentColor }"
      aria-hidden="true"
    />
    <p class="text-ink-secondary text-xs font-medium tracking-wide">{{ props.label }}</p>
    <p class="text-ink mt-2 font-serif text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
      {{ props.value }}
    </p>
    <p v-if="props.subtext" class="text-ink-muted mt-1.5 text-xs">
      {{ props.subtext }}
    </p>
  </div>
</template>
