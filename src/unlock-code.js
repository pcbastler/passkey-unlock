/** Order is part of the protocol: the device maps the same index to the same symbol. */
export const EMOJI_ALPHABET = Object.freeze([
  { symbol: '🐶', name: 'Dog' },
  { symbol: '🐱', name: 'Cat' },
  { symbol: '🐸', name: 'Frog' },
  { symbol: '🐘', name: 'Elephant' },
  { symbol: '🐔', name: 'Chicken' },
  { symbol: '🐧', name: 'Penguin' },
  { symbol: '🐢', name: 'Turtle' },
  { symbol: '🐙', name: 'Octopus' },
  { symbol: '🦋', name: 'Butterfly' },
  { symbol: '🐝', name: 'Bee' },
  { symbol: '🐟', name: 'Fish' },
  { symbol: '🍎', name: 'Apple' },
  { symbol: '🍌', name: 'Banana' },
  { symbol: '🍇', name: 'Grapes' },
  { symbol: '🍕', name: 'Pizza' },
  { symbol: '🍔', name: 'Burger' },
  { symbol: '🍩', name: 'Donut' },
  { symbol: '🎂', name: 'Cake' },
  { symbol: '🌵', name: 'Cactus' },
  { symbol: '🌻', name: 'Flower' },
  { symbol: '🌈', name: 'Rainbow' },
  { symbol: '🔥', name: 'Fire' },
  { symbol: '⭐', name: 'Star' },
  { symbol: '🌙', name: 'Moon' },
  { symbol: '⚡', name: 'Lightning' },
  { symbol: '⛄', name: 'Snowman' },
  { symbol: '🚗', name: 'Car' },
  { symbol: '🚀', name: 'Rocket' },
  { symbol: '🎈', name: 'Balloon' },
  { symbol: '🔑', name: 'Key' },
  { symbol: '🎸', name: 'Guitar' },
  { symbol: '⚽', name: 'Ball' },
]);

const EMOJI_CODE_LENGTH = 5;
const DIGIT_CODE_LENGTH = 8;

const CODE_BY_FORMAT = new Map([
  ['emoji', emojiCode],
  ['digits', digitCode],
]);

export const DEFAULT_CODE_FORMAT = 'emoji';
export const isCodeFormat = (format) => CODE_BY_FORMAT.has(format);

/** Derives the code for a challenge as `{ format, code }`. */
export async function deriveUnlockCode(key, challenge, format) {
  const hmacKey = await crypto.subtle.importKey(
    'raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', hmacKey, challenge));
  return { format, code: CODE_BY_FORMAT.get(format)(mac) };
}

/** Maps each of the first five MAC bytes, modulo 32, to a symbol. */
function emojiCode(mac) {
  return Array.from(
    mac.subarray(0, EMOJI_CODE_LENGTH), (byte) => EMOJI_ALPHABET[byte % EMOJI_ALPHABET.length],
  );
}

/** Returns the first eight MAC bytes, read as a big-endian integer, modulo 10^8 with leading zeros. */
export function digitCode(mac) {
  const number = new DataView(mac.buffer, mac.byteOffset).getBigUint64(0);
  return String(number % 10n ** BigInt(DIGIT_CODE_LENGTH)).padStart(DIGIT_CODE_LENGTH, '0');
}
