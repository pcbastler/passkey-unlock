import { deviceRecordPath, githubNewFileUrl, loadDeviceRecord } from './devices.js';
import { keyCipher } from './key-cipher.js';
import { element, onClick, showDevice, showError, showUnlockCode, showView } from './page.js';
import { passkeys } from './passkeys.js';
import { parseDeviceRequest } from './request.js';
import { deriveUnlockCode } from './unlock-code.js';

async function start() {
  const fragment = location.hash.slice(1);
  if (fragment === '') return showView('view-idle');

  const request = parseDeviceRequest(fragment);
  if (!request.ok) return showError(request.error);
  return request.value.action === 'enroll'
    ? startEnrollment(request.value)
    : startUnlock(request.value);
}

function startEnrollment({ device, name, key }) {
  // The fragment carries the plain device key and must not stay in the browser history.
  history.replaceState(null, '', location.pathname);
  showDevice(device, name);
  showView('view-enroll');

  onClick('enroll-button', async () => {
    const passkey = await passkeys.create(`${name} (${device.project})`);
    if (!passkey.ok) return showError(passkey.error);

    const { credentialId, secret } = passkey.value;
    const { iv, encryptedKey } = await keyCipher.encrypt(key, secret, device);
    showRecord(device, { name, credentialId, iv, encryptedKey });
  });
}

function showRecord(device, record) {
  const path = deviceRecordPath(device);
  const content = `${JSON.stringify(record, null, 2)}\n`;
  const url = githubNewFileUrl(location, path, content);

  element('record-path').textContent = path;
  element('record-content').textContent = content;
  element('record-link').hidden = url === undefined;
  if (url !== undefined) element('record-link').href = url;
  onClick('record-copy', () => navigator.clipboard.writeText(content));
  showView('view-enrolled');
}

async function startUnlock({ device, challenge, format }) {
  const record = await loadDeviceRecord(device);
  if (!record.ok) return showError(record.error);
  showDevice(device, record.value.name);
  showView('view-unlock');

  onClick('unlock-button', async () => {
    const secret = await passkeys.readSecret(record.value.credentialId);
    if (!secret.ok) return showError(secret.error);

    const key = await keyCipher.decrypt(record.value, secret.value, device);
    if (!key.ok) return showError(key.error);
    showUnlockCode(await deriveUnlockCode(key.value, challenge, format));
  });
}

addEventListener('hashchange', () => location.reload());
start().catch(showError);
