// Brief requirements that can be checked by reading the file. Runs for every implementation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, modelDirs, modelFile } from './helpers/models.mjs';

test('at least one implementation exists', () => {
  assert.ok(modelDirs().length >= 1, 'no <model>/index.html found');
});

for (const model of modelDirs()) {
  const html = readFileSync(modelFile(model), 'utf8');

  test(`${model}: is a single static page`, () => {
    const files = readdirSync(join(ROOT, model)).filter(f => f !== 'README.md');
    assert.deepEqual(files, ['index.html'], 'the implementation folder holds only index.html (plus an optional README.md)');
  });

  test(`${model}: has no external dependencies in the markup`, () => {
    const refs = [...html.matchAll(/<(?:script|link|img|iframe|source|audio|video)\b[^>]*?\b(?:src|href)\s*=\s*["']?([^"'\s>]+)/gi)].map(m => m[1]);
    const external = refs.filter(u => /^(?:https?:)?\/\//i.test(u));
    assert.deepEqual(external, []);
    assert.doesNotMatch(html, /@import\s/i, 'no CSS @import');
    assert.doesNotMatch(html, /\bimport\s*\(|\bfetch\s*\(|XMLHttpRequest|importScripts/, 'no runtime loading of other resources');
  });

  test(`${model}: links back to the list of versions`, () => {
    assert.match(html, /<a\b[^>]*\bhref\s*=\s*["']\.\.\/["']/i, 'expected a link with href="../"');
  });
}
