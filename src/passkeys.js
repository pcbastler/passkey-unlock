import { decodeBase64url, encodeBase64url } from './base64url.js';
import { failure, success } from './result.js';

const PRF_INPUT = new TextEncoder().encode('passkey-unlock/v1/prf');
const ES256 = -7;
const RS256 = -257;

export class PasskeysUnavailableError extends Error {
  constructor() {
    super('This browser does not support passkeys. Open the page in Chrome or Safari.');
  }
}

export class PasskeyDeclinedError extends Error {
  constructor(options) {
    super('The passkey request was cancelled, timed out, or no matching passkey was found.', options);
  }
}

export class PrfUnsupportedError extends Error {
  constructor() {
    super('This passkey provider does not support the PRF extension, which is needed to encrypt the key.');
  }
}

export const passkeys = {
  /** Creates a passkey shown as `label` and returns its credential id and PRF secret. */
  async create(label) {
    const created = await requestCredential((container) => container.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: { name: 'Passkey Unlock' },
        // A random user id keeps a second enrollment from replacing the existing passkey.
        user: { id: randomBytes(16), name: label, displayName: label },
        pubKeyCredParams: [ES256, RS256].map((alg) => ({ type: 'public-key', alg })),
        authenticatorSelection: {
          residentKey: 'required',
          userVerification: 'required',
        },
        extensions: { prf: { eval: { first: PRF_INPUT } } },
      },
    }));
    if (!created.ok) return created;

    const credentialId = encodeBase64url(new Uint8Array(created.value.rawId));
    // Providers may evaluate PRF only during an assertion.
    const secret = prfSecret(created.value) ?? await passkeys.readSecret(credentialId);
    return secret.ok ? success({ credentialId, secret: secret.value }) : secret;
  },

  async readSecret(credentialId) {
    const asserted = await requestCredential((container) => container.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: 'public-key', id: decodeBase64url(credentialId) }],
        userVerification: 'required',
        extensions: { prf: { eval: { first: PRF_INPUT } } },
      },
    }));
    if (!asserted.ok) return asserted;
    return prfSecret(asserted.value) ?? failure(new PrfUnsupportedError());
  },
};

const randomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));

function prfSecret(credential) {
  const output = credential.getClientExtensionResults().prf?.results?.first;
  return output === undefined ? undefined : success(new Uint8Array(output));
}

async function requestCredential(request) {
  if (globalThis.PublicKeyCredential === undefined) return failure(new PasskeysUnavailableError());
  try {
    return success(await request(navigator.credentials));
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'NotAllowedError') {
      return failure(new PasskeyDeclinedError({ cause }));
    }
    throw cause;
  }
}
