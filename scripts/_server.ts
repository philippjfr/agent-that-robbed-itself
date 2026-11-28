import { createServer as netServer } from 'node:net';
import { createServer, type ViteDevServer } from 'vite';
import { chromium, type Browser, type Page } from 'playwright';

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = netServer();
    s.listen(0, '127.0.0.1', () => {
      const port = (s.address() as { port: number }).port;
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });
}

export interface Session {
  url: string;
  browser: Browser;
  page: Page;
  close(): Promise<void>;
}

/** Start a Vite dev server on a free port and a 1920x1080 Chromium page; always cleaned up on exit. */
export async function openDeck(query = ''): Promise<Session> {
  const port = await freePort();
  const server: ViteDevServer = await createServer({
    server: { port, strictPort: true, host: '127.0.0.1' },
    logLevel: 'warn',
  });
  await server.listen();
  const browser = await chromium.launch();
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    await browser.close().catch(() => {});
    await server.close().catch(() => {});
  };
  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.once(sig, () => void close().then(() => process.exit(130)));
  }
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  const url = `http://127.0.0.1:${port}/${query}`;
  await page.goto(url);
  await page.waitForFunction(() => window.__deck !== undefined);
  await page.evaluate(() => window.__deck.ready);
  return { url, browser, page, close };
}

/** Parse optional 1-based slide numbers from argv into 0-based indices. */
export function slideFilter(argv: string[], count: number): number[] {
  const nums = argv.flatMap((a) => a.split(',')).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= count);
  return nums.length ? nums.map((n) => n - 1) : Array.from({ length: count }, (_, i) => i);
}

export const pad = (n: number) => String(n).padStart(2, '0');
