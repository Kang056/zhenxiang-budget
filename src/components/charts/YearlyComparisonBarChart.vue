<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useStackedBarReveal } from '@/composables/useMotion';
import type { LivingCategoryKey, YearlySummaryRow } from '@/types/budget';
import { EXPENSE_CATEGORIES } from '@/utils/mortgage';
import { formatCompactCurrency, formatCurrency } from '@/utils/formatters';

interface Props {
  rows: readonly YearlySummaryRow[];
  includeMortgage?: boolean;
  title?: string;
}

const props = withDefaults(defineProps<Props>(), {
  includeMortgage: false,
  title: '歷年年度支出比較圖',
});

const emit = defineEmits<{
  selectYear: [year: number];
}>();

const hoveredYear = ref<number | null>(null);
const containerRef = ref<HTMLDivElement | null>(null);
const svgRef = ref<SVGSVGElement | null>(null);
const tooltipRef = ref<HTMLDivElement | null>(null);
const tooltipPosition = ref<{ x: number; y: number }>({ x: 0, y: 0 });

const livingMeta = EXPENSE_CATEGORIES.filter((cat) => cat.key !== 'mortgage');
const mortgageMeta = EXPENSE_CATEGORIES.find((cat) => cat.key === 'mortgage');

function getYearLivingSegment(row: YearlySummaryRow, key: LivingCategoryKey): number {
  return row[key];
}

const maxTotal = computed(() => {
  let max = 0;
  for (const row of props.rows) {
    const val = props.includeMortgage ? row.grandTotal : row.livingTotal;
    if (val > max) max = val;
  }
  if (max === 0) return 20000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(max)));
  return Math.ceil(max / (magnitude / 2)) * (magnitude / 2);
});

const svgWidth = 860;
const svgHeight = 300;
const padLeft = 68;
const padRight = 20;
const padTop = 20;
const padBottom = 42;
const plotWidth = svgWidth - padLeft - padRight;
const plotHeight = svgHeight - padTop - padBottom;

const yTicks = computed(() => {
  const steps = 4;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const value = (maxTotal.value / steps) * i;
    const y = padTop + plotHeight - (value / maxTotal.value) * plotHeight;
    return { value, y };
  });
});

interface YearBarSegment {
  readonly key: string;
  readonly label: string;
  readonly colorVar: string;
  readonly value: number;
  readonly y: number;
  readonly height: number;
}

interface YearBarColumn {
  readonly row: YearlySummaryRow;
  readonly x: number;
  readonly width: number;
  readonly topY: number;
  readonly total: number;
  readonly segments: readonly YearBarSegment[];
}

const yearColumns = computed<readonly YearBarColumn[]>(() => {
  const list = props.rows;
  if (list.length === 0) return [];
  const slotWidth = plotWidth / list.length;
  const barWidth = Math.max(12, Math.min(54, slotWidth * 0.62));

  return list.map((row, idx) => {
    const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
    let currentY = padTop + plotHeight;
    const segments: YearBarSegment[] = [];

    for (const cat of livingMeta) {
      const value = getYearLivingSegment(row, cat.key as LivingCategoryKey);
      if (value <= 0) continue;
      const height = (value / maxTotal.value) * plotHeight;
      currentY -= height;
      segments.push({
        key: cat.key,
        label: cat.label,
        colorVar: cat.colorVar,
        value,
        y: currentY,
        height: Math.max(1, height),
      });
    }

    if (props.includeMortgage && row.mortgageTotal > 0 && mortgageMeta) {
      const height = (row.mortgageTotal / maxTotal.value) * plotHeight;
      currentY -= height;
      segments.push({
        key: 'mortgage',
        label: mortgageMeta.label,
        colorVar: mortgageMeta.colorVar,
        value: row.mortgageTotal,
        y: currentY,
        height: Math.max(1, height),
      });
    }

    return {
      row,
      x,
      width: barWidth,
      topY: currentY,
      total: props.includeMortgage ? row.grandTotal : row.livingTotal,
      segments,
    };
  });
});

const focusedColumn = computed(() =>
  hoveredYear.value !== null
    ? (yearColumns.value.find((col) => col.row.year === hoveredYear.value) ?? null)
    : null,
);

const barSignature = computed(() =>
  yearColumns.value.map((col) => `${col.row.year}:${col.total}:${col.segments.length}`).join('|'),
);
useStackedBarReveal(svgRef, barSignature);

function updateTooltipPosition(year: number): void {
  const containerEl = containerRef.value;
  const svgEl = svgRef.value;
  const col = yearColumns.value.find((item) => item.row.year === year);
  if (!containerEl || !svgEl || !col) return;

  const containerRect = containerEl.getBoundingClientRect();
  const svgRect = svgEl.getBoundingClientRect();
  if (svgRect.width <= 0 || svgRect.height <= 0) return;

  const scaleX = svgRect.width / svgWidth;
  const scaleY = svgRect.height / svgHeight;

  const barLeft = svgRect.left - containerRect.left + col.x * scaleX;
  const barRight = svgRect.left - containerRect.left + (col.x + col.width) * scaleX;
  const barTop = svgRect.top - containerRect.top + col.topY * scaleY;

  const tipWidth = tooltipRef.value?.offsetWidth ?? 240;
  const tipHeight = tooltipRef.value?.offsetHeight ?? 160;
  const gap = 12;
  const edgePadding = 8;

  // 優先顯示於長條右側；空間不足時自動翻轉至左側
  let x: number;
  if (barRight + gap + tipWidth <= containerRect.width - edgePadding) {
    x = barRight + gap;
  } else if (barLeft - gap - tipWidth >= edgePadding) {
    x = barLeft - gap - tipWidth;
  } else {
    const maxX = Math.max(edgePadding, containerRect.width - tipWidth - edgePadding);
    x = Math.min(Math.max(edgePadding, barLeft), maxX);
  }

  const maxY = Math.max(edgePadding, containerRect.height - tipHeight - edgePadding);
  const y = Math.min(Math.max(edgePadding, barTop - 12), maxY);

  tooltipPosition.value = { x: Math.round(x), y: Math.round(y) };
}

