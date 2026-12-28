<script setup lang="ts">
import { computed, ref } from 'vue';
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

    return { record, x, width: barWidth, total, segments };
  });
});

const hoveredColumn = computed(() => {
  if (hoveredIndex.value === null) return null;
  return columns.value[hoveredIndex.value] ?? null;
});
</script>

<template>
  <div class="space-y-4">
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

    <div
      class="border-border bg-surface-muted/50 min-h-[2.75rem] rounded-[var(--radius-control)] border px-3.5 py-2 text-xs"
    >
      <template v-if="hoveredColumn">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span class="text-ink font-mono font-semibold">{{ hoveredColumn.record.id }}</span>
          <span class="text-brand font-semibold tabular-nums">
            合計 {{ formatCurrency(hoveredColumn.total) }}
          </span>
          <span
            v-for="seg in hoveredColumn.segments"
            :key="seg.key"
            class="text-ink-secondary inline-flex items-center gap-1 tabular-nums"
          >
            <span
              class="h-2 w-2 rounded-full"
              :style="{ backgroundColor: seg.colorVar }"
              aria-hidden="true"
            />
            {{ seg.label }} {{ formatCurrency(seg.value) }}
          </span>
          <span v-if="hoveredColumn.record.extraNote" class="text-accent">
            備註：{{ hoveredColumn.record.extraNote }}
          </span>
        </div>
      </template>
      <template v-else>
        <p class="text-ink-muted">
          將游標移至任一月份長條上方查看各項明細{{
            props.interactive ? '，或點擊開啟該月操作' : ''
          }}。
        </p>
      </template>
    </div>

    <div class="w-full overflow-x-auto">
      <svg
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
          @mouseenter="hoveredIndex = idx"
          @mouseleave="hoveredIndex = null"
          @focus="hoveredIndex = idx"
          @blur="hoveredIndex = null"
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
  </div>
</template>
