import { readonly, ref } from 'vue';
import { verifyEditModePassword } from '@/utils/editAuth';

/** 全站單例：預設為檢視模式（隱藏所有編輯功能） */
const isEditModeRef = ref(false);
const isUnlockModalOpenRef = ref(false);
const isVerifyingRef = ref(false);
const authErrorRef = ref('');

/**
 * 全站檢視／編輯模式切換與 AES-256-GCM 密碼解鎖狀態管理 Composable
 */
export function useEditMode() {
  /** 開啟密碼驗證彈窗以申請進入編輯模式 */
  function openUnlockModal(): void {
    authErrorRef.value = '';
    isUnlockModalOpenRef.value = true;
  }

  /** 關閉密碼驗證彈窗 */
  function closeUnlockModal(): void {
    if (isVerifyingRef.value) {
      return;
    }
    authErrorRef.value = '';
    isUnlockModalOpenRef.value = false;
  }

  /** 切換檢視／編輯模式：目前為編輯模式則直接鎖定回檢視模式；檢視模式則開啟密碼輸入視窗 */
  function toggleEditMode(): void {
    if (isEditModeRef.value) {
      disableEditMode();
      return;
    }
    openUnlockModal();
  }

  /** 鎖定並切回預設檢視模式 */
  function disableEditMode(): void {
    isEditModeRef.value = false;
    authErrorRef.value = '';
    isUnlockModalOpenRef.value = false;
  }

  /** 以 AES-256-GCM 驗證密碼並解鎖編輯模式 */
  async function unlockWithPassword(password: string): Promise<boolean> {
    if (password.trim().length === 0) {
      authErrorRef.value = '請輸入編輯模式密碼';
      return false;
    }

    isVerifyingRef.value = true;
    authErrorRef.value = '';
    try {
      const ok = await verifyEditModePassword(password);
      if (ok) {
        isEditModeRef.value = true;
        isUnlockModalOpenRef.value = false;
        authErrorRef.value = '';
        return true;
      }
      authErrorRef.value = '密碼錯誤，無法開啟編輯模式';
      return false;
    } catch (error) {
      authErrorRef.value = error instanceof Error ? error.message : '驗證過程發生錯誤，請稍後再試';
      return false;
    } finally {
      isVerifyingRef.value = false;
    }
  }

  return {
    isEditMode: readonly(isEditModeRef),
    isUnlockModalOpen: readonly(isUnlockModalOpenRef),
    isVerifying: readonly(isVerifyingRef),
    authError: readonly(authErrorRef),
    openUnlockModal,
    closeUnlockModal,
    toggleEditMode,
    disableEditMode,
    unlockWithPassword,
  };
}
