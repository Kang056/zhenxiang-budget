<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { RouterView, useRouter } from 'vue-router';
import AppFooter from '@/components/layout/AppFooter.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import RouteTransitionLoader from '@/components/layout/RouteTransitionLoader.vue';
import ExpenseEditorModal from '@/components/ledger/ExpenseEditorModal.vue';
import { useBudgetStore } from '@/composables/useBudgetStore';
import type { MonthlyExpenseRecord } from '@/types/budget';

const router = useRouter();
const store = useBudgetStore();

const isRouteLoading = ref(true);
const quickAddOpen = ref(false);
let loaderTimer: number | null = null;

function triggerLoader(durationMs: number): void {
  isRouteLoading.value = true;
  if (loaderTimer !== null) {
    window.clearTimeout(loaderTimer);
  }
  loaderTimer = window.setTimeout(() => {
    isRouteLoading.value = false;
    loaderTimer = null;
  }, durationMs);
}

const removeBeforeEach = router.beforeEach((to, from) => {
  if (to.path !== from.path) {
    triggerLoader(380);
  }
});

onMounted(() => {
  triggerLoader(420);
});

onBeforeUnmount(() => {
  removeBeforeEach();
  if (loaderTimer !== null) {
    window.clearTimeout(loaderTimer);
  }
});

const existingIds = computed(() => store.monthlyRecords.value.map((rec) => rec.id));

function handleQuickSave(record: MonthlyExpenseRecord, applyRateToFuture: boolean): void {
  store.upsertMonthlyRecord(record, applyRateToFuture);
  quickAddOpen.value = false;
}

function handleQuickDelete(id: string): void {
  store.deleteMonthlyRecord(id);
  quickAddOpen.value = false;
}
</script>

<template>
  <div class="bg-canvas text-ink flex min-h-screen flex-col">
    <RouteTransitionLoader :visible="isRouteLoading" />

    <AppHeader
      :is-customized="store.isCustomized.value"
      :source-sheet-url="store.sourceSheetUrl"
      @open-quick-add="quickAddOpen = true"
    />

    <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <RouterView />
    </main>

    <AppFooter
      :source-sheet-url="store.sourceSheetUrl"
      :snapshot-date="store.snapshotDate"
      :updated-at="store.updatedAt.value"
    />

    <!-- 全站快速記帳彈窗 -->
    <ExpenseEditorModal
      :open="quickAddOpen"
      :record="null"
      :mortgage-config="store.mortgageConfig.value"
      :default-rate="store.latestKnownMortgageRate.value"
      :existing-ids="existingIds"
      @close="quickAddOpen = false"
      @save="handleQuickSave"
      @delete="handleQuickDelete"
    />

    <!-- 操作回饋輕提示（Toast） -->
    <Transition name="loader-fade">
      <div
        v-if="store.toastMessage.value"
        role="status"
        aria-live="polite"
        class="border-brand/30 bg-brand text-ink-inverse fixed right-5 bottom-5 z-50 rounded-[var(--radius-control)] border px-4 py-2.5 text-sm font-medium shadow-[var(--shadow-elevated)]"
      >
        {{ store.toastMessage.value }}
      </div>
    </Transition>
  </div>
</template>
