import type { AesGcmVaultPayload } from '@/types/budget';

const EDIT_MODE_VERIFICATION_TOKEN = 'zhenxiang-budget::edit-mode::verified-v1';
const DEFAULT_PBKDF2_ITERATIONS = 210_000;
const AES_KEY_LENGTH_BITS = 256;
const SALT_BYTE_LENGTH = 16;
const IV_BYTE_LENGTH = 12;

/**
 * 預先以 AES-256-GCM（PBKDF2-SHA256, 210,000 iterations）加密之編輯模式驗證載荷。
 * 前端程式碼不保存任何明文密碼，僅在輸入正確密碼時可通過 GCM 認證標籤並解密出驗證簽章。
 */
export const EDIT_MODE_VAULT: AesGcmVaultPayload = {
  algorithm: 'AES-256-GCM',
  kdf: 'PBKDF2-SHA256',
  iterations: DEFAULT_PBKDF2_ITERATIONS,
  salt: 'M7ny3z0SAwbaSGj5qud0sg==',
  iv: 'YtHYYUYJqg3l1w2h',
  ciphertext: 'wldEEtzB0fYGLezW4oloD698QcHdf5E5OIxvLP25qWBYzSiEQEySlXTPsca4WY9jK7GYF03NqZQ=',
};

function getSubtleCrypto(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error(
      '目前瀏覽器環境不支援 Web Crypto AES-256-GCM 加密驗證（請使用 HTTPS 或本機連線）。',
    );
  }
  return subtle;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    const code = bytes[i];
    if (code !== undefined) {
      binary += String.fromCharCode(code);
    }
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function encodeUtf8(text: string): Uint8Array<ArrayBuffer> {
  const encoded = new TextEncoder().encode(text);
  const buffer = new ArrayBuffer(encoded.byteLength);
  const bytes = new Uint8Array(buffer);
  bytes.set(encoded);
  return bytes;
}

async function deriveAes256GcmKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usages: readonly KeyUsage[],
): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  const keyMaterial = await subtle.importKey('raw', encodeUtf8(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    {
      name: 'AES-GCM',
      length: AES_KEY_LENGTH_BITS,
    },
    false,
    [...usages],
  );
}

/**
 * 以使用者密碼透過 PBKDF2-SHA256 衍生 256-bit 金鑰，使用 AES-256-GCM 加密明文
 */
export async function encryptWithAesGcm(
  plaintext: string,
  password: string,
  iterations = DEFAULT_PBKDF2_ITERATIONS,
): Promise<AesGcmVaultPayload> {
  const subtle = getSubtleCrypto();
  const salt = new Uint8Array(new ArrayBuffer(SALT_BYTE_LENGTH));
  const iv = new Uint8Array(new ArrayBuffer(IV_BYTE_LENGTH));
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const aesKey = await deriveAes256GcmKey(password, salt, iterations, ['encrypt']);
  const encryptedBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encodeUtf8(plaintext),
  );

  return {
    algorithm: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

/**
 * 使用指定密碼嘗試解密 AES-256-GCM 載荷；若密碼錯誤或密文遭竄改則回傳 null
 */
export async function decryptWithAesGcm(
  payload: AesGcmVaultPayload,
  password: string,
): Promise<string | null> {
  if (password.length === 0) {
    return null;
  }
  const subtle = getSubtleCrypto();
  try {
    const salt = base64ToBytes(payload.salt);
    const iv = base64ToBytes(payload.iv);
    const ciphertext = base64ToBytes(payload.ciphertext);
    const aesKey = await deriveAes256GcmKey(password, salt, payload.iterations, ['decrypt']);
    const decryptedBuffer = await subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ciphertext);
    return new TextDecoder().decode(decryptedBuffer);
  } catch {
    return null;
  }
}

/**
 * 驗證編輯模式密碼是否正確（透過 AES-256-GCM 解密內建驗證載荷）
 */
export async function verifyEditModePassword(password: string): Promise<boolean> {
  const decrypted = await decryptWithAesGcm(EDIT_MODE_VAULT, password.trim());
  return decrypted === EDIT_MODE_VERIFICATION_TOKEN;
}
