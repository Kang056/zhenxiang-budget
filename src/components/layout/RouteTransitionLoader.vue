<script setup lang="ts">
import { resolveAssetUrl } from '@/utils/formatters';

interface Props {
  visible: boolean;
}

const props = defineProps<Props>();
const logoUrl = resolveAssetUrl('favicon.svg');

interface FlyingMoneyItem {
  readonly id: number;
  readonly kind: 'coin' | 'bill' | 'sparkle';
  readonly leftPercent: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly driftPx: number;
  readonly sizeClass: string;
}

/** 接近滿版的多層次往上方飛走金幣、紙鈔與星芒粒子群 */
const flyingItems: readonly FlyingMoneyItem[] = [
  {
    id: 1,
    kind: 'coin',
    leftPercent: 5,
    delaySec: 0.0,
    durationSec: 1.75,
    driftPx: 24,
    sizeClass: 'h-12 w-12 sm:h-14 sm:w-14',
  },
  {
    id: 2,
    kind: 'bill',
    leftPercent: 12,
    delaySec: 0.35,
    durationSec: 1.95,
    driftPx: -20,
    sizeClass: 'h-11 w-16 sm:h-12 sm:w-18',
  },
  {
    id: 3,
    kind: 'coin',
    leftPercent: 20,
    delaySec: 0.12,
    durationSec: 1.65,
    driftPx: 28,
    sizeClass: 'h-10 w-10 sm:h-12 sm:w-12',
  },
  {
    id: 4,
    kind: 'sparkle',
    leftPercent: 27,
    delaySec: 0.55,
    durationSec: 1.55,
    driftPx: -16,
    sizeClass: 'h-8 w-8 sm:h-10 sm:w-10',
  },
  {
    id: 5,
    kind: 'bill',
    leftPercent: 34,
    delaySec: 0.22,
    durationSec: 1.85,
    driftPx: 22,
    sizeClass: 'h-12 w-16 sm:h-14 sm:w-20',
  },
  {
    id: 6,
    kind: 'coin',
    leftPercent: 42,
    delaySec: 0.68,
    durationSec: 1.7,
    driftPx: -26,
    sizeClass: 'h-14 w-14 sm:h-16 sm:w-16',
  },
  {
    id: 7,
    kind: 'bill',
    leftPercent: 51,
    delaySec: 0.08,
    durationSec: 1.9,
    driftPx: 18,
    sizeClass: 'h-11 w-16 sm:h-13 sm:w-19',
  },
  {
    id: 8,
    kind: 'coin',
    leftPercent: 59,
    delaySec: 0.45,
    durationSec: 1.65,
    driftPx: -24,
    sizeClass: 'h-11 w-11 sm:h-13 sm:w-13',
  },
  {
    id: 9,
    kind: 'sparkle',
    leftPercent: 66,
    delaySec: 0.28,
    durationSec: 1.5,
    driftPx: 20,
    sizeClass: 'h-9 w-9 sm:h-11 sm:w-11',
  },
  {
    id: 10,
    kind: 'bill',
    leftPercent: 73,
    delaySec: 0.15,
    durationSec: 1.8,
    driftPx: -18,
    sizeClass: 'h-12 w-16 sm:h-14 sm:w-20',
  },
  {
    id: 11,
    kind: 'coin',
    leftPercent: 81,
    delaySec: 0.5,
    durationSec: 1.75,
    driftPx: 26,
    sizeClass: 'h-14 w-14 sm:h-16 sm:w-16',
  },
  {
    id: 12,
    kind: 'bill',
    leftPercent: 88,
    delaySec: 0.3,
    durationSec: 1.92,
    driftPx: -22,
    sizeClass: 'h-11 w-16 sm:h-12 sm:w-18',
  },
  {
    id: 13,
    kind: 'coin',
    leftPercent: 93,
    delaySec: 0.72,
    durationSec: 1.68,
    driftPx: -18,
    sizeClass: 'h-10 w-10 sm:h-12 sm:w-12',
  },
  {
    id: 14,
    kind: 'coin',
    leftPercent: 16,
    delaySec: 0.88,
    durationSec: 1.72,
    driftPx: 30,
    sizeClass: 'h-13 w-13 sm:h-15 sm:w-15',
  },
  {
    id: 15,
    kind: 'bill',
    leftPercent: 46,
    delaySec: 0.92,
    durationSec: 1.82,
    driftPx: -28,
    sizeClass: 'h-12 w-18 sm:h-14 sm:w-20',
  },
  {
    id: 16,
    kind: 'coin',
    leftPercent: 77,
    delaySec: 0.82,
    durationSec: 1.62,
    driftPx: 22,
    sizeClass: 'h-12 w-12 sm:h-14 sm:w-14',
  },
];
</script>

