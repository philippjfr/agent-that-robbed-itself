// Builds out/deck.html: the whole deck in one file, demo slides as placeholders, for sharing.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'vite';

const dir = 'out/single-build';
process.env.VITE_STATIC_DEMOS = '1';
await build({
  logLevel: 'warn',
  build: {
    outDir: dir,
    emptyOutDir: true,
    // Inline everything Vite can, and keep one JS chunk so no file is fetched at runtime.
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});

const dataUri = (path: string, mime: string) => `data:${mime};base64,${readFileSync(path).toString('base64')}`;
const assets = join(dir, 'assets');
const files = readdirSync(assets);
let js = readFileSync(join(assets, files.find((f) => f.endsWith('.js'))!), 'utf8');
const css = files.filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(assets, f), 'utf8')).join('\n');

// Brand images and motifs are public/ files referenced by path at runtime, so swap the paths for data URIs.
for (const sub of ['brand', 'motifs']) {
  for (const f of readdirSync(join('public', sub))) {
    const mime = f.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
    const uri = dataUri(join('public', sub, f), mime);
    js = js.split(`./${sub}/${f}`).join(uri).split(`${sub}/${f}`).join(uri);
  }
}
// The chrome logo path is built from the surface name, so swap that template literal too.
js = js.split('brand/anaconda-logo-on-${t.surface===`light`?`light`:`dark`}.svg').join(
  `\${t.surface===\`light\`?\`${dataUri('public/brand/anaconda-logo-on-light.svg', 'image/svg+xml')}\`:\`${dataUri('public/brand/anaconda-logo-on-dark.svg', 'image/svg+xml')}\`}`,
);
// Paths were joined to Vite's base ('./'), which would turn a data URI into a relative file path.
js = js.split('=`./`').join('=``').split('./data:').join('data:');

const html = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>The Agent That Robbed Itself</title><style>${css}</style></head>
<body><div id="deck"></div><script type="module">${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
mkdirSync('out', { recursive: true });
writeFileSync('out/deck.html', html);
console.log(`wrote out/deck.html (${(html.length / 1e6).toFixed(1)} MB)`);
