import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { InvalidRequestError, parseDeviceRequest } from '../src/request.js';

const KEY = 'A'.repeat(43);
const CHALLENGE = 'A'.repeat(22);

describe('parseDeviceRequest', () => {
  it('reads an enrollment', () => {
    const request = parseDeviceRequest(`project=workstation&device=pc-1&name=Office+PC&key=${KEY}`);
    assert.deepEqual(request.value, {
      action: 'enroll',
      device: { project: 'workstation', id: 'pc-1' },
      name: 'Office PC',
      key: new Uint8Array(32),
    });
  });

  it('reads an unlock', () => {
    const request = parseDeviceRequest(`project=workstation&device=pc-1&challenge=${CHALLENGE}`);
    assert.deepEqual(request.value, {
      action: 'unlock',
      device: { project: 'workstation', id: 'pc-1' },
      challenge: new Uint8Array(16),
      format: 'emoji',
    });
  });

  it('reads the requested code format', () => {
    const request = parseDeviceRequest(
      `project=workstation&device=pc-1&challenge=${CHALLENGE}&format=digits`,
    );
    assert.equal(request.value.format, 'digits');
  });

  const invalidFragments = [
    ['project', `device=pc-1&challenge=${CHALLENGE}`],
    ['device', `project=workstation&device=../pc&challenge=${CHALLENGE}`],
    ['name', `project=workstation&device=pc-1&key=${KEY}`],
    ['key', 'project=workstation&device=pc-1&name=PC&key=AAAA'],
    ['challenge', 'project=workstation&device=pc-1'],
    ['challenge', 'project=workstation&device=pc-1&challenge=AAAA'],
    ['format', `project=workstation&device=pc-1&challenge=${CHALLENGE}&format=other`],
  ];
  for (const [field, fragment] of invalidFragments) {
    it(`rejects an invalid ${field} in "${fragment}"`, () => {
      const { error } = parseDeviceRequest(fragment);
      assert.ok(error instanceof InvalidRequestError);
      assert.equal(error.field, field);
    });
  }
});
