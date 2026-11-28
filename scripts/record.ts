import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { openDeck, pad, slideFilter } from './_server';

const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FPS = 30;
const HOLD_S = 1.5;

mkdirSync('out/video', { recursive: true });
const args = process.argv.slice(2);
const s = await openDeck('?instant');
try {
  const count = await s.page.evaluate(() => window.__deck.slideCount);
  for (const i of slideFilter(args, count)) {
    const beats = await s.page.evaluate((i) => window.__deck.beatCount(i), i);
    await s.page.evaluate((i) => window.__deck.goTo(i, 0, true), i);
    const duration = await s.page.evaluate(() => window.__deck.duration());
    const seekable = await s.page.evaluate(() => {
      const d = window.__deck.duration();
      return typeof d === 'number' && d > 0;
    });
    // Without an explicit filter, only animated slides (seekable scenes or several beats) are recorded.
    if (!args.length && !seekable && beats < 2) continue;

    const file = `out/video/${pad(i + 1)}.mp4`;
    const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise<void>((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))));
    const frame = async () => {
      const buf = await s.page.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    };
    const hold = async () => { const png = await s.page.screenshot({ type: 'png' }); for (let k = 0; k < HOLD_S * FPS; k++) if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r)); };

    if (seekable) {
      // SceneHandle has no beat-time accessor, so holds go at the start and end of the timeline.
      const total = duration!;
      await s.page.evaluate(() => window.__deck.seek(0));
      await hold();
      for (let f = 0; f <= Math.ceil(total * FPS); f++) {
        await s.page.evaluate((t) => window.__deck.seek(t), Math.min(total, f / FPS));
        await frame();
      }
      await hold();
    } else {
      for (let b = 0; b < beats; b++) {
        await s.page.evaluate(([i, b]) => window.__deck.goTo(i, b, true), [i, b]);
        await frame();
        await hold();
      }
    }
    ff.stdin.end();
    await done;
    console.log(file);
  }
} finally {
  await s.close();
}
