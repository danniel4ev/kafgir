export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Writes HTML only when it differs, so unchanged parts keep their DOM, animations, focus and hover. */
export function setHtml(el, html) {
  if (!el || el.renderedHtml === html) return;
  el.renderedHtml = html;
  el.innerHTML = html;
}

export function setText(el, text) {
  if (el && el.textContent !== text) el.textContent = text;
}

export function timeAgo(ms) {
  if (!ms) return '';
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hours = Math.round(mins / 60);
  if (hours < 48) return hours + 'h ago';
  return Math.round(hours / 24) + 'd ago';
}
