<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import type { SheetSyncState } from '@/types/budget';
import { resolveAssetUrl } from '@/utils/formatters';

interface Props {
  isCustomized: boolean;
  isEditMode: boolean;
  sourceSheetUrl: string;
  syncState: SheetSyncState;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  openQuickAdd: [];
  toggleEditMode: [];
  syncSheet: [];
}>();

const route = useRoute();
const headerRef = ref<HTMLElement | null>(null);
let resizeObserver: ResizeObserver | null = null;

function syncHeaderHeightVar(): void {
  if (typeof document === 'undefined' || !headerRef.value) return;
  const height = Math.round(headerRef.value.getBoundingClientRect().height);
  if (height > 0) {
    document.documentElement.style.setProperty('--app-header-height', `${height}px`);
  }
}

onMounted(() => {
  syncHeaderHeightVar();
  if (typeof ResizeObserver !== 'undefined' && headerRef.value) {
    resizeObserver = new ResizeObserver(syncHeaderHeightVar);
    resizeObserver.observe(headerRef.value);
  }
});

onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
});

const navItems = [
  { to: '/', label: '總覽儀表板' },
  { to: '/ledger', label: '月度帳本與篩選' },
  { to: '/analytics', label: '歷年統計與圖表' },
] as const;

const logoUrl = resolveAssetUrl('favicon.svg');

const statusBadge = computed<{
  readonly label: string;
  readonly tone: 'brand' | 'accent' | 'neutral' | 'danger' | 'success';
}>(() => {
  if (props.syncState.status === 'syncing') {
    return { label: '同步試算表中…', tone: 'neutral' };
  }
  if (props.syncState.status === 'error') {
    return { label: '試算表未同步（離線基準）', tone: 'accent' };
  }
  if (props.isCustomized) {
    return { label: '已自訂編輯', tone: 'accent' };
  }
  if (props.syncState.source === 'sheet') {
    return { label: '試算表即時同步', tone: 'success' };
  }
  return { label: '試算表基準', tone: 'brand' };
});
</script>

<template>
  <header
    ref="headerRef"
    class="border-border bg-surface/95 sticky top-0 z-40 border-b backdrop-blur-xs lg:h-[68px]"
  >
    <div
      class="mx-auto flex h-full max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:gap-3 sm:px-6 lg:py-0"
    >
      <RouterLink
        to="/"
        class="focus-visible:outline-brand flex items-center gap-2.5 focus-visible:outline-2 sm:gap-3"
      >
        <img
          :src="logoUrl"
          alt="振翔富琚支出總覽 Logo"
          class="h-8 w-8 shrink-0 rounded-lg sm:h-9 sm:w-9"
        />
        <div>
          <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span
              class="text-ink font-serif text-base font-bold tracking-tight whitespace-nowrap sm:text-lg"
            >
              振翔富琚支出總覽
            </span>
            <BaseBadge :tone="statusBadge.tone" data-testid="data-source-badge">
              {{ statusBadge.label }}
            </BaseBadge>
          </div>
          <p class="text-ink-muted hidden text-xs sm:block">
            30 年房貸與居家年度開銷帳本（2025/06 – 2055/05）
          </p>
        </div>
      </RouterLink>

      <nav
        aria-label="主要導覽"
        class="order-3 flex w-full items-center gap-1 overflow-x-auto pb-0.5 lg:order-2 lg:w-auto lg:pb-0"
      >
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="rounded-[var(--radius-control)] px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors"
          :class="
            route.path === item.to
              ? 'bg-brand text-ink-inverse'
              : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
          "
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="order-2 flex items-center gap-2 lg:order-3">
        <button
          type="button"
          data-testid="sync-sheet-button"
          :disabled="props.syncState.status === 'syncing'"
          :title="props.syncState.errorMessage ?? '立即從 Google Sheets 原始試算表同步最新資料'"
          class="border-border text-ink-secondary hover:bg-surface-muted hover:text-ink focus-visible:outline-brand inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-control)] border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-60"
          @click="emit('syncSheet')"
        >
          <span>{{ props.syncState.status === 'syncing' ? '同步中…' : '同步試算表' }}</span>
        </button>

        <a
          :href="props.sourceSheetUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="border-border text-ink-secondary hover:bg-surface-muted hover:text-ink hidden rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-medium transition-colors xl:inline-flex"
        >
          原始試算表 ↗
        </a>

        <button
          type="button"
          role="switch"
          :aria-checked="props.isEditMode"
          aria-label="切換檢視與編輯模式"
          data-testid="edit-mode-switch"
          class="focus-visible:outline-brand inline-flex cursor-pointer items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2"
          :class="
            props.isEditMode
              ? 'border-accent/60 bg-accent-soft text-ink'
              : 'border-border bg-surface-muted/70 text-ink-secondary hover:bg-surface-muted hover:text-ink'
          "
          @click="emit('toggleEditMode')"
        >
          <span
            class="relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors"
            :class="props.isEditMode ? 'bg-accent' : 'bg-border-strong'"
            aria-hidden="true"
          >
            <span
              class="bg-surface inline-block h-3 w-3 rounded-full shadow-xs transition-transform"
              :class="props.isEditMode ? 'translate-x-3.5' : 'translate-x-0.5'"
            />
          </span>
          <span class="whitespace-nowrap">
            {{ props.isEditMode ? '編輯模式' : '檢視模式' }}
          </span>
        </button>

        <BaseButton v-if="props.isEditMode" size="sm" @click="emit('openQuickAdd')">
          + 記一筆月度開銷
        </BaseButton>
      </div>
    </div>
  </header>
</template>
