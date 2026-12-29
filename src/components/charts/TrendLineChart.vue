<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useTrendLineReveal } from '@/composables/useMotion';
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
const containerRef = ref<HTMLDivElement | null>(null);
const svgRef = ref<SVGSVGElement | null>(null);
const tooltipRef = ref<HTMLDivElement | null>(null);
const tooltipPosition = ref<{ x: number; y: number }>({ x: 0, y: 0 });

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
  const stepWidth = list.length > 1 ? plotWidth / (list.length - 1) : plotWidth;
  return list.map((rec, idx) => {
    const x =
      list.length === 1 ? padLeft + plotWidth / 2 : padLeft + (idx / (list.length - 1)) * plotWidth;
    const val = getValue(rec);
    const y = padTop + plotHeight - (val / maxValue.value) * plotHeight;
    return { rec, x, y, val, hitWidth: Math.max(16, Math.min(44, stepWidth)) };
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

const focusedDiffFromAvg = computed(() => {
  if (!focusedPoint.value) return 0;
  return focusedPoint.value.val - averageValue.value;
});

const trendSignature = computed(() => points.value.map((pt) => `${pt.rec.id}:${pt.val}`).join('|'));
useTrendLineReveal(svgRef, trendSignature);

function updateTooltipPosition(idx: number): void {
  const containerEl = containerRef.value;
  const svgEl = svgRef.value;
  const pt = points.value[idx];
  if (!containerEl || !svgEl || !pt) return;

  const containerRect = containerEl.getBoundingClientRect();
  const svgRect = svgEl.getBoundingClientRect();
  if (svgRect.width <= 0 || svgRect.height <= 0) return;

  const scaleX = svgRect.width / svgWidth;
  const scaleY = svgRect.height / svgHeight;

  const pointX = svgRect.left - containerRect.left + pt.x * scaleX;
  const pointY = svgRect.top - containerRect.top + pt.y * scaleY;

  const tipWidth = tooltipRef.value?.offsetWidth ?? 216;
  const tipHeight = tooltipRef.value?.offsetHeight ?? 110;
  const gap = 14;
  const edgePadding = 8;

  let x: number;
  if (pointX + gap + tipWidth <= containerRect.width - edgePadding) {
    x = pointX + gap;
  } else if (pointX - gap - tipWidth >= edgePadding) {
    x = pointX - gap - tipWidth;
  } else {
    const maxX = Math.max(edgePadding, containerRect.width - tipWidth - edgePadding);
    x = Math.min(Math.max(edgePadding, pointX - tipWidth / 2), maxX);
  }

  const maxY = Math.max(edgePadding, containerRect.height - tipHeight - edgePadding);
  const y = Math.min(Math.max(edgePadding, pointY - tipHeight / 2), maxY);

  tooltipPosition.value = { x: Math.round(x), y: Math.round(y) };
}

async function handlePointFocus(idx: number): Promise<void> {
  hoveredIdx.value = idx;
  updateTooltipPosition(idx);
  await nextTick();
  if (hoveredIdx.value === idx) {
    updateTooltipPosition(idx);
  }
}

function handlePointLeave(): void {
  hoveredIdx.value = null;
}

function handleScroll(): void {
  if (hoveredIdx.value !== null) {
    updateTooltipPosition(hoveredIdx.value);
  }
}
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
          （游標移至節點可檢視各月明細）
        </p>
      </div>
    </div>

    <div ref="containerRef" class="relative w-full">
      <div class="w-full overflow-x-auto" @scroll.passive="handleScroll">
        <svg
          ref="svgRef"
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
            data-trend-avg
            :x1="padLeft"
            :x2="svgWidth - padRight"
            :y1="avgY"
            :y2="avgY"
            stroke="var(--color-accent)"
            stroke-width="1.5"
            stroke-dasharray="6 4"
          />

          <!-- 面積與折線 -->
          <path
            v-if="areaPath"
            data-trend-area
            :d="areaPath"
            fill="var(--color-brand)"
            fill-opacity="0.12"
          />
          <path
            v-if="polylinePath"
            data-trend-line
            :d="polylinePath"
            fill="none"
            stroke="var(--color-brand)"
            stroke-width="2.5"
            stroke-linejoin="round"
            stroke-linecap="round"
          />

          <!-- 懸浮輔助垂直線 -->
          <line
            v-if="focusedPoint"
            :x1="focusedPoint.x"
            :x2="focusedPoint.x"
            :y1="padTop"
            :y2="padTop + plotHeight"
            stroke="var(--color-brand)"
            stroke-opacity="0.35"
            stroke-dasharray="3 3"
          />

          <!-- 節點與垂直感應區 -->
          <g
            v-for="(pt, idx) in points"
            :key="pt.rec.id"
            class="cursor-pointer"
            tabindex="0"
            role="graphics-symbol"
            :aria-label="`${pt.rec.id} ${formatCurrency(pt.val)}`"
            @mouseenter="handlePointFocus(idx)"
            @mouseleave="handlePointLeave"
            @focus="handlePointFocus(idx)"
            @blur="handlePointLeave"
          >
            <rect
              :x="pt.x - pt.hitWidth / 2"
              :y="padTop"
              :width="pt.hitWidth"
              :height="plotHeight"
              fill="transparent"
            />
            <circle
              data-trend-dot
              :cx="pt.x"
              :cy="pt.y"
              :r="hoveredIdx === idx ? 6 : 3.5"
              :fill="hoveredIdx === idx ? 'var(--color-accent)' : 'var(--color-brand)'"
              stroke="var(--color-surface)"
              stroke-width="2"
            />
            <text
              v-if="points.length <= 14 || idx % 2 === 0 || hoveredIdx === idx"
              :x="pt.x"
              :y="padTop + plotHeight + 20"
              text-anchor="middle"
              :fill="hoveredIdx === idx ? 'var(--color-ink)' : 'var(--color-ink-secondary)'"
              :font-weight="hoveredIdx === idx ? '700' : '400'"
              font-size="10.5"
              class="font-mono"
            >
              {{ pt.rec.id.slice(2) }}
            </text>
          </g>
        </svg>
      </div>

      <!-- 節點旁浮動明細視窗 -->
      <div
        v-if="focusedPoint"
        ref="tooltipRef"
        data-testid="trend-line-tooltip"
        role="tooltip"
        class="border-border-strong/70 bg-surface-elevated pointer-events-none absolute top-0 left-0 z-20 w-56 rounded-[var(--radius-card)] border px-3.5 py-2.5 text-xs shadow-[var(--shadow-elevated)]"
        :style="{
          transform: `translate3d(${tooltipPosition.x}px, ${tooltipPosition.y}px, 0)`,
        }"
      >
        <div class="border-border/70 flex items-center justify-between gap-2 border-b pb-1.5">
          <span class="text-ink font-mono font-bold">{{ focusedPoint.rec.id }}</span>
          <span class="text-brand font-bold tabular-nums">
            {{ formatCurrency(focusedPoint.val) }}
          </span>
        </div>

        <div class="mt-2 space-y-1 tabular-nums">
          <div class="flex items-center justify-between gap-3">
            <span class="text-ink-secondary">
              {{ props.includeMortgage ? '含房貸總支出' : '生活開銷合計' }}
            </span>
            <span class="text-ink font-medium">{{ formatCurrency(focusedPoint.val) }}</span>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span class="text-ink-secondary">與區間月均差</span>
            <span
              class="font-medium"
              :class="focusedDiffFromAvg > 0 ? 'text-danger' : 'text-success'"
            >
              {{ focusedDiffFromAvg >= 0 ? '+' : '-'
              }}{{ formatCurrency(Math.abs(focusedDiffFromAvg)) }}
            </span>
          </div>
        </div>

        <p
          v-if="focusedPoint.rec.extraNote"
          class="bg-accent-soft/70 text-accent mt-2 rounded-[var(--radius-control)] px-2 py-1 leading-relaxed"
        >
          備註：{{ focusedPoint.rec.extraNote }}
        </p>
      </div>
    </div>
  </div>
</template>
