// When the deck embeds this app in an iframe, focus moves into the iframe on the first click and
// the clicker's keys would stop reaching the deck. Forward them so the clicker keeps moving slides.
(() => {
  if (window.parent === window) return;
  const KEYS = new Set(['PageDown', 'PageUp', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Home', 'End']);
  const typing = (el) => {
    // Bokeh and panel-material-ui render inputs inside shadow roots, so look through them.
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  };
  window.addEventListener('keydown', (e) => {
    if (!KEYS.has(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
    const origin = e.composedPath()[0];
    if (typing(origin) || typing(document.activeElement)) return;
    e.preventDefault();
    window.parent.postMessage({ type: 'deck-key', key: e.key, shiftKey: e.shiftKey }, '*');
  }, true);
})();
