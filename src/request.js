import { decodeBase64url } from './base64url.js';
import { failure, success } from './result.js';
import { DEFAULT_CODE_FORMAT, isCodeFormat } from './unlock-code.js';

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/;
const KEY_BYTES = 32;
const MIN_CHALLENGE_BYTES = 16;
const MAX_NAME_LENGTH = 40;

export class InvalidRequestError extends Error {
  constructor(field) {
    super(`The QR code has a missing or invalid "${field}" value.`);
    this.field = field;
  }
}

/**
 * Parses the URL fragment of a scanned QR code. A `key` makes it an enrollment,
 * otherwise it is an unlock and needs a `challenge`.
 */
export function parseDeviceRequest(fragment) {
  const parameters = new URLSearchParams(fragment);
  const project = parameters.get('project') ?? '';
  const id = parameters.get('device') ?? '';
  if (!SLUG.test(project)) return failure(new InvalidRequestError('project'));
  if (!SLUG.test(id)) return failure(new InvalidRequestError('device'));

  const device = { project, id };
  return parameters.has('key')
    ? parseEnrollment(device, parameters)
    : parseUnlock(device, parameters);
}

function parseEnrollment(device, parameters) {
  const name = (parameters.get('name') ?? '').trim();
  if (name === '' || name.length > MAX_NAME_LENGTH) return failure(new InvalidRequestError('name'));

  const key = decodeBase64url(parameters.get('key') ?? '');
  if (key?.length !== KEY_BYTES) return failure(new InvalidRequestError('key'));
  return success({ action: 'enroll', device, name, key });
}

function parseUnlock(device, parameters) {
  const challenge = decodeBase64url(parameters.get('challenge') ?? '');
  if (challenge === undefined || challenge.length < MIN_CHALLENGE_BYTES) {
    return failure(new InvalidRequestError('challenge'));
  }

  const format = parameters.get('format') ?? DEFAULT_CODE_FORMAT;
  if (!isCodeFormat(format)) return failure(new InvalidRequestError('format'));
  return success({ action: 'unlock', device, challenge, format });
}
