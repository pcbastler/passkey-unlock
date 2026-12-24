import { decodeBase64url } from './base64url.js';
import { failure, success } from './result.js';

const HTTP_NOT_FOUND = 404;
const PAGES_SUFFIX = '.github.io';
const BRANCH = 'main';
const BINARY_FIELDS = ['credentialId', 'iv', 'encryptedKey'];

export class InvalidDeviceRecordError extends Error {
  constructor(field) {
    super(`The stored device file has a missing or invalid "${field}" value.`);
    this.field = field;
  }
}

export const deviceRecordPath = ({ project, id }) => `devices/${project}/${id}.json`;

/** Validates the parsed JSON of a device file. Binary fields stay base64url. */
export function parseDeviceRecord(json) {
  if (typeof json?.name !== 'string') return failure(new InvalidDeviceRecordError('name'));

  const invalidField = BINARY_FIELDS.find(
    (field) => typeof json[field] !== 'string' || decodeBase64url(json[field]) === undefined,
  );
  if (invalidField !== undefined) return failure(new InvalidDeviceRecordError(invalidField));

  const { name, credentialId, iv, encryptedKey } = json;
  return success({ name, credentialId, iv, encryptedKey });
}

export class DeviceNotFoundError extends Error {
  constructor({ project, id }) {
    super(`${project}/${id} is not set up. After saving the file, GitHub needs a moment to publish it.`);
  }
}

export class DeviceRecordRequestError extends Error {
  constructor({ project, id }, status) {
    super(`Loading ${project}/${id} failed with HTTP status ${status}.`);
    this.status = status;
  }
}

export async function loadDeviceRecord(device) {
  const response = await fetch(deviceRecordPath(device), { cache: 'no-cache' });
  if (response.status === HTTP_NOT_FOUND) return failure(new DeviceNotFoundError(device));
  if (!response.ok) return failure(new DeviceRecordRequestError(device, response.status));
  return parseDeviceRecord(await response.json());
}

/**
 * Builds the GitHub "new file" URL with prefilled content for the repository
 * behind a GitHub Pages address. Returns `undefined` for any other host.
 */
export function githubNewFileUrl({ hostname, pathname }, path, content) {
  if (!hostname.endsWith(PAGES_SUFFIX)) return undefined;

  const owner = hostname.slice(0, -PAGES_SUFFIX.length);
  const directory = pathname.split('/').slice(1, -1)[0];
  const repository = directory ?? hostname;
  const query = new URLSearchParams({ filename: path, value: content });
  return `https://github.com/${owner}/${repository}/new/${BRANCH}?${query}`;
}
