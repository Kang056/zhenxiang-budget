<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useStackedBarReveal } from '@/composables/useMotion';
import type { ComputedMonthlyRecord, ExpenseCategoryKey } from '@/types/budget';
import { EXPENSE_CATEGORIES, LIVING_CATEGORY_KEYS } from '@/utils/mortgage';
import { formatCompactCurrency, formatCurrency } from '@/utils/formatters';

interface Props {
  records: readonly ComputedMonthlyRecord[];
  includeMortgage?: boolean;
  selectedCategories?: readonly ExpenseCategoryKey[];
  title?: string;
  actionHint?: string;
  interactive?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  includeMortgage: false,
  selectedCategories: () => LIVING_CATEGORY_KEYS,
  title: '月度開銷堆疊長條圖',
  actionHint: '點擊長條可檢視該月明細',
  interactive: true,
});

const emit = defineEmits<{
  selectRecord: [record: ComputedMonthlyRecord];
}>();

const hoveredIndex = ref<number | null>(null);
const containerRef = ref<HTMLDivElement | null>(null);
const svgRef = ref<SVGSVGElement | null>(null);
const tooltipRef = ref<HTMLDivElement | null>(null);
const tooltipPosition = ref<{ x: number; y: number }>({ x: 0, y: 0 });

const activeCategories = computed(() =>
  EXPENSE_CATEGORIES.filter((cat) => {
    if (!props.includeMortgage && cat.key === 'mortgage') {
      return false;
    }
    return props.selectedCategories.includes(cat.key);
  }),
);

// 圖表採時間升冪排列，並於期數過多時最多取最近 24 期保持可讀性
const displayedRecords = computed(() => {
  const sorted = [...props.records].sort((a, b) => a.id.localeCompare(b.id));
  if (sorted.length > 24) {
    return sorted.slice(sorted.length - 24);
  }
  return sorted;
});

function getVal(record: ComputedMonthlyRecord, key: ExpenseCategoryKey): number {
  return key === 'mortgage' ? record.mortgageAmount : record[key];
}

const maxBarTotal = computed(() => {
  let max = 0;
  for (const rec of displayedRecords.value) {
    const sum = activeCategories.value.reduce((acc, cat) => acc + getVal(rec, cat.key), 0);
    if (sum > max) max = sum;
  }
  if (max === 0) return 5000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(max)));
  return Math.ceil(max / (magnitude / 2)) * (magnitude / 2);
});

const svgWidth = 860;
const svgHeight = 320;
const padLeft = 64;
const padRight = 20;
const padTop = 20;
const padBottom = 46;
const plotWidth = svgWidth - padLeft - padRight;
const plotHeight = svgHeight - padTop - padBottom;

const yTicks = computed(() => {
  const steps = 4;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const value = (maxBarTotal.value / steps) * i;
    const y = padTop + plotHeight - (value / maxBarTotal.value) * plotHeight;
    return { value, y };
  });
});

interface BarSegment {
  readonly key: ExpenseCategoryKey;
  readonly label: string;
  readonly colorVar: string;
  readonly value: number;
  readonly y: number;
  readonly height: number;
}

interface BarColumn {
  readonly record: ComputedMonthlyRecord;
  readonly x: number;
  readonly width: number;
  readonly topY: number;
  readonly total: number;
  readonly segments: readonly BarSegment[];
}

const columns = computed<readonly BarColumn[]>(() => {
  const list = displayedRecords.value;
  if (list.length === 0) return [];
  const slotWidth = plotWidth / list.length;
  const barWidth = Math.max(10, Math.min(40, slotWidth * 0.64));

  return list.map((record, idx) => {
    const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
    let currentY = padTop + plotHeight;
    let total = 0;
    const segments: BarSegment[] = [];

    for (const cat of activeCategories.value) {
      const value = getVal(record, cat.key);
      if (value <= 0) continue;
      total += value;
      const segHeight = (value / maxBarTotal.value) * plotHeight;
      currentY -= segHeight;
      segments.push({
        key: cat.key,
        label: cat.label,
        colorVar: cat.colorVar,
        value,
        y: currentY,
        height: Math.max(1, segHeight),
      });
    }

    return { record, x, width: barWidth, topY: currentY, total, segments };
  });
});

const hoveredColumn = computed(() => {
  if (hoveredIndex.value === null) return null;
  return columns.value[hoveredIndex.value] ?? null;
});

const barSignature = computed(() =>
  columns.value.map((col) => `${col.record.id}:${col.total}:${col.segments.length}`).join('|'),
);
useStackedBarReveal(svgRef, barSignature);

function updateTooltipPosition(idx: number): void {
  const containerEl = containerRef.value;
  const svgEl = svgRef.value;
  const col = columns.value[idx];
  if (!containerEl || !svgEl || !col) return;

  const containerRect = containerEl.getBoundingClientRect();
  const svgRect = svgEl.getBoundingClientRect();
  if (svgRect.width <= 0 || svgRect.height <= 0) return;

  const scaleX = svgRect.width / svgWidth;
  const scaleY = svgRect.height / svgHeight;

  // 計算目標長條在圖表外層容器內的實際邊界位置
  const barLeft = svgRect.left - containerRect.left + col.x * scaleX;
  const barRight = svgRect.left - containerRect.left + (col.x + col.width) * scaleX;
  const barTop = svgRect.top - containerRect.top + col.topY * scaleY;

  const tipWidth = tooltipRef.value?.offsetWidth ?? 224;
  const tipHeight = tooltipRef.value?.offsetHeight ?? 140;
  const gap = 12;
  const edgePadding = 8;

  // 優先顯示在長條右側；若右側空間不足則自動翻轉至左側，窄螢幕時夾限在可視範圍內
  let x: number;
  if (barRight + gap + tipWidth <= containerRect.width - edgePadding) {
    x = barRight + gap;
  } else if (barLeft - gap - tipWidth >= edgePadding) {
    x = barLeft - gap - tipWidth;
  } else {
    const maxX = Math.max(edgePadding, containerRect.width - tipWidth - edgePadding);
    x = Math.min(Math.max(edgePadding, barLeft), maxX);
  }

  // 垂直對齊長條頂端附近並夾限於容器高度內，避免溢出圖表上下緣
  const maxY = Math.max(edgePadding, containerRect.height - tipHeight - edgePadding);
  const y = Math.min(Math.max(edgePadding, barTop - 12), maxY);

  tooltipPosition.value = { x: Math.round(x), y: Math.round(y) };
}

