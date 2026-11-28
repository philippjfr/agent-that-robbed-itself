import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Slide text and notes live in src/slides (placeholder notes are generated there from the outline).
const roots = ['src/slides'];
const exts = /\.(ts|tsx|js|json|md|html|css|svg)$/;
const bad = /[\u2014\u2013]/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : exts.test(p) ? [p] : [];
  });
}

let failures = 0;
for (const file of roots.flatMap(walk)) {
  readFileSync(file, 'utf8').split('\n').forEach((line, n) => {
    if (bad.test(line)) {
      failures++;
      const ch = line.includes('\u2014') ? 'em dash' : 'en dash';
      console.error(`${file}:${n + 1}: ${ch}: ${line.trim().slice(0, 120)}`);
    }
  });
}
if (failures) {
  console.error(`${failures} line(s) with em or en dashes`);
  process.exit(1);
}
console.log('lint:copy ok');
