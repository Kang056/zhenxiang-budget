<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CategoryShareItem } from '@/types/budget';
import { formatCurrency, formatPercent } from '@/utils/formatters';

interface Props {
  items: readonly CategoryShareItem[];
  title?: string;
  centerLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: '支出結構佔比',
  centerLabel: '區間合計',
});

const hoveredKey = ref<string | null>(null);

const totalAmount = computed(() => props.items.reduce((sum, item) => sum + item.amount, 0));

const radius = 68;
const circumference = 2 * Math.PI * radius;

interface DonutSlice {
  readonly item: CategoryShareItem;
  readonly dashArray: string;
  readonly dashOffset: number;
}

const slices = computed<readonly DonutSlice[]>(() => {
  let accumulated = 0;
  return props.items
    .filter((item) => item.amount > 0)
    .map((item) => {
      const fraction = totalAmount.value > 0 ? item.amount / totalAmount.value : 0;
      const length = fraction * circumference;
      const slice: DonutSlice = {
        item,
        dashArray: `${length} ${circumference - length}`,
        dashOffset: -accumulated,
      };
      accumulated += length;
      return slice;
    });
});

const focusedItem = computed(() =>
  hoveredKey.value ? (props.items.find((i) => i.key === hoveredKey.value) ?? null) : null,
);
</script>

<template>
  <div class="space-y-4">
    <h3 class="text-ink font-serif text-lg font-bold">{{ props.title }}</h3>

    <div class="grid grid-cols-1 items-center gap-6 sm:grid-cols-[200px_1fr]">
      <div class="relative mx-auto flex h-[196px] w-[196px] items-center justify-center">
        <svg
          viewBox="0 0 180 180"
          class="h-full w-full -rotate-90"
          role="img"
          :aria-label="props.title"
        >
          <circle
            cx="90"
            cy="90"
            :r="radius"
            fill="none"
            stroke="var(--color-surface-muted)"
            stroke-width="22"
          />
          <circle
            v-for="slice in slices"
            :key="slice.item.key"
            cx="90"
            cy="90"
            :r="radius"
            fill="none"
            :stroke="slice.item.colorVar"
            :stroke-width="hoveredKey === slice.item.key ? 26 : 22"
            :stroke-dasharray="slice.dashArray"
            :stroke-dashoffset="slice.dashOffset"
            class="cursor-pointer transition-all duration-200"
            @mouseenter="hoveredKey = slice.item.key"
            @mouseleave="hoveredKey = null"
          />
        </svg>

        <div
          class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
        >
          <span class="text-ink-secondary text-[11px] font-medium">
            {{ focusedItem ? focusedItem.label : props.centerLabel }}
          </span>
          <span class="text-ink mt-0.5 font-serif text-lg font-bold tabular-nums">
            {{ formatCurrency(focusedItem ? focusedItem.amount : totalAmount) }}
          </span>
          <span v-if="focusedItem" class="text-brand text-xs font-medium tabular-nums">
            {{ formatPercent(focusedItem.percentage) }}
          </span>
        </div>
      </div>

      <ul class="space-y-2.5">
        <li
          v-for="item in props.items"
          :key="item.key"
          class="cursor-pointer rounded-[var(--radius-control)] px-2.5 py-1.5 transition-colors"
          :class="hoveredKey === item.key ? 'bg-surface-muted' : 'hover:bg-surface-muted/60'"
          @mouseenter="hoveredKey = item.key"
          @mouseleave="hoveredKey = null"
        >
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="text-ink inline-flex items-center gap-2 font-medium">
              <span
                class="h-2.5 w-2.5 shrink-0 rounded-full"
                :style="{ backgroundColor: item.colorVar }"
                aria-hidden="true"
              />
              {{ item.label }}
            </span>
            <span class="text-ink-secondary font-mono tabular-nums">
              {{ formatCurrency(item.amount) }}
              <span class="text-ink-muted ml-1">({{ formatPercent(item.percentage) }})</span>
            </span>
          </div>
          <div class="bg-surface-muted mt-1.5 h-1.5 w-full overflow-hidden rounded-full">
            <div
              class="h-full rounded-full transition-all duration-300"
              :style="{
                width: `${Math.min(100, item.percentage * 100)}%`,
                backgroundColor: item.colorVar,
              }"
            />
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>