async function handleBarFocus(idx: number): Promise<void> {
  hoveredIndex.value = idx;
  updateTooltipPosition(idx);
  await nextTick();
  if (hoveredIndex.value === idx) {
    updateTooltipPosition(idx);
  }
}

function handleBarLeave(): void {
  hoveredIndex.value = null;
}

function handleScroll(): void {
  if (hoveredIndex.value !== null) {
    updateTooltipPosition(hoveredIndex.value);
  }
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-ink font-serif text-lg font-bold">{{ props.title }}</h3>
        <p class="text-ink-secondary text-xs">
          顯示 {{ displayedRecords.length }} 個月份（{{ props.actionHint }}）
        </p>
      </div>
      <div class="text-ink-secondary flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        <span
          v-for="cat in activeCategories"
          :key="cat.key"
          class="inline-flex items-center gap-1.5"
        >
          <span
            class="h-2.5 w-2.5 rounded-xs"
            :style="{ backgroundColor: cat.colorVar }"
            aria-hidden="true"
          />
          {{ cat.label }}
        </span>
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
          <!-- Y 軸格線與刻度 -->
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

          <!-- 基線 -->
          <line
            :x1="padLeft"
            :x2="svgWidth - padRight"
            :y1="padTop + plotHeight"
            :y2="padTop + plotHeight"
            stroke="var(--color-border-strong)"
          />

          <!-- 堆疊長條 -->
          <g
            v-for="(col, idx) in columns"
            :key="col.record.id"
            :class="props.interactive ? 'cursor-pointer' : 'cursor-default'"
            tabindex="0"
            :role="props.interactive ? 'button' : 'graphics-symbol'"
            :aria-label="`${col.record.id} 合計 ${formatCurrency(col.total)}`"
            @mouseenter="handleBarFocus(idx)"
            @mouseleave="handleBarLeave"
            @focus="handleBarFocus(idx)"
            @blur="handleBarLeave"
            @click="props.interactive && emit('selectRecord', col.record)"
            @keydown.enter="props.interactive && emit('selectRecord', col.record)"
          >
            <!-- 觸控／懸浮背板 -->
            <rect
              :x="col.x - 4"
              :y="padTop"
              :width="col.width + 8"
              :height="plotHeight"
              rx="4"
              :fill="hoveredIndex === idx ? 'var(--color-brand-soft)' : 'transparent'"
              fill-opacity="0.55"
            />
            <rect
              v-for="(seg, segIdx) in col.segments"
              :key="seg.key"
              data-bar-seg
              :data-col-idx="idx"
              :data-seg-idx="segIdx"
              :x="col.x"
              :y="seg.y"
              :width="col.width"
              :height="seg.height"
              :fill="seg.colorVar"
              rx="1.5"
            />
            <text
              :x="col.x + col.width / 2"
              :y="padTop + plotHeight + 18"
              text-anchor="middle"
              :fill="hoveredIndex === idx ? 'var(--color-ink)' : 'var(--color-ink-secondary)'"
              :font-weight="hoveredIndex === idx ? '700' : '400'"
              font-size="10.5"
              class="font-mono"
            >
              {{ col.record.id.slice(2) }}
            </text>
          </g>
        </svg>
      </div>

      <!-- 長條旁浮動明細視窗 -->
      <div
        v-if="hoveredColumn"
        ref="tooltipRef"
        data-testid="stacked-bar-tooltip"
        role="tooltip"
        class="border-border-strong/70 bg-surface-elevated pointer-events-none absolute top-0 left-0 z-20 w-56 rounded-[var(--radius-card)] border px-3.5 py-2.5 text-xs shadow-[var(--shadow-elevated)]"
        :style="{
          transform: `translate3d(${tooltipPosition.x}px, ${tooltipPosition.y}px, 0)`,
        }"
      >
        <div class="border-border/70 flex items-center justify-between gap-2 border-b pb-1.5">
          <span class="text-ink font-mono font-bold">{{ hoveredColumn.record.id }}</span>
          <span class="text-brand font-bold tabular-nums">
            合計 {{ formatCurrency(hoveredColumn.total) }}
          </span>
        </div>

        <ul v-if="hoveredColumn.segments.length > 0" class="mt-2 space-y-1">
          <li
            v-for="seg in hoveredColumn.segments"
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
        <p v-else class="text-ink-muted mt-2">當月無符合條件之開銷項目</p>

        <p
          v-if="hoveredColumn.record.extraNote"
          class="bg-accent-soft/70 text-accent mt-2 rounded-[var(--radius-control)] px-2 py-1 leading-relaxed"
        >
          備註：{{ hoveredColumn.record.extraNote }}
        </p>
      </div>
    </div>
  </div>
</template>
