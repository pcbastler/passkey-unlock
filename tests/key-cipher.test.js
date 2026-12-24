import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KeyDecryptionError, keyCipher } from '../src/key-cipher.js';

const DEVICE = { project: 'workstation', id: 'pc-1' };
const KEY = new Uint8Array(32).fill(7);
const SECRET = new Uint8Array(32).fill(1);

describe('keyCipher', () => {
  it('decrypts what it encrypted', async () => {
    const encrypted = await keyCipher.encrypt(KEY, SECRET, DEVICE);
    const key = await keyCipher.decrypt(encrypted, SECRET, DEVICE);
    assert.deepEqual(key.value, KEY);
  });

  it('rejects a different passkey', async () => {
    const encrypted = await keyCipher.encrypt(KEY, SECRET, DEVICE);
    const key = await keyCipher.decrypt(encrypted, new Uint8Array(32).fill(2), DEVICE);
    assert.ok(key.error instanceof KeyDecryptionError);
  });

  it('rejects a key moved to another device', async () => {
    const encrypted = await keyCipher.encrypt(KEY, SECRET, DEVICE);
    const key = await keyCipher.decrypt(encrypted, SECRET, { project: 'workstation', id: 'pc-2' });
    assert.ok(key.error instanceof KeyDecryptionError);
  });
});
