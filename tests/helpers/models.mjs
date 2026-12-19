// Finds the implementations in the repo: every top-level folder that holds an index.html.
import { readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const NOT_MODELS = new Set(['node_modules', 'tests', 'docs', 'reviews']);

export function modelDirs() {
  return readdirSync(ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.') && !d.name.startsWith('_') && !NOT_MODELS.has(d.name))
    .filter(d => existsSync(join(ROOT, d.name, 'index.html')))
    .map(d => d.name)
    .sort();
}
export const modelFile = name => join(ROOT, name, 'index.html');
