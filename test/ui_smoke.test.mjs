import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(resolve(__dirname, '../docs/index.html'), 'utf8');

test('Prop-10 UI Smoke: every getElementById() in docs/index.html script exists in DOM', () => {
  const domIds = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]));
  const jsRefs = [...html.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]);
  assert.ok(jsRefs.length > 0, 'Expected at least one getElementById reference');
  for (const id of jsRefs) {
    assert.ok(domIds.has(id), `Missing DOM element id="${id}" referenced in script`);
  }
});
