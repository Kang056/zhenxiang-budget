<script setup lang="ts">
import type { SheetSyncState } from '@/types/budget';

interface Props {
  sourceSheetUrl: string;
  snapshotDate: string;
  updatedAt: string;
  syncState: SheetSyncState;
}

const props = defineProps<Props>();
</script>

<template>
  <footer class="border-border bg-surface-muted/40 mt-12 border-t">
    <div
      class="text-ink-secondary mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div class="space-y-1">
        <p class="text-ink font-medium">
          振翔居家收支總覽 — 嚴格五層前端架構・自動同步 Google Sheets 試算表
        </p>
        <p class="text-ink-muted">
          <template v-if="props.syncState.source === 'sheet' && props.syncState.lastSyncedAt">
            已自動同步 Google Sheets 試算表（{{
              props.syncState.lastSyncedAt.slice(0, 16).replace('T', ' ')
            }}
            UTC）
          </template>
          <template v-else>
            離線基準快照 {{ props.snapshotDate }}｜最近更新：{{ props.updatedAt.slice(0, 10) }}
          </template>
          <span v-if="props.syncState.status === 'error'" class="text-accent ml-2">
            （{{ props.syncState.errorMessage ?? '線上同步暫時無法連線，已使用本機資料' }}）
          </span>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <a
          :href="props.sourceSheetUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="decoration-border-strong hover:text-brand underline underline-offset-4 transition-colors"
        >
          開啟 Google Sheets 原始檔案 ↗
        </a>
        <span class="text-ink-muted">每次載入自動以試算表為主更新</span>
      </div>
    </div>
  </footer>
</template>
