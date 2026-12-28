<script setup lang="ts">
import { resolveAssetUrl } from '@/utils/formatters';

interface Props {
  visible: boolean;
}

const props = defineProps<Props>();
const logoUrl = resolveAssetUrl('favicon.svg');
</script>

<template>
  <Transition name="loader-fade">
    <div
      v-if="props.visible"
      data-testid="route-loader"
      class="bg-canvas/95 fixed inset-0 z-50 flex flex-col items-center justify-center backdrop-blur-xs"
      role="status"
      aria-live="polite"
      aria-label="頁面載入中"
    >
      <img
        :src="logoUrl"
        alt=""
        class="animate-loader-pulse h-14 w-14 rounded-xl shadow-[var(--shadow-card)]"
      />
      <p class="text-ink mt-3 font-serif text-base font-bold tracking-wide">振翔居家收支總覽</p>
      <p class="text-ink-muted mt-1 text-xs">正在整理帳本與圖表...</p>
    </div>
  </Transition>
</template>