async function handleBarFocus(year: number): Promise<void> {
  hoveredYear.value = year;
  updateTooltipPosition(year);
  await nextTick();
  if (hoveredYear.value === year) {
    updateTooltipPosition(year);
  }
}

function handleBarLeave(): void {
  hoveredYear.value = null;
}

function handleScroll(): void {
  if (hoveredYear.value !== null) {
    updateTooltipPosition(hoveredYear.value);
  }
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-ink font-serif text-lg font-bold">{{ props.title }}</h3>
        <p class="text-ink-secondary text-xs">
          對應原試算表「歷年總表」比較圖，游標移至年度長條查看明細，點擊可前往該年度帳本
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

          <line
            :x1="padLeft"
            :x2="svgWidth - padRight"
            :y1="padTop + plotHeight"
            :y2="padTop + plotHeight"
            stroke="var(--color-border-strong)"
          />

          <g
            v-for="(col, colIdx) in yearColumns"
            :key="col.row.year"
            class="cursor-pointer"
            tabindex="0"
            role="button"
            :aria-label="`${col.row.year} 年合計 ${formatCurrency(col.total)}`"
            @mouseenter="handleBarFocus(col.row.year)"
            @mouseleave="handleBarLeave"
            @focus="handleBarFocus(col.row.year)"
            @blur="handleBarLeave"
            @click="emit('selectYear', col.row.year)"
            @keydown.enter="emit('selectYear', col.row.year)"
          >
            <rect
              :x="col.x - 4"
              :y="padTop"
              :width="col.width + 8"
              :height="plotHeight"
              rx="4"
              :fill="hoveredYear === col.row.year ? 'var(--color-brand-soft)' : 'transparent'"
              fill-opacity="0.55"
            />
            <rect
              v-for="(seg, segIdx) in col.segments"
              :key="seg.key"
              data-bar-seg
              :data-col-idx="colIdx"
              :data-seg-idx="segIdx"
              :x="col.x"
              :y="seg.y"
              :width="col.width"
              :height="seg.height"
              :fill="seg.colorVar"
              rx="1.5"
            />
            <text
              v-if="yearColumns.length <= 16 || col.row.year % 5 === 0 || col.row.year === 2025"
              :x="col.x + col.width / 2"
              :y="padTop + plotHeight + 18"
              text-anchor="middle"
              :fill="
                hoveredYear === col.row.year ? 'var(--color-ink)' : 'var(--color-ink-secondary)'
              "
              :font-weight="hoveredYear === col.row.year ? '700' : '400'"
              font-size="10.5"
              class="font-mono"
            >
              {{ col.row.year }}
            </text>
          </g>
        </svg>
      </div>

      <!-- 年度長條旁浮動明細視窗 -->
      <div
        v-if="focusedColumn"
        ref="tooltipRef"
        data-testid="yearly-bar-tooltip"
        role="tooltip"
        class="border-border-strong/70 bg-surface-elevated pointer-events-none absolute top-0 left-0 z-20 w-60 rounded-[var(--radius-card)] border px-3.5 py-2.5 text-xs shadow-[var(--shadow-elevated)]"
        :style="{
          transform: `translate3d(${tooltipPosition.x}px, ${tooltipPosition.y}px, 0)`,
        }"
      >
        <div class="border-border/70 flex items-center justify-between gap-2 border-b pb-1.5">
          <span class="text-ink font-mono font-bold">{{ focusedColumn.row.year }} 年</span>
          <span class="text-brand font-bold tabular-nums">
            生活 {{ formatCurrency(focusedColumn.row.livingTotal) }}
          </span>
        </div>

        <ul v-if="focusedColumn.segments.length > 0" class="mt-2 space-y-1">
          <li
            v-for="seg in focusedColumn.segments"
            :key="seg.key"
            class="flex items-center justify-between gap-3 tabular-nums"
          >
            <span class="text-ink-secondary inline-flex items-center gap-1.5">
              <span
                class="h-2 w-2 shrink-0 rounded-full"
                :style="{ backgroundColor: seg.colorVar }"
                aria-hidden="true"
              />
              {{ seg.label }}
            </span>
            <span class="text-ink font-medium">{{ formatCurrency(seg.value) }}</span>
          </li>
        </ul>
        <p v-else class="text-ink-muted mt-2">該年度尚無生活開銷紀錄</p>

        <div class="border-border/70 mt-2 space-y-1 border-t pt-1.5 tabular-nums">
          <div class="flex items-center justify-between gap-3">
            <span class="text-ink-secondary">房貸合計</span>
            <span class="text-ink font-medium">
              {{ formatCurrency(focusedColumn.row.mortgageTotal) }}
            </span>
          </div>
          <div class="flex items-center justify-between gap-3 font-semibold">
            <span class="text-ink">整年含房貸</span>
            <span class="text-brand">{{ formatCurrency(focusedColumn.row.grandTotal) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
