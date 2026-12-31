// La tavola: the numbers count up, and the big board turns under its six plates as you scroll.
import { WORLDS, asset } from '../data/worlds.js';
import { STATS } from '../data/site.js';
import { $, reduceMotion, watch } from '../lib/dom.js';
import { Eased } from '../lib/motion.js';
import { gsap, ScrollTrigger, onProgress } from '../lib/scroll.js';

export function initTavola() {
  const section = $('.tavola');

  // ---- numbers ----
  const stats = $('[data-stats]');
  stats.innerHTML = STATS.map((s) => `<div><dd><span data-count="${s.value}">${s.value}</span>${s.suffix}</dd><dt>${s.label}</dt></div>`).join('');
  if (!reduceMotion) {
    stats.querySelectorAll('[data-count]').forEach((el) => {
      const end = +el.dataset.count;
      const o = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({
        trigger: stats,
        start: 'top 80%',
        once: true,
        onEnter: () => gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) }),
      });
    });
    gsap.from('.tavola__copy > *', {
      opacity: 0,
      y: 22,
      duration: 0.8,
      ease: 'power2.out',
      stagger: 0.08,
      scrollTrigger: { trigger: section, start: 'top 60%', once: true },
    });
  }

  // ---- the board ----
  const table = $('.table');
  const top = $('.table__top');
  const wood = $('[data-table-wood]');
  const platesEl = $('[data-table-plates]');
  const plates = WORLDS.map((w) => {
    const im = new Image();
    im.src = asset(w.plate);
    im.alt = '';
    im.loading = 'lazy';
    platesEl.appendChild(im);
    return im;
  });
  const turn = new Eased(reduceMotion ? 1 : 0.16, 0.0004);
  let near = false;
  let dirty = true;

  function place() {
    // the visible ellipse of the board, taken from its real box so it follows every breakpoint
    const size = top.offsetWidth;
    const cx = table.offsetWidth / 2;
    const squash = 0.52;
    const cy = size * squash * 0.4;
    const rx = size * 0.31;
    const ry = size * squash * 0.24;
    const angle = turn.v * Math.PI * 1.4;
    plates.forEach((im, i) => {
      const a = angle + (i / plates.length) * Math.PI * 2;
      const depth = (1 - Math.cos(a)) / 2; // 0 at the far side, 1 nearest
      im.style.transform = `translate3d(${cx + rx * Math.sin(a)}px,${cy - ry * Math.cos(a)}px,0) translate(-50%,-44%) scale(${0.72 + 0.4 * depth})`;
      im.style.zIndex = Math.round(depth * 100);
    });
    wood.style.transform = `rotate(${(angle * 180) / Math.PI}deg)`;
  }

  watch(section, (v) => {
    near = v;
    dirty = true;
  });
  onProgress(section, (p) => turn.set(p));
  window.addEventListener('resize', () => (dirty = true));
  gsap.ticker.add((_, dt) => {
    if (!near) return;
    if (turn.step(dt) || dirty) {
      dirty = false;
      place();
    }
  });
}
