import { mkdirSync } from 'node:fs';
import { openDeck } from './_server';

mkdirSync('out', { recursive: true });
const s = await openDeck('?print');
try {
  await s.page.emulateMedia({ media: 'print' });
  await s.page.pdf({ path: 'out/deck.pdf', width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
  console.log('out/deck.pdf');
} finally {
  await s.close();
}
