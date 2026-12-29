<script setup lang="ts">
import { computed } from 'vue';
import BaseAnimatedCurrency from '@/components/ui/BaseAnimatedCurrency.vue';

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

interface ParsedCurrencyValue {
  readonly prefix: string;
  readonly amount: number;
  readonly suffix: string;
}

/** 自動解析含金額格式之字串（例如 "$107,717"、"$1,043 / 月"），套用往上加與跳動特效 */
const parsedCurrency = computed<ParsedCurrencyValue | null>(() => {
  const match = /^([+-]?)\$([\d,]+)(.*)$/.exec(props.value.trim());
  if (!match) return null;
  const amount = Number((match[2] ?? '').replace(/,/g, ''));
  if (!Number.isFinite(amount)) return null;
  return {
    prefix: match[1] ?? '',
    amount,
    suffix: match[3] ?? '',
  };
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
      <BaseAnimatedCurrency
        v-if="parsedCurrency"
        :amount="parsedCurrency.amount"
        :prefix="parsedCurrency.prefix"
        :suffix="parsedCurrency.suffix"
      />
      <template v-else>{{ props.value }}</template>
    </p>
    <p v-if="props.subtext" class="text-ink-muted mt-1.5 text-xs">
      {{ props.subtext }}
    </p>
  </div>
</template>
