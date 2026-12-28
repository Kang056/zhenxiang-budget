import { describe, expect, it } from 'vitest';
import {
  decryptWithAesGcm,
  EDIT_MODE_VAULT,
  encryptWithAesGcm,
  verifyEditModePassword,
} from '@/utils/editAuth';

describe('編輯模式 AES-256-GCM 密碼加密與驗證引擎', () => {
  it('內建驗證載荷應採用 AES-256-GCM 與高迭代 PBKDF2-SHA256', () => {
    expect(EDIT_MODE_VAULT.algorithm).toBe('AES-256-GCM');
    expect(EDIT_MODE_VAULT.kdf).toBe('PBKDF2-SHA256');
    expect(EDIT_MODE_VAULT.iterations).toBeGreaterThanOrEqual(100_000);
    expect(EDIT_MODE_VAULT.ciphertext.length).toBeGreaterThan(20);
  });

  it('輸入正確密碼應可通過 AES-256-GCM 解密驗證', async () => {
    await expect(verifyEditModePassword('202506')).resolves.toBe(true);
    await expect(verifyEditModePassword(' 202506 ')).resolves.toBe(true);
  });

  it('輸入錯誤或空白密碼應驗證失敗', async () => {
    await expect(verifyEditModePassword('')).resolves.toBe(false);
    await expect(verifyEditModePassword('   ')).resolves.toBe(false);
    await expect(verifyEditModePassword('202505')).resolves.toBe(false);
    await expect(verifyEditModePassword('000000')).resolves.toBe(false);
  });

  it('encryptWithAesGcm 與 decryptWithAesGcm 應支援往復加解密並偵測密文竄改', async () => {
    const secret = '振翔居家收支測試載荷::v1';
    const encryptedA = await encryptWithAesGcm(secret, 'test-pass-123', 10_000);
    const encryptedB = await encryptWithAesGcm(secret, 'test-pass-123', 10_000);

    // 每次加密皆應產生獨立的隨機 Salt 與 IV
    expect(encryptedA.salt).not.toBe(encryptedB.salt);
    expect(encryptedA.iv).not.toBe(encryptedB.iv);

    // 正確密碼可還原明文
    await expect(decryptWithAesGcm(encryptedA, 'test-pass-123')).resolves.toBe(secret);

    // 錯誤密碼應無法通過 GCM 認證標籤驗證
    await expect(decryptWithAesGcm(encryptedA, 'wrong-pass')).resolves.toBeNull();

    // 竄改密文任一字元應觸發 GCM 驗證失敗回傳 null
    const tampered = {
      ...encryptedA,
      ciphertext: (encryptedA.ciphertext[0] === 'A' ? 'B' : 'A') + encryptedA.ciphertext.slice(1),
    };
    await expect(decryptWithAesGcm(tampered, 'test-pass-123')).resolves.toBeNull();
  });
});
