// Smooth scrolling (Lenis) and scroll-linked triggers (GSAP ScrollTrigger) on one clock.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { reduceMotion } from './dom.js';

gsap.registerPlugin(ScrollTrigger);
// phones resize the window every time the address bar slides away; do not re-measure for that
ScrollTrigger.config({ ignoreMobileResize: true });

export const lenis = new Lenis({ lerp: reduceMotion ? 1 : 0.09, smoothWheel: !reduceMotion });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

export function scrollTo(target, options = {}) {
  lenis.scrollTo(target, { duration: 1.4, ...options });
}

// Call `fn(progress, self)` as `trigger` crosses the screen.
export function onProgress(trigger, fn, { start = 'top bottom', end = 'bottom top' } = {}) {
  return ScrollTrigger.create({ trigger, start, end, onUpdate: (self) => fn(self.progress, self) });
}

// Re-run layout maths on resize; on touch devices a height-only resize (address bar) is ignored.
export function onWidthChange(fn) {
  const touch = matchMedia('(pointer: coarse)').matches;
  let w = window.innerWidth;
  window.addEventListener('resize', () => {
    if (touch && window.innerWidth === w) return;
    w = window.innerWidth;
    fn();
  });
}

export { gsap, ScrollTrigger };
