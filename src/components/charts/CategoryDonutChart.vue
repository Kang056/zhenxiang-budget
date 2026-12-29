<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import BaseAnimatedCurrency from '@/components/ui/BaseAnimatedCurrency.vue';
import { useDonutChartReveal } from '@/composables/useMotion';
import type { CategoryShareItem } from '@/types/budget';
import { formatCurrency, formatPercent } from '@/utils/formatters';

interface Props {
  items: readonly CategoryShareItem[];
  title?: string;
  centerLabel?: string;
  compact?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: '支出結構佔比',
  centerLabel: '區間合計',
  compact: false,
});

const hoveredKey = ref<string | null>(null);
const wrapperRef = ref<HTMLDivElement | null>(null);
const svgRef = ref<SVGSVGElement | null>(null);
const tooltipRef = ref<HTMLDivElement | null>(null);
const tooltipPosition = ref<{ x: number; y: number }>({ x: 0, y: 0 });

const totalAmount = computed(() => props.items.reduce((sum, item) => sum + item.amount, 0));

const radius = 68;
const circumference = 2 * Math.PI * radius;

interface DonutSlice {
  readonly item: CategoryShareItem;
  readonly dashArray: string;
  readonly dashOffset: number;
  /** 切片中點在 SVG 座標系（180×180，已順時針由頂端 -90° 展開）的位置 */
  readonly anchorX: number;
  readonly anchorY: number;
}

const slices = computed<readonly DonutSlice[]>(() => {
  let accumulated = 0;
  return props.items
    .filter((item) => item.amount > 0)
    .map((item) => {
      const fraction = totalAmount.value > 0 ? item.amount / totalAmount.value : 0;
      const length = fraction * circumference;
      const midFraction = (accumulated + length / 2) / circumference;
      // SVG 經過 -rotate-90，起始角為 -π/2（正上方）順時針展開
      const angle = -Math.PI / 2 + midFraction * Math.PI * 2;
      const anchorX = 90 + radius * Math.cos(angle);
      const anchorY = 90 + radius * Math.sin(angle);
      const slice: DonutSlice = {
        item,
        dashArray: `${length} ${circumference - length}`,
        dashOffset: -accumulated,
        anchorX,
        anchorY,
      };
      accumulated += length;
      return slice;
    });
});

const focusedItem = computed(() =>
  hoveredKey.value ? (props.items.find((i) => i.key === hoveredKey.value) ?? null) : null,
);

const donutSignature = computed(() =>
  props.items.map((item) => `${item.key}:${item.amount}`).join('|'),
);
useDonutChartReveal(wrapperRef, donutSignature);

function updateTooltipPosition(key: string): void {
  const wrapperEl = wrapperRef.value;
  const svgEl = svgRef.value;
  if (!wrapperEl || !svgEl) return;

  const wrapperRect = wrapperEl.getBoundingClientRect();
  const svgRect = svgEl.getBoundingClientRect();
  if (svgRect.width <= 0 || svgRect.height <= 0) return;

  const slice = slices.value.find((s) => s.item.key === key);
  const svgX = slice ? slice.anchorX : 90;
  const svgY = slice ? slice.anchorY : 90;

  const pointX = svgRect.left - wrapperRect.left + (svgX / 180) * svgRect.width;
  const pointY = svgRect.top - wrapperRect.top + (svgY / 180) * svgRect.height;

  const tipWidth = tooltipRef.value?.offsetWidth ?? 196;
  const tipHeight = tooltipRef.value?.offsetHeight ?? 84;
  const gap = 14;
  const edgePadding = 8;

  let x: number;
  if (pointX + gap + tipWidth <= wrapperRect.width - edgePadding) {
    x = pointX + gap;
  } else if (pointX - gap - tipWidth >= edgePadding) {
    x = pointX - gap - tipWidth;
  } else {
    const maxX = Math.max(edgePadding, wrapperRect.width - tipWidth - edgePadding);
    x = Math.min(Math.max(edgePadding, pointX - tipWidth / 2), maxX);
  }

  const maxY = Math.max(edgePadding, wrapperRect.height - tipHeight - edgePadding);
  const y = Math.min(Math.max(edgePadding, pointY - tipHeight / 2), maxY);

  tooltipPosition.value = { x: Math.round(x), y: Math.round(y) };
}

