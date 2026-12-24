import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EMOJI_ALPHABET, deriveUnlockCode, digitCode } from '../src/unlock-code.js';

const KEY = Uint8Array.from({ length: 32 }, (_, index) => index);
const CHALLENGE = Uint8Array.from({ length: 16 }, (_, index) => index);

describe('deriveUnlockCode', () => {
  it('matches the emoji test vector', async () => {
    const { format, code } = await deriveUnlockCode(KEY, CHALLENGE, 'emoji');
    assert.equal(format, 'emoji');
    assert.deepEqual(code, [24, 25, 31, 7, 9].map((index) => EMOJI_ALPHABET[index]));
  });

  it('matches the digit test vector', async () => {
    const { format, code } = await deriveUnlockCode(KEY, CHALLENGE, 'digits');
    assert.equal(format, 'digits');
    assert.equal(code, '98175604');
  });
});

describe('digitCode', () => {
  it('keeps leading zeros', () => {
    assert.equal(digitCode(Uint8Array.of(0, 0, 0, 0, 0, 0, 0, 42)), '00000042');
  });
});

describe('EMOJI_ALPHABET', () => {
  it('has 32 distinct symbols', () => {
    assert.equal(new Set(EMOJI_ALPHABET.map(({ symbol }) => symbol)).size, 32);
  });
});
