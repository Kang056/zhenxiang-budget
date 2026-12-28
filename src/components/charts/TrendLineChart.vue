<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ComputedMonthlyRecord } from '@/types/budget';
import { formatCompactCurrency, formatCurrency } from '@/utils/formatters';

interface Props {
  records: readonly ComputedMonthlyRecord[];
  includeMortgage?: boolean;
  title?: string;
}

const props = withDefaults(defineProps<Props>(), {
  includeMortgage: false,
  title: '月度開銷趨勢折線圖',
});

const hoveredIdx = ref<number | null>(null);

const series = computed(() => {
  const sorted = [...props.records].sort((a, b) => a.id.localeCompare(b.id));
  return sorted.length > 24 ? sorted.slice(sorted.length - 24) : sorted;
});

function getValue(rec: ComputedMonthlyRecord): number {
  return props.includeMortgage ? rec.grandTotal : rec.livingTotal;
}

const averageValue = computed(() => {
  if (series.value.length === 0) return 0;
  const total = series.value.reduce((sum, rec) => sum + getValue(rec), 0);
  return Math.round(total / series.value.length);
});

const maxValue = computed(() => {
  let max = 0;
  for (const rec of series.value) {
    const v = getValue(rec);
    if (v > max) max = v;
  }
  if (max === 0) return 5000;
  return Math.ceil(max * 1.15);
});

const svgWidth = 860;
const svgHeight = 260;
const padLeft = 64;
const padRight = 24;
const padTop = 20;
const padBottom = 40;
const plotWidth = svgWidth - padLeft - padRight;
const plotHeight = svgHeight - padTop - padBottom;

const points = computed(() => {
  const list = series.value;
  if (list.length === 0) return [];
  return list.map((rec, idx) => {
    const x =
      list.length === 1 ? padLeft + plotWidth / 2 : padLeft + (idx / (list.length - 1)) * plotWidth;
    const val = getValue(rec);
    const y = padTop + plotHeight - (val / maxValue.value) * plotHeight;
    return { rec, x, y, val };
  });
});

const polylinePath = computed(() =>
  points.value
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' '),
);

const areaPath = computed(() => {
  const pts = points.value;
  if (pts.length === 0) return '';
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (!first || !last) return '';
  const baselineY = (padTop + plotHeight).toFixed(1);
  return `${polylinePath.value} L ${last.x.toFixed(1)} ${baselineY} L ${first.x.toFixed(1)} ${baselineY} Z`;
});

const avgY = computed(
  () => padTop + plotHeight - (averageValue.value / maxValue.value) * plotHeight,
);

const yTicks = computed(() => {
  const steps = 4;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const value = (maxValue.value / steps) * i;
    const y = padTop + plotHeight - (value / maxValue.value) * plotHeight;
    return { value, y };
  });
});

const focusedPoint = computed(() =>
  hoveredIdx.value !== null ? (points.value[hoveredIdx.value] ?? null) : null,
);
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-ink font-serif text-lg font-bold">{{ props.title }}</h3>
        <p class="text-ink-secondary text-xs">
          虛線為區間月平均：
          <span class="text-accent font-semibold tabular-nums">
            {{ formatCurrency(averageValue) }}
          </span>
        </p>
      </div>
      <div
        v-if="focusedPoint"
        class="bg-brand-soft text-brand rounded-[var(--radius-control)] px-3 py-1 text-xs font-medium tabular-nums"
      >
        {{ focusedPoint.rec.id }}：{{ formatCurrency(focusedPoint.val) }}
        <span v-if="focusedPoint.rec.extraNote" class="text-ink-secondary ml-1.5">
          ({{ focusedPoint.rec.extraNote }})
        </span>
      </div>
    </div>

    <div class="w-full overflow-x-auto">
      <svg
        :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
        class="h-auto w-full min-w-[540px]"
        role="img"
        :aria-label="props.title"
      >
        <g v-for="tick in yTicks" :key="tick.value">
          <line
            :x1="padLeft"
            :x2="svgWidth - padRight"
            :y1="tick.y"
            :y2="tick.y"
            stroke="var(--color-border)"
            stroke-dasharray="3 3"
          />
          <text
            :x="padLeft - 8"
            :y="tick.y + 4"
            text-anchor="end"
            fill="var(--color-ink-muted)"
            font-size="11"
            class="tabular-nums"
          >
            {{ formatCompactCurrency(tick.value) }}
          </text>
        </g>

        <!-- 平均線 -->
        <line
          v-if="series.length > 0"
          :x1="padLeft"
          :x2="svgWidth - padRight"
          :y1="avgY"
          :y2="avgY"
          stroke="var(--color-accent)"
          stroke-width="1.5"
          stroke-dasharray="6 4"
        />

        <!-- 面積與折線 -->
        <path v-if="areaPath" :d="areaPath" fill="var(--color-brand)" fill-opacity="0.12" />
        <path
          v-if="polylinePath"
          :d="polylinePath"
          fill="none"
          stroke="var(--color-brand)"
          stroke-width="2.5"
          stroke-linejoin="round"
          stroke-linecap="round"
        />

        <!-- 節點 -->
        <g
          v-for="(pt, idx) in points"
          :key="pt.rec.id"
          class="cursor-pointer"
          @mouseenter="hoveredIdx = idx"
          @mouseleave="hoveredIdx = null"
        >
          <circle
            :cx="pt.x"
            :cy="pt.y"
            :r="hoveredIdx === idx ? 6 : 3.5"
            :fill="hoveredIdx === idx ? 'var(--color-accent)' : 'var(--color-brand)'"
            stroke="var(--color-surface)"
            stroke-width="2"
          />
          <text
            v-if="points.length <= 14 || idx % 2 === 0"
            :x="pt.x"
            :y="padTop + plotHeight + 20"
            text-anchor="middle"
            fill="var(--color-ink-secondary)"
            font-size="10.5"
            class="font-mono"
          >
            {{ pt.rec.id.slice(2) }}
          </text>
        </g>
      </svg>
    </div>
  </div>
</template>