async function handleFocus(key: string): Promise<void> {
  hoveredKey.value = key;
  updateTooltipPosition(key);
  await nextTick();
  if (hoveredKey.value === key) {
    updateTooltipPosition(key);
  }
}

function handleLeave(): void {
  hoveredKey.value = null;
}
</script>

<template>
  <div class="space-y-3 sm:space-y-4">
    <h3 class="text-ink font-serif text-base font-bold sm:text-lg">{{ props.title }}</h3>

    <div
      ref="wrapperRef"
      class="relative grid grid-cols-1 items-center"
      :class="props.compact ? 'gap-3' : 'gap-4 sm:grid-cols-[200px_1fr] sm:gap-6'"
    >
      <div
        class="relative mx-auto flex items-center justify-center"
        :class="
          props.compact ? 'h-[152px] w-[152px]' : 'h-[164px] w-[164px] sm:h-[196px] sm:w-[196px]'
        "
      >
        <svg
          ref="svgRef"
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
            data-donut-slice
            cx="90"
            cy="90"
            :r="radius"
            fill="none"
            :stroke="slice.item.colorVar"
            :stroke-width="hoveredKey === slice.item.key ? 26 : 22"
            :stroke-dasharray="slice.dashArray"
            :stroke-dashoffset="slice.dashOffset"
            tabindex="0"
            role="graphics-symbol"
            :aria-label="`${slice.item.label} ${formatCurrency(slice.item.amount)}`"
            class="cursor-pointer transition-all duration-200"
            @mouseenter="handleFocus(slice.item.key)"
            @mouseleave="handleLeave"
            @focus="handleFocus(slice.item.key)"
            @blur="handleLeave"
          />
        </svg>

        <div
          class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
        >
          <span class="text-ink-secondary text-[11px] font-medium">
            {{ props.centerLabel }}
          </span>
          <span class="text-ink mt-0.5 font-serif text-lg font-bold tabular-nums">
            <BaseAnimatedCurrency :amount="totalAmount" />
          </span>
        </div>
      </div>

      <ul class="space-y-2.5">
        <li
          v-for="item in props.items"
          :key="item.key"
          class="cursor-pointer rounded-[var(--radius-control)] px-2.5 py-1.5 transition-colors"
          :class="hoveredKey === item.key ? 'bg-surface-muted' : 'hover:bg-surface-muted/60'"
          @mouseenter="handleFocus(item.key)"
          @mouseleave="handleLeave"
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
              <BaseAnimatedCurrency :amount="item.amount" />
              <span class="text-ink-muted ml-1">({{ formatPercent(item.percentage) }})</span>
            </span>
          </div>
          <div class="bg-surface-muted mt-1.5 h-1.5 w-full overflow-hidden rounded-full">
            <div
              data-donut-bar
              class="h-full rounded-full transition-all duration-300"
              :style="{
                width: `${Math.min(100, item.percentage * 100)}%`,
                backgroundColor: item.colorVar,
              }"
            />
          </div>
        </li>
      </ul>

      <!-- 圓環切片旁浮動明細視窗 -->
      <div
        v-if="focusedItem"
        ref="tooltipRef"
        data-testid="donut-chart-tooltip"
        role="tooltip"
        class="border-border-strong/70 bg-surface-elevated pointer-events-none absolute top-0 left-0 z-20 w-48 rounded-[var(--radius-card)] border px-3.5 py-2.5 text-xs shadow-[var(--shadow-elevated)]"
        :style="{
          transform: `translate3d(${tooltipPosition.x}px, ${tooltipPosition.y}px, 0)`,
        }"
      >
        <div class="border-border/70 flex items-center justify-between gap-2 border-b pb-1.5">
          <span class="text-ink inline-flex items-center gap-1.5 font-bold">
            <span
              class="h-2.5 w-2.5 shrink-0 rounded-full"
              :style="{ backgroundColor: focusedItem.colorVar }"
              aria-hidden="true"
            />
            {{ focusedItem.label }}
          </span>
          <span class="text-brand font-bold tabular-nums">
            {{ formatPercent(focusedItem.percentage) }}
          </span>
        </div>
        <div class="mt-2 flex items-center justify-between gap-3 tabular-nums">
          <span class="text-ink-secondary">區間金額</span>
          <span class="text-ink font-semibold">{{ formatCurrency(focusedItem.amount) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
