// Footer: the wordmark rises into place and a few ingredients drift past it.
import { FOOTER_FLOATS } from '../data/site.js';
import { ingredient } from '../data/worlds.js';
import { $, reduceMotion } from '../lib/dom.js';
import { gsap } from '../lib/scroll.js';

export function initFooter() {
  const wrap = $('[data-foot-floats]');
  const floats = FOOTER_FLOATS.map((f) => {
    const im = new Image();
    im.src = ingredient(f.img);
    im.alt = '';
    im.loading = 'lazy';
    Object.assign(im.style, { left: `${f.x}%`, top: `${f.y}%`, width: `max(${f.size}vw, ${f.size * 7}px)` });
    wrap.appendChild(im);
    gsap.set(im, { xPercent: -50, yPercent: -50, rotation: f.rot });
    return im;
  });
  if (reduceMotion) return;

  gsap.from('[data-mark]', {
    yPercent: 60,
    ease: 'none',
    scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: 0.4 },
  });
  floats.forEach((im, k) => {
    gsap.fromTo(
      im,
      { y: 80 + k * 30 },
      { y: -40 - k * 12, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } },
    );
  });
  gsap.from('.foot__line', {
    opacity: 0,
    y: 24,
    duration: 0.8,
    ease: 'power2.out',
    scrollTrigger: { trigger: '.foot', start: 'top 70%', once: true },
  });
}