<template>
  <Transition name="loader-fade">
    <div
      v-if="props.visible"
      data-testid="route-loader"
      class="bg-canvas/96 fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label="頁面載入中"
    >
      <!-- 接近滿版：金幣、紙鈔與星芒往上方飛走特效層 -->
      <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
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
          <!-- 放大金幣 SVG -->
          <svg v-if="item.kind === 'coin'" viewBox="0 0 48 48" :class="item.sizeClass" fill="none">
            <circle cx="24" cy="24" r="22" fill="var(--color-accent)" fill-opacity="0.92" />
            <circle
              cx="24"
              cy="24"
              r="17"
              stroke="var(--color-accent-soft)"
              stroke-width="2.2"
              stroke-dasharray="4 2.5"
            />
            <text
              x="24"
              y="31"
              text-anchor="middle"
              fill="var(--color-ink-inverse)"
              font-size="20"
              font-weight="700"
              class="font-mono"
            >
              $
            </text>
          </svg>

          <!-- 放大紙鈔 SVG -->
          <svg
            v-else-if="item.kind === 'bill'"
            viewBox="0 0 60 36"
            :class="item.sizeClass"
            fill="none"
          >
            <rect
              x="2"
              y="2"
              width="56"
              height="32"
              rx="6"
              fill="var(--color-brand)"
              fill-opacity="0.9"
              stroke="var(--color-brand-soft)"
              stroke-width="2"
            />
            <rect
              x="7"
              y="7"
              width="46"
              height="22"
              rx="3"
              stroke="var(--color-brand-soft)"
              stroke-opacity="0.55"
              stroke-width="1.2"
            />
            <circle cx="30" cy="18" r="8" fill="var(--color-brand-soft)" fill-opacity="0.28" />
            <text
              x="30"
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

          <!-- 閃耀星芒 SVG -->
          <svg v-else viewBox="0 0 32 32" :class="item.sizeClass" fill="var(--color-accent)">
            <path d="M16 2 19.5 12.5 30 16 19.5 19.5 16 30 12.5 19.5 2 16 12.5 12.5 16 2Z" />
          </svg>
        </div>
      </div>

      <!-- 放大版雙層旋轉主舞台：Logo 旋轉 + 水、電、瓦斯、房屋與金幣雙軌公轉 -->
      <div class="relative flex h-72 w-72 items-center justify-center sm:h-88 sm:w-88">
        <!-- 外層脈動光暈 -->
        <div
          class="bg-brand-soft/65 animate-loader-halo absolute inset-6 rounded-full"
          aria-hidden="true"
        />

        <!-- 外圈順時針公轉軌道（水滴、閃電、瓦斯、房屋四大居家符號） -->
        <div
          class="border-border-strong/80 animate-loader-orbit absolute inset-2 rounded-full border-2 border-dashed"
          aria-hidden="true"
        >
          <!-- 水費符號（清泉藍水滴） -->
          <span
            class="border-cat-water/45 bg-surface-elevated animate-loader-icon-spin absolute -top-6 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-2 shadow-[var(--shadow-elevated)] sm:h-16 sm:w-16"
          >
            <svg viewBox="0 0 24 24" class="h-8 w-8 sm:h-9 sm:w-9" fill="var(--color-cat-water)">
              <path
                d="M12 2.5C12 2.5 6 9.4 6 14a6 6 0 1 0 12 0c0-4.6-6-11.5-6-11.5Zm-2.2 12.2a2.5 2.5 0 0 0 2.2 2.3"
              />
            </svg>
          </span>

          <!-- 電費符號（暖電金閃電） -->
          <span
            class="border-cat-electricity/50 bg-surface-elevated animate-loader-icon-spin absolute -bottom-6 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-2 shadow-[var(--shadow-elevated)] sm:h-16 sm:w-16"
          >
            <svg
              viewBox="0 0 24 24"
              class="h-8 w-8 sm:h-9 sm:w-9"
              fill="var(--color-cat-electricity)"
            >
              <path d="M13.2 2 4.5 13.4h6.3L9.8 22l9.7-12h-6.4L13.2 2Z" />
            </svg>
          </span>

          <!-- 瓦斯符號（焰橘紅火苗） -->
          <span
            class="border-cat-gas/45 bg-surface-elevated animate-loader-icon-spin absolute top-1/2 -left-6 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border-2 shadow-[var(--shadow-card)] sm:h-14 sm:w-14"
          >
            <svg viewBox="0 0 24 24" class="h-7 w-7" fill="var(--color-cat-gas)">
              <path
                d="M12.5 2.5c.8 3.1-1.2 5.2-2.6 6.8-1.4 1.6-2.4 3.1-2.4 5.1a5.5 5.5 0 0 0 11 0c0-3.5-2.3-5.9-3.6-8.1-.6 1.2-1.5 1.9-2.2 2.2.7-2 .9-4.1-.2-6Z"
              />
            </svg>
          </span>

          <!-- 居家／管理費符號（社區綠房屋） -->
          <span
            class="border-cat-management/45 bg-surface-elevated animate-loader-icon-spin absolute top-1/2 -right-6 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border-2 shadow-[var(--shadow-card)] sm:h-14 sm:w-14"
          >
            <svg viewBox="0 0 24 24" class="h-7 w-7" fill="var(--color-cat-management)">
              <path d="M12 3 3 10.5h2.5V20h5v-5.5h3V20h5v-9.5H21L12 3Z" />
            </svg>
          </span>
        </div>

        <!-- 內圈逆時針公轉軌道（金幣衛星） -->
        <div
          class="border-accent/40 animate-loader-orbit-reverse absolute inset-14 rounded-full border sm:inset-16"
          aria-hidden="true"
        >
          <span
            class="bg-accent text-ink-inverse absolute -top-3.5 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full font-mono text-xs font-bold shadow-[var(--shadow-card)]"
          >
            $
          </span>
          <span
            class="bg-brand text-ink-inverse absolute -bottom-3.5 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full font-mono text-xs font-bold shadow-[var(--shadow-card)]"
          >
            $
          </span>
        </div>

        <!-- 中央放大品牌 Logo 旋轉 -->
        <div
          class="border-brand/30 bg-surface-elevated relative z-10 flex h-28 w-28 items-center justify-center rounded-3xl border-2 shadow-[var(--shadow-elevated)] sm:h-32 sm:w-32"
        >
          <img
            :src="logoUrl"
            alt=""
            class="animate-loader-logo-spin h-20 w-20 rounded-2xl sm:h-24 sm:w-24"
          />
        </div>
      </div>

      <p
        class="text-ink relative z-10 mt-8 font-serif text-2xl font-bold tracking-wide sm:text-3xl"
      >
        振翔居家收支總覽
      </p>
      <p class="text-ink-secondary relative z-10 mt-1.5 text-sm">
        正在整理帳本、水電開銷與互動圖表...
      </p>

      <!-- 2 秒平滑進度條 -->
      <div
        class="bg-surface-muted relative z-10 mt-5 h-2 w-64 overflow-hidden rounded-full sm:w-80"
        aria-hidden="true"
      >
        <div class="bg-brand animate-loader-progress h-full w-full rounded-full" />
      </div>
    </div>
  </Transition>
</template>
