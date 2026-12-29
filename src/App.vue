<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterView, useRouter } from 'vue-router';
import AppFooter from '@/components/layout/AppFooter.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import EditModeUnlockModal from '@/components/layout/EditModeUnlockModal.vue';
import RouteTransitionLoader from '@/components/layout/RouteTransitionLoader.vue';
import ExpenseEditorModal from '@/components/ledger/ExpenseEditorModal.vue';
import { useBudgetStore } from '@/composables/useBudgetStore';
import { useEditMode } from '@/composables/useEditMode';
import type { MonthlyExpenseRecord } from '@/types/budget';

const router = useRouter();
const store = useBudgetStore();
const editMode = useEditMode();

const isRouteLoading = ref(true);
const quickAddOpen = ref(false);
let loaderTimer: number | null = null;

watch(editMode.isEditMode, (enabled) => {
  if (!enabled) {
    quickAddOpen.value = false;
  }
});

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

const LOADER_DURATION_MS = 2000;

const removeBeforeEach = router.beforeEach((to, from) => {
  if (to.path !== from.path) {
    triggerLoader(LOADER_DURATION_MS);
  }
});

onMounted(() => {
  triggerLoader(LOADER_DURATION_MS);
  // 每次載入應用時自動從 Google Sheets 原始試算表同步最新資料
  void store.syncFromGoogleSheets({ silent: true });
});

onBeforeUnmount(() => {
  removeBeforeEach();
  if (loaderTimer !== null) {
    window.clearTimeout(loaderTimer);
  }
});

function handleToggleEditMode(): void {
  if (editMode.isEditMode.value) {
    editMode.disableEditMode();
    store.showToast('已切換回檢視模式（編輯功能已隱藏）');
    return;
  }
  editMode.openUnlockModal();
}

async function handleUnlockSubmit(password: string): Promise<void> {
  const unlocked = await editMode.unlockWithPassword(password);
  if (unlocked) {
    store.showToast('密碼驗證成功，已開啟編輯模式');
  }
}

function handleOpenQuickAdd(): void {
  if (!editMode.isEditMode.value) {
    return;
  }
  quickAddOpen.value = true;
}

function handleQuickSave(record: MonthlyExpenseRecord, applyRateToFuture: boolean): void {
  store.upsertMonthlyRecord(record, applyRateToFuture);
  quickAddOpen.value = false;
}

function handleQuickDelete(id: string): void {
  store.deleteMonthlyRecord(id);
  quickAddOpen.value = false;
}

function handleManualSync(): void {
  void store.syncFromGoogleSheets({ silent: false });
}
</script>

<template>
  <div class="bg-canvas text-ink flex min-h-screen flex-col">
    <RouteTransitionLoader :visible="isRouteLoading" />

    <AppHeader
      :is-customized="store.isCustomized.value"
      :is-edit-mode="editMode.isEditMode.value"
      :source-sheet-url="store.sourceSheetUrl"
      :sync-state="store.syncState.value"
      @open-quick-add="handleOpenQuickAdd"
      @toggle-edit-mode="handleToggleEditMode"
      @sync-sheet="handleManualSync"
    />

    <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <RouterView />
    </main>

    <AppFooter
      :source-sheet-url="store.sourceSheetUrl"
      :snapshot-date="store.snapshotDate"
      :updated-at="store.updatedAt.value"
      :sync-state="store.syncState.value"
    />

    <!-- 編輯模式密碼驗證彈窗 -->
    <EditModeUnlockModal
      :open="editMode.isUnlockModalOpen.value"
      :is-verifying="editMode.isVerifying.value"
      :error-message="editMode.authError.value"
      @close="editMode.closeUnlockModal"
      @submit="handleUnlockSubmit"
    />

    <!-- 全站快速記帳彈窗 -->
    <ExpenseEditorModal
      :open="editMode.isEditMode.value && quickAddOpen"
      :record="null"
      :mortgage-config="store.mortgageConfig.value"
      :default-rate="store.latestKnownMortgageRate.value"
      :existing-records="store.monthlyRecords.value"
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
