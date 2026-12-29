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

interface OrbitUtilityItem {
  readonly key: 'water' | 'electricity' | 'gas' | 'telecom' | 'management' | 'mortgage';
  readonly topPercent: number;
  readonly leftPercent: number;
}

/** 六大居家繳費元素均勻分布於外圈旋轉軌道（每 60° 一個，無底色與邊框） */
const orbitUtilities: readonly OrbitUtilityItem[] = [
  { key: 'water', topPercent: 0, leftPercent: 50 },
  { key: 'electricity', topPercent: 25, leftPercent: 93.3 },
  { key: 'gas', topPercent: 75, leftPercent: 93.3 },
  { key: 'telecom', topPercent: 100, leftPercent: 50 },
  { key: 'management', topPercent: 75, leftPercent: 6.7 },
  { key: 'mortgage', topPercent: 25, leftPercent: 6.7 },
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

      <!-- 放大版雙層旋轉主舞台：裸透旋轉 Logo + 六大繳費元素（水、電、瓦斯、網路、管理、房貸） -->
      <div class="relative flex h-76 w-76 items-center justify-center sm:h-92 sm:w-92">
        <!-- 外層脈動光暈 -->
        <div
          class="bg-brand-soft/55 animate-loader-halo absolute inset-8 rounded-full"
          aria-hidden="true"
        />

        <!-- 外圈順時針公轉軌道（水、電、瓦斯、網路、管理、房貸，無底部背景與邊框） -->
        <div
          class="border-border-strong/75 animate-loader-orbit absolute inset-3 rounded-full border-2 border-dashed"
          aria-hidden="true"
        >
          <span
            v-for="util in orbitUtilities"
            :key="util.key"
            class="absolute -translate-x-1/2 -translate-y-1/2"
            :style="{ top: `${util.topPercent}%`, left: `${util.leftPercent}%` }"
          >
            <span class="animate-loader-icon-spin flex items-center justify-center drop-shadow-sm">
              <!-- 水（清泉藍水滴） -->
              <svg
                v-if="util.key === 'water'"
                viewBox="0 0 24 24"
                class="h-11 w-11 sm:h-13 sm:w-13"
                fill="var(--color-cat-water)"
              >
                <path
                  d="M12 2.5C12 2.5 6 9.4 6 14a6 6 0 1 0 12 0c0-4.6-6-11.5-6-11.5Zm-2.2 12.2a2.5 2.5 0 0 0 2.2 2.3"
                />
              </svg>

              <!-- 電（暖電金閃電） -->
              <svg
                v-else-if="util.key === 'electricity'"
                viewBox="0 0 24 24"
                class="h-11 w-11 sm:h-13 sm:w-13"
                fill="var(--color-cat-electricity)"
              >
                <path d="M13.2 2 4.5 13.4h6.3L9.8 22l9.7-12h-6.4L13.2 2Z" />
              </svg>

              <!-- 瓦斯（焰橘紅火苗） -->
              <svg
                v-else-if="util.key === 'gas'"
                viewBox="0 0 24 24"
                class="h-11 w-11 sm:h-13 sm:w-13"
                fill="var(--color-cat-gas)"
              >
                <path
                  d="M12.5 2.5c.8 3.1-1.2 5.2-2.6 6.8-1.4 1.6-2.4 3.1-2.4 5.1a5.5 5.5 0 0 0 11 0c0-3.5-2.3-5.9-3.6-8.1-.6 1.2-1.5 1.9-2.2 2.2.7-2 .9-4.1-.2-6Z"
                />
              </svg>

              <!-- 網路（光纖靛 Wi-Fi 波紋） -->
              <svg
                v-else-if="util.key === 'telecom'"
                viewBox="0 0 24 24"
                class="h-11 w-11 sm:h-13 sm:w-13"
                fill="none"
                stroke="var(--color-cat-telecom)"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M3 9.5a13 13 0 0 1 18 0" />
                <path d="M6.5 13a8.5 8.5 0 0 1 11 0" />
                <path d="M10 16.5a4 4 0 0 1 4 0" />
                <circle cx="12" cy="19.5" r="1.4" fill="var(--color-cat-telecom)" stroke="none" />
              </svg>

              <!-- 管理（社區綠大樓） -->
              <svg
                v-else-if="util.key === 'management'"
                viewBox="0 0 24 24"
                class="h-11 w-11 sm:h-13 sm:w-13"
                fill="var(--color-cat-management)"
              >
                <path
                  d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v4h3a2 2 0 0 1 2 2v10h-2v-9h-3v9h-4v-4H9v4H4Zm4-14v2h2V7H8Zm4 0v2h2V7h-2Zm-4 4v2h2v-2H8Zm4 0v2h2v-2h-2Z"
                />
              </svg>

              <!-- 房貸（沉穩岩藍房屋與金錢） -->
              <svg
                v-else
                viewBox="0 0 24 24"
                class="h-11 w-11 sm:h-13 sm:w-13"
                fill="var(--color-cat-mortgage)"
              >
                <path
                  d="M12 2.8 2.5 10.5h2.7V21h13.6V10.5h2.7L12 2.8Zm.9 14.4v1.1h-1.8v-1.1a3.2 3.2 0 0 1-2-.9l1-1.3c.5.4 1 .7 1.7.7.7 0 1.1-.3 1.1-.8 0-.4-.3-.7-1.3-1-1.4-.4-2.2-1-2.2-2.2 0-1.1.7-1.9 1.7-2.1V8.5h1.8v1.1c.7.1 1.3.4 1.7.8l-.9 1.2c-.4-.3-.9-.6-1.4-.6-.6 0-1 .3-1 .7 0 .4.4.6 1.4.9 1.4.4 2.1 1.1 2.1 2.3 0 1.1-.7 2-1.9 2.3Z"
                />
              </svg>
            </span>
          </span>
        </div>

        <!-- 內圈逆時針公轉軌道（金幣衛星） -->
        <div
          class="border-accent/40 animate-loader-orbit-reverse absolute inset-16 rounded-full border sm:inset-18"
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

        <!-- 中央放大品牌 Logo 旋轉（無底色與邊框） -->
        <img
          :src="logoUrl"
          alt=""
          class="animate-loader-logo-spin relative z-10 h-24 w-24 rounded-2xl drop-shadow-md sm:h-28 sm:w-28"
        />
      </div>

      <p
        class="text-ink relative z-10 mt-8 font-serif text-2xl font-bold tracking-wide sm:text-3xl"
      >
        振翔居家收支總覽
      </p>
      <p class="text-ink-secondary relative z-10 mt-1.5 text-sm">
        正在整理帳本、水電瓦斯網路管理與房貸圖表...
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
