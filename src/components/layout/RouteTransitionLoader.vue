<script setup lang="ts">
import { resolveAssetUrl } from '@/utils/formatters';

interface Props {
  visible: boolean;
}

const props = defineProps<Props>();
const logoUrl = resolveAssetUrl('favicon.svg');

interface FlyingMoneyItem {
  readonly id: number;
  readonly kind: 'coin' | 'bill';
  readonly leftPercent: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly driftPx: number;
  readonly sizeClass: string;
}

/** 往上方飛走的金幣與紙鈔粒子設定（多層次錯落節奏） */
const flyingItems: readonly FlyingMoneyItem[] = [
  {
    id: 1,
    kind: 'coin',
    leftPercent: 18,
    delaySec: 0.0,
    durationSec: 1.75,
    driftPx: -18,
    sizeClass: 'h-7 w-7',
  },
  {
    id: 2,
    kind: 'bill',
    leftPercent: 30,
    delaySec: 0.25,
    durationSec: 1.9,
    driftPx: 14,
    sizeClass: 'h-8 w-10',
  },
  {
    id: 3,
    kind: 'coin',
    leftPercent: 42,
    delaySec: 0.55,
    durationSec: 1.65,
    driftPx: -12,
    sizeClass: 'h-6 w-6',
  },
  {
    id: 4,
    kind: 'bill',
    leftPercent: 56,
    delaySec: 0.12,
    durationSec: 1.85,
    driftPx: 20,
    sizeClass: 'h-8 w-10',
  },
  {
    id: 5,
    kind: 'coin',
    leftPercent: 68,
    delaySec: 0.4,
    durationSec: 1.7,
    driftPx: -16,
    sizeClass: 'h-8 w-8',
  },
  {
    id: 6,
    kind: 'bill',
    leftPercent: 80,
    delaySec: 0.65,
    durationSec: 1.95,
    driftPx: 12,
    sizeClass: 'h-7 w-9',
  },
  {
    id: 7,
    kind: 'coin',
    leftPercent: 26,
    delaySec: 0.85,
    durationSec: 1.6,
    driftPx: 16,
    sizeClass: 'h-6 w-6',
  },
  {
    id: 8,
    kind: 'coin',
    leftPercent: 74,
    delaySec: 0.95,
    durationSec: 1.75,
    driftPx: -14,
    sizeClass: 'h-7 w-7',
  },
];
</script>

<template>
  <Transition name="loader-fade">
    <div
      v-if="props.visible"
      data-testid="route-loader"
      class="bg-canvas/95 fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden backdrop-blur-xs"
      role="status"
      aria-live="polite"
      aria-label="頁面載入中"
    >
      <!-- 金幣與紙鈔往上方飛走特效層 -->
      <div
        class="pointer-events-none absolute inset-0 mx-auto max-w-2xl overflow-hidden"
        aria-hidden="true"
      >
        <div
          v-for="item in flyingItems"
          :key="item.id"
          class="animate-money-fly-up absolute top-1/2"
          :style="{
            left: `${item.leftPercent}%`,
            animationDelay: `${item.delaySec}s`,
            animationDuration: `${item.durationSec}s`,
            '--fly-drift': `${item.driftPx}px`,
          }"
        >
          <!-- 金幣 SVG -->
          <svg v-if="item.kind === 'coin'" viewBox="0 0 36 36" :class="item.sizeClass" fill="none">
            <circle cx="18" cy="18" r="16" fill="var(--color-accent)" fill-opacity="0.92" />
            <circle
              cx="18"
              cy="18"
              r="12.5"
              stroke="var(--color-accent-soft)"
              stroke-width="1.8"
              stroke-dasharray="3 2"
            />
            <text
              x="18"
              y="23"
              text-anchor="middle"
              fill="var(--color-ink-inverse)"
              font-size="14"
              font-weight="700"
              class="font-mono"
            >
              $
            </text>
          </svg>

          <!-- 鈔票 SVG -->
          <svg v-else viewBox="0 0 44 28" :class="item.sizeClass" fill="none">
            <rect
              x="1.5"
              y="1.5"
              width="41"
              height="25"
              rx="4"
              fill="var(--color-brand)"
              fill-opacity="0.9"
              stroke="var(--color-brand-soft)"
              stroke-width="1.5"
            />
            <circle cx="22" cy="14" r="6" fill="var(--color-brand-soft)" fill-opacity="0.3" />
            <text
              x="22"
              y="18"
              text-anchor="middle"
              fill="var(--color-ink-inverse)"
              font-size="11"
              font-weight="700"
              class="font-mono"
            >
              $
            </text>
          </svg>
        </div>
      </div>

      <!-- 中央旋轉舞台：Logo 自轉 + 水、電符號旋轉公轉 -->
      <div class="relative flex h-36 w-36 items-center justify-center">
        <!-- 外圈虛線旋轉軌道（含水滴與閃電符號） -->
        <div
          class="border-border-strong/70 animate-loader-orbit absolute inset-0 rounded-full border-2 border-dashed"
          aria-hidden="true"
        >
          <!-- 水費符號（清泉藍水滴，旋轉） -->
          <span
            class="border-cat-water/35 bg-surface-elevated animate-loader-icon-spin absolute -top-4 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border shadow-[var(--shadow-card)]"
          >
            <svg viewBox="0 0 24 24" class="h-5 w-5" fill="var(--color-cat-water)">
              <path
                d="M12 2.5C12 2.5 6 9.4 6 14a6 6 0 1 0 12 0c0-4.6-6-11.5-6-11.5Zm-2.2 12.2a2.5 2.5 0 0 0 2.2 2.3"
              />
            </svg>
          </span>

          <!-- 電費符號（暖電金閃電，旋轉） -->
          <span
            class="border-cat-electricity/40 bg-surface-elevated animate-loader-icon-spin absolute -bottom-4 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border shadow-[var(--shadow-card)]"
          >
            <svg viewBox="0 0 24 24" class="h-5 w-5" fill="var(--color-cat-electricity)">
              <path d="M13.2 2 4.5 13.4h6.3L9.8 22l9.7-12h-6.4L13.2 2Z" />
            </svg>
          </span>
        </div>

        <!-- 中央品牌 Logo 旋轉 -->
        <div
          class="border-brand/25 bg-surface-elevated relative z-10 flex h-18 w-18 items-center justify-center rounded-2xl border shadow-[var(--shadow-elevated)]"
        >
          <img :src="logoUrl" alt="" class="animate-loader-logo-spin h-12 w-12 rounded-xl" />
        </div>
      </div>

      <p class="text-ink relative z-10 mt-6 font-serif text-lg font-bold tracking-wide">
        振翔居家收支總覽
      </p>
      <p class="text-ink-secondary relative z-10 mt-1 text-xs">
        正在整理帳本、水電開銷與互動圖表...
      </p>

      <!-- 2 秒平滑進度條 -->
      <div
        class="bg-surface-muted relative z-10 mt-4 h-1.5 w-44 overflow-hidden rounded-full"
        aria-hidden="true"
      >
        <div class="bg-brand animate-loader-progress h-full w-full rounded-full" />
      </div>
    </div>
  </Transition>
</template>
