import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { projectHue } from '../src/page.js';

describe('projectHue', () => {
  it('separates projects whose names differ in one character', () => {
    const difference = Math.abs(projectHue('project-a') - projectHue('project-b'));
    assert.ok(Math.min(difference, 360 - difference) > 60);
  });
});
