<script setup lang="ts">
import { computed, ref } from 'vue';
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

const yearColumns = computed(() => {
  const list = props.rows;
  if (list.length === 0) return [];
  const slotWidth = plotWidth / list.length;
  const barWidth = Math.max(12, Math.min(54, slotWidth * 0.62));

  return list.map((row, idx) => {
    const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
    let currentY = padTop + plotHeight;
    const segments: {
      key: string;
      label: string;
      colorVar: string;
      value: number;
      y: number;
      height: number;
    }[] = [];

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
      total: props.includeMortgage ? row.grandTotal : row.livingTotal,
      segments,
    };
  });
});

const focusedRow = computed(() =>
  hoveredYear.value !== null
    ? (props.rows.find((row) => row.year === hoveredYear.value) ?? null)
    : null,
);
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-ink font-serif text-lg font-bold">{{ props.title }}</h3>
        <p class="text-ink-secondary text-xs">
          對應原試算表「歷年總表」比較圖，點擊年份可前往該年度帳本明細
        </p>
      </div>
    </div>

    <div
      class="border-border bg-surface-muted/50 min-h-[2.5rem] rounded-[var(--radius-control)] border px-3.5 py-2 text-xs"
    >
      <template v-if="focusedRow">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
          <span class="text-ink font-mono font-bold">{{ focusedRow.year }} 年</span>
          <span class="text-brand font-semibold">
            生活合計 {{ formatCurrency(focusedRow.livingTotal) }}
          </span>
          <span class="text-ink-secondary"
            >房貸 {{ formatCurrency(focusedRow.mortgageTotal) }}</span
          >
          <span class="text-ink font-semibold">
            整年含房貸 {{ formatCurrency(focusedRow.grandTotal) }}
          </span>
        </div>
      </template>
      <template v-else>
        <p class="text-ink-muted">將游標停留在任一年度長條即可查看該年完整彙總金額。</p>
      </template>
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

        <line
          :x1="padLeft"
          :x2="svgWidth - padRight"
          :y1="padTop + plotHeight"
          :y2="padTop + plotHeight"
          stroke="var(--color-border-strong)"
        />

        <g
          v-for="col in yearColumns"
          :key="col.row.year"
          class="cursor-pointer"
          tabindex="0"
          role="button"
          :aria-label="`${col.row.year} 年合計 ${formatCurrency(col.total)}`"
          @mouseenter="hoveredYear = col.row.year"
          @mouseleave="hoveredYear = null"
          @focus="hoveredYear = col.row.year"
          @blur="hoveredYear = null"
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
            v-for="seg in col.segments"
            :key="seg.key"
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
            :fill="hoveredYear === col.row.year ? 'var(--color-ink)' : 'var(--color-ink-secondary)'"
            :font-weight="hoveredYear === col.row.year ? '700' : '400'"
            font-size="10.5"
            class="font-mono"
          >
            {{ col.row.year }}
          </text>
        </g>
      </svg>
    </div>
  </div>
</template>
