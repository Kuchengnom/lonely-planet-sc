import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkDist, extractRefs, resolveInternal } from './check-links.mjs';

test('extractRefs finds href, src and srcset URLs', () => {
  const html =
    `<a href="/lonely-planet-sc/stanton/">x</a>` +
    `<img src="/lonely-planet-sc/images/a.webp" srcset="/lonely-planet-sc/images/a.webp 1x, /lonely-planet-sc/images/b.webp 2x">`;
  assert.deepEqual(extractRefs(html), [
    '/lonely-planet-sc/stanton/',
    '/lonely-planet-sc/images/a.webp',
    '/lonely-planet-sc/images/a.webp',
    '/lonely-planet-sc/images/b.webp',
  ]);
});

test('resolveInternal ignores external and fragment-only URLs', () => {
  assert.equal(resolveInternal('https://example.com/x.png', '/tmp', '/tmp/dist'), null);
  assert.equal(resolveInternal('#top', '/tmp', '/tmp/dist'), null);
  assert.equal(resolveInternal('mailto:a@b.c', '/tmp', '/tmp/dist'), null);
});

test('resolveInternal maps a directory link to its index.html', () => {
  const resolved = resolveInternal('/lonely-planet-sc/stanton/', '/tmp', '/tmp/dist');
  assert.equal(resolved.file, join('/tmp/dist', 'stanton', 'index.html'));
  assert.equal(resolved.kind, 'page');
});

test('checkDist reports a missing image and passes a good page', () => {
  const dist = mkdtempSync(join(tmpdir(), 'check-links-'));
  mkdirSync(join(dist, 'images'), { recursive: true });
  writeFileSync(join(dist, 'index.html'), `<img src="/lonely-planet-sc/images/real.webp">`);
  writeFileSync(join(dist, 'images', 'real.webp'), 'x');
  writeFileSync(
    join(dist, 'broken.html'),
    `<img src="/lonely-planet-sc/images/missing.webp"><a href="/lonely-planet-sc/nope/">x</a>`,
  );

  const result = checkDist(dist);
  assert.equal(result.pages, 2);
  assert.equal(result.broken.length, 2);
  assert.ok(result.broken.some((b) => b.url.includes('missing.webp')));
  assert.ok(result.broken.some((b) => b.url.includes('/nope/')));
});

test('checkDist warns on a missing anchor but does not fail on it', () => {
  const dist = mkdtempSync(join(tmpdir(), 'check-links-'));
  writeFileSync(join(dist, 'index.html'), `<a href="/lonely-planet-sc/#gone">x</a><h2 id="here">y</h2>`);
  const result = checkDist(dist);
  assert.equal(result.broken.length, 0);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0].reason, /#gone/);
});
