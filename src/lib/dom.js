// Small DOM and number helpers shared by every section.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const mod = (n, m) => ((n % m) + m) % m;

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarsePointer = matchMedia('(pointer: coarse)').matches;

// Build an element from an HTML string.
export function html(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

// Run `fn(visible)` whenever `el` enters or leaves the area around the screen.
export function watch(el, fn, margin = '20% 0px') {
  new IntersectionObserver(([e]) => fn(e.isIntersecting), { rootMargin: margin }).observe(el);
}
