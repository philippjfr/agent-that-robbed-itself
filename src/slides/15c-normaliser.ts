import type { SlideDef } from '../motion/types';
import { codeReveal } from '../motion/scenes/codeReveal';

// String.raw keeps the escapes literal, so the source never holds invisible characters.
const code = String.raw`import re
import unicodedata

_INVISIBLE = re.compile(
    "[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff"  # zero-width and bidi controls
    "\ufe00-\ufe0f"                                    # variation selectors
    "\U000e0000-\U000e007f"                            # Unicode tag characters
    "\U000e0100-\U000e01ef]"                           # variation selectors supplement
)

def normalise_for_guard(text: str) -> tuple[str, int]:
    """Return NFKC-normalised text with invisible characters removed, and how many were removed."""
    text = unicodedata.normalize("NFKC", text)
    cleaned, removed = _INVISIBLE.subn("", text)
    return cleaned, removed`;

const scene = codeReveal({
  code,
  size: 26,
  intro: 'This is the whole normaliser, and it runs before every guard.',
  steps: [
    { lines: [3, 4, 5, 6, 7, 8], caption: 'The ranges cover zero-width, bidi, variation selector and tag characters.' },
    { lines: [12], caption: 'NFKC folds look-alike characters into their plain forms.' },
    { lines: [13, 14], caption: 'The guard then sees only the plain text, and a nonzero count is the signal to flag.' },
  ],
});

const slide: SlideDef = {
  id: '15c-normaliser',
  title: 'Normalise input before the guard sees it',
  surface: 'dark',
  archetype: 'code',
  notes:
    'Put this in front of every guard. In the demo, rerun the hidden injections with it in place: the hidden instruction disappears, so the guards see only harmless text, and the removed count is what catches the attack. Flag any input where removed is above zero.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'Normalise input before the guard sees it';
    container.append(h);
    return scene(container);
  },
};

export default slide;
