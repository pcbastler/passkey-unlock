import { decodeBase64url, encodeBase64url } from './base64url.js';
import { failure, success } from './result.js';

const HKDF_INFO = 'passkey-unlock/v1/key-encryption';
const IV_BYTES = 12;

export class KeyDecryptionError extends Error {
  constructor({ project, id }, options) {
    super(`The stored key of ${project}/${id} does not belong to this passkey.`, options);
  }
}

/** Encrypts device keys with AES-256-GCM under a key derived from the passkey secret. */
export const keyCipher = {
  async encrypt(key, secret, device) {
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const encryptionKey = await deriveEncryptionKey(secret);
    const encryptedKey = await crypto.subtle.encrypt(cipherParameters(iv, device), encryptionKey, key);
    return { iv: encodeBase64url(iv), encryptedKey: encodeBase64url(new Uint8Array(encryptedKey)) };
  },

  async decrypt({ iv, encryptedKey }, secret, device) {
    const encryptionKey = await deriveEncryptionKey(secret);
    try {
      const key = await crypto.subtle.decrypt(
        cipherParameters(decodeBase64url(iv), device), encryptionKey, decodeBase64url(encryptedKey),
      );
      return success(new Uint8Array(key));
    } catch (cause) {
      return failure(new KeyDecryptionError(device, { cause }));
    }
  },
};

const cipherParameters = (iv, { project, id }) => ({
  name: 'AES-GCM',
  iv,
  additionalData: new TextEncoder().encode(`${project}/${id}`),
});

async function deriveEncryptionKey(secret) {
  const material = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: new TextEncoder().encode(HKDF_INFO) },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
