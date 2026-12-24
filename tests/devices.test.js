import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { githubNewFileUrl } from '../src/devices.js';

describe('githubNewFileUrl', () => {
  const cases = [
    ['/', 'https://github.com/placeholder/placeholder.github.io/new/main?filename=a.json&value=x'],
    ['/unlock/', 'https://github.com/placeholder/unlock/new/main?filename=a.json&value=x'],
  ];
  for (const [pathname, expected] of cases) {
    it(`resolves the repository for ${pathname}`, () => {
      const location = { hostname: 'placeholder.github.io', pathname };
      assert.equal(githubNewFileUrl(location, 'a.json', 'x'), expected);
    });
  }

  it('returns undefined outside GitHub Pages', () => {
    assert.equal(githubNewFileUrl({ hostname: 'localhost', pathname: '/' }, 'a.json', 'x'), undefined);
  });
});
