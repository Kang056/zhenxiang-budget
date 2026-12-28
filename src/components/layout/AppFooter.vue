<script setup lang="ts">
interface Props {
  sourceSheetUrl: string;
  snapshotDate: string;
  updatedAt: string;
}

const props = defineProps<Props>();
</script>

<template>
  <footer class="border-border bg-surface-muted/40 mt-12 border-t">
    <div
      class="text-ink-secondary mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div class="space-y-1">
        <p class="text-ink font-medium">振翔居家收支總覽 — 嚴格五層前端架構・純本地離線優先儲存</p>
        <p class="text-ink-muted">
          基準資料萃取自收支.xlsx（快照 {{ props.snapshotDate }}）｜最近更新：{{
            props.updatedAt.slice(0, 10)
          }}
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
        <span class="text-ink-muted">所有編輯自動儲存於本機瀏覽器</span>
      </div>
    </div>
  </footer>
</template>
