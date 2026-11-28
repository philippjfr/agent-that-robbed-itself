import { createHighlighterCoreSync, type HighlighterCore, type ThemeRegistration } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import python from 'shiki/langs/python.mjs';
import type { Timeline } from '../gsap';
import { color } from '../roles';
import { DUR, EASE } from '../timing';
import { enterTween, hideNow, type Pos } from './common';

export interface CodeBlockOpts {
  x: number;
  y: number;
  w: number;
  code: string;
  lang?: 'python';
  size?: number;
  lineHeight?: number;
  hidden?: boolean;
}

export interface CodeBlockPrim {
  el: HTMLDivElement;
  lines: HTMLDivElement[];
  height: number;
  enter(tl: Timeline, at: Pos): void;
  /** Emphasise the given 0-based lines and dim the rest; an empty list restores every line. */
  highlight(tl: Timeline, lines: number[], at: Pos): void;
}

let hl: HighlighterCore | null = null;

// Built at first use because colours are read from tokens.css at runtime.
function theme(): ThemeRegistration {
  const c = color;
  return {
    name: 'anaconda-dark',
    type: 'dark',
    colors: { 'editor.background': c('--lilac-950'), 'editor.foreground': c('--white') },
    settings: [
      { settings: { foreground: c('--white'), background: c('--lilac-950') } },
      { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: c('--lilac-300') } },
      { scope: ['string', 'punctuation.definition.string'], settings: { foreground: c('--green-400') } },
      { scope: ['constant.character.escape', 'constant.character'], settings: { foreground: c('--green-200') } },
      { scope: ['keyword', 'storage', 'keyword.control', 'storage.type'], settings: { foreground: c('--lilac-200') } },
      { scope: ['entity.name.function', 'support.function', 'meta.function-call.generic'], settings: { foreground: c('--green-100') } },
      { scope: ['support.type', 'entity.name.type', 'support.class'], settings: { foreground: c('--lilac-100') } },
      { scope: ['constant.numeric', 'constant.language'], settings: { foreground: c('--lilac-100') } },
    ],
  };
}

function highlighter(): HighlighterCore {
  hl ??= createHighlighterCoreSync({ themes: [theme()], langs: [python], engine: createJavaScriptRegexEngine({ forgiving: true }) });
  return hl;
}

/** Shiki-highlighted code as HTML over the stage, one div per line so lines can be emphasised. */
export function codeBlock(container: HTMLElement, o: CodeBlockOpts): CodeBlockPrim {
  const size = o.size ?? 28;
  const lh = Math.round(size * (o.lineHeight ?? 1.4));
  const tokens = highlighter().codeToTokensBase(o.code, { lang: o.lang ?? 'python', theme: 'anaconda-dark' });
  const box = document.createElement('div');
  box.className = 'code-block';
  Object.assign(box.style, {
    position: 'absolute', left: `${o.x}px`, top: `${o.y}px`, width: `${o.w}px`, boxSizing: 'border-box',
    padding: '24px 0', background: 'var(--panel-dark)', border: '1.5px solid var(--panel-dark-stroke)', borderRadius: '12px',
    fontFamily: 'var(--font-mono)', fontSize: `${size}px`, lineHeight: `${lh}px`, whiteSpace: 'pre',
  });
  const lines = tokens.map((line) => {
    const d = document.createElement('div');
    d.style.padding = '0 32px';
    d.style.height = `${lh}px`;
    for (const t of line) {
      const s = document.createElement('span');
      s.textContent = t.content;
      if (t.color) s.style.color = t.color;
      d.append(s);
    }
    box.append(d);
    return d;
  });
  container.append(box);
  if (o.hidden) hideNow(box as unknown as Element);
  const bg = color('--lilac-800');
  const clear = `${bg}00`; // same hue at zero alpha so the fade never shows a box
  return {
    el: box,
    lines,
    height: 48 + lines.length * lh,
    enter: (tl, at) => enterTween(tl, box, at, { y: 16 }),
    highlight(tl, sel, at) {
      lines.forEach((d, i) => {
        const on = sel.length === 0 || sel.includes(i);
        tl.to(d, { opacity: on ? 1 : 0.7, backgroundColor: sel.length && on ? bg : clear, duration: DUR.state, ease: EASE.state }, at);
      });
    },
  };
}
