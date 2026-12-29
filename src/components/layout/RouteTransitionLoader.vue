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
  /** 採負延遲均勻錯開於完整週期內，確保第 0 秒即滿布各高度且源源不絕無空白 */
  readonly delaySec: number;
  readonly durationSec: number;
  readonly driftPx: number;
  readonly sizeClass: string;
}

/**
 * 僅分布於畫面左側（4%–24%）與右側（72%–92%），完全避開中央旋轉舞台，
 * 搭配負延遲與較慢飛升週期（3.4s–4.4s）呈現源源不絕的長翅膀飛錢特效
 */
const flyingItems: readonly FlyingMoneyItem[] = [
  // 左側群組（10 組均勻錯開）
  {
    id: 1,
    kind: 'coin',
    leftPercent: 4,
    delaySec: -0.2,
    durationSec: 3.6,
    driftPx: 14,
    sizeClass: 'h-12 w-22 sm:h-14 sm:w-26',
  },
  {
    id: 2,
    kind: 'bill',
    leftPercent: 14,
    delaySec: -0.6,
    durationSec: 4.1,
    driftPx: -12,
    sizeClass: 'h-12 w-26 sm:h-14 sm:w-30',
  },
  {
    id: 3,
    kind: 'coin',
    leftPercent: 22,
    delaySec: -1.0,
    durationSec: 3.8,
    driftPx: 10,
    sizeClass: 'h-11 w-20 sm:h-13 sm:w-24',
  },
  {
    id: 4,
    kind: 'bill',
    leftPercent: 7,
    delaySec: -1.45,
    durationSec: 4.2,
    driftPx: 16,
    sizeClass: 'h-12 w-26 sm:h-14 sm:w-30',
  },
  {
    id: 5,
    kind: 'coin',
    leftPercent: 18,
    delaySec: -1.85,
    durationSec: 3.5,
    driftPx: -14,
    sizeClass: 'h-13 w-24 sm:h-15 sm:w-28',
  },
  {
    id: 6,
    kind: 'bill',
    leftPercent: 10,
    delaySec: -2.25,
    durationSec: 3.9,
    driftPx: 12,
    sizeClass: 'h-11 w-24 sm:h-13 sm:w-28',
  },
  {
    id: 7,
    kind: 'coin',
    leftPercent: 23,
    delaySec: -2.65,
    durationSec: 4.0,
    driftPx: -10,
    sizeClass: 'h-12 w-22 sm:h-14 sm:w-26',
  },
  {
    id: 8,
    kind: 'bill',
    leftPercent: 5,
    delaySec: -3.05,
    durationSec: 3.7,
    driftPx: 14,
    sizeClass: 'h-12 w-26 sm:h-14 sm:w-30',
  },
  {
    id: 9,
    kind: 'coin',
    leftPercent: 15,
    delaySec: -3.4,
    durationSec: 4.3,
    driftPx: -12,
    sizeClass: 'h-12 w-22 sm:h-14 sm:w-26',
  },
  {
    id: 10,
    kind: 'bill',
    leftPercent: 20,
    delaySec: -3.75,
    durationSec: 3.8,
    driftPx: 10,
    sizeClass: 'h-11 w-24 sm:h-13 sm:w-28',
  },

  // 右側群組（10 組均勻錯開）
  {
    id: 11,
    kind: 'bill',
    leftPercent: 74,
    delaySec: -0.35,
    durationSec: 3.9,
    driftPx: -12,
    sizeClass: 'h-12 w-26 sm:h-14 sm:w-30',
  },
  {
    id: 12,
    kind: 'coin',
    leftPercent: 84,
    delaySec: -0.75,
    durationSec: 3.6,
    driftPx: 14,
    sizeClass: 'h-12 w-22 sm:h-14 sm:w-26',
  },
  {
    id: 13,
    kind: 'bill',
    leftPercent: 90,
    delaySec: -1.15,
    durationSec: 4.2,
    driftPx: -16,
    sizeClass: 'h-11 w-24 sm:h-13 sm:w-28',
  },
  {
    id: 14,
    kind: 'coin',
    leftPercent: 77,
    delaySec: -1.55,
    durationSec: 3.8,
    driftPx: 10,
    sizeClass: 'h-13 w-24 sm:h-15 sm:w-28',
  },
  {
    id: 15,
    kind: 'bill',
    leftPercent: 86,
    delaySec: -1.95,
    durationSec: 4.0,
    driftPx: -14,
    sizeClass: 'h-12 w-26 sm:h-14 sm:w-30',
  },
  {
    id: 16,
    kind: 'coin',
    leftPercent: 72,
    delaySec: -2.35,
    durationSec: 3.5,
    driftPx: 12,
    sizeClass: 'h-11 w-20 sm:h-13 sm:w-24',
  },
  {
    id: 17,
    kind: 'bill',
    leftPercent: 81,
    delaySec: -2.75,
    durationSec: 4.3,
    driftPx: -10,
    sizeClass: 'h-12 w-26 sm:h-14 sm:w-30',
  },
  {
    id: 18,
    kind: 'coin',
    leftPercent: 91,
    delaySec: -3.15,
    durationSec: 3.7,
    driftPx: -14,
    sizeClass: 'h-12 w-22 sm:h-14 sm:w-26',
  },
  {
    id: 19,
    kind: 'bill',
    leftPercent: 75,
    delaySec: -3.55,
    durationSec: 4.1,
    driftPx: 12,
    sizeClass: 'h-11 w-24 sm:h-13 sm:w-28',
  },
  {
    id: 20,
    kind: 'coin',
    leftPercent: 87,
    delaySec: -3.9,
    durationSec: 3.8,
    driftPx: -12,
    sizeClass: 'h-12 w-22 sm:h-14 sm:w-26',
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
      <!-- 左右兩側源源不絕：長翅膀的金幣與紙鈔拍翅往上方飛走 -->
      <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          v-for="item in flyingItems"
          :key="item.id"
          class="animate-money-fly-up absolute top-1/2 -translate-x-1/2"
          :style="{
            left: `${item.leftPercent}%`,
            animationDelay: `${item.delaySec}s`,
            animationDuration: `${item.durationSec}s`,
            '--fly-drift': `${item.driftPx}px`,
          }"
        >
          <!-- 長翅膀金幣 SVG -->
          <svg v-if="item.kind === 'coin'" viewBox="0 0 96 52" :class="item.sizeClass" fill="none">
            <!-- 左翼 -->
            <g class="animate-wing-left">
              <path
                d="M32 27C23 23 13 13 4 14c3 6 8 10 13 12-6 1-11 2-14 5 5 3 11 4 16 3-4 2-7 5-8 8 8 1 16-3 21-9Z"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent)"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
            </g>
            <!-- 右翼 -->
            <g class="animate-wing-right">
              <path
                d="M64 27c9-4 19-14 28-13-3 6-8 10-13 12 6 1 11 2 14 5-5 3-11 4-16 3 4 2 7 5 8 8-8 1-16-3-21-9Z"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent)"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
            </g>
            <!-- 金幣本體 -->
            <circle cx="48" cy="27" r="18" fill="var(--color-accent)" fill-opacity="0.95" />
            <circle
              cx="48"
              cy="27"
              r="13.5"
              stroke="var(--color-accent-soft)"
              stroke-width="1.8"
              stroke-dasharray="3.5 2"
            />
            <text
              x="48"
              y="33"
              text-anchor="middle"
              fill="var(--color-ink-inverse)"
              font-size="16"
              font-weight="700"
              class="font-mono"
            >
              $
            </text>
          </svg>

          <!-- 長翅膀紙鈔 SVG -->
          <svg v-else viewBox="0 0 112 50" :class="item.sizeClass" fill="none">
            <!-- 左翼 -->
            <g class="animate-wing-left">
              <path
                d="M31 25C22 21 12 11 3 12c3 6 8 10 13 12-6 1-11 2-13 5 5 3 11 4 16 3-4 2-7 5-8 8 8 1 15-3 20-9Z"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-brand)"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
            </g>
            <!-- 右翼 -->
            <g class="animate-wing-right">
              <path
                d="M81 25c9-4 19-14 28-13-3 6-8 10-13 12 6 1 11 2 13 5-5 3-11 4-16 3 4 2 7 5 8 8-8 1-15-3-20-9Z"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-brand)"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
            </g>
            <!-- 紙鈔本體 -->
            <rect
              x="30"
              y="10"
              width="52"
              height="30"
              rx="5.5"
              fill="var(--color-brand)"
              fill-opacity="0.93"
              stroke="var(--color-brand-soft)"
              stroke-width="1.8"
            />
            <rect
              x="35"
              y="15"
              width="42"
              height="20"
              rx="2.5"
              stroke="var(--color-brand-soft)"
              stroke-opacity="0.55"
              stroke-width="1.2"
            />
            <circle cx="56" cy="25" r="7" fill="var(--color-brand-soft)" fill-opacity="0.28" />
            <text
              x="56"
              y="29.5"
              text-anchor="middle"
              fill="var(--color-ink-inverse)"
              font-size="13"
              font-weight="700"
              class="font-mono"
            >
              $
            </text>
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
        振翔富琚支出總覽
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
