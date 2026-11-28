/** True when the element and all its ancestors are rendered with non-zero opacity. */
function visible(node: Element, root: Element): boolean {
  for (let n: Element | null = node; n && n !== root.parentElement; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
  }
  return true;
}

/**
 * The payload rule (DESIGN.md section 2): at most one yellow element per frame. Every
 * primitive tags payload-styled groups with data-role="payload", so this counts those.
 */
export function assertSingleYellow(root: Element, where: string): number {
  const n = [...root.querySelectorAll('[data-role="payload"]')].filter((e) => visible(e, root)).length;
  if (n > 1) console.warn(`[motion] ${n} payload elements visible at ${where}; the limit is one`);
  return n;
}
