// La sala: the photograph settles as you arrive, the title wipes in, and plates slide along
// the pass at the bottom.
import { WORLDS, asset } from '../data/worlds.js';
import { $, reduceMotion, watch } from '../lib/dom.js';
import { gsap, lenis, onWidthChange } from '../lib/scroll.js';

export function initSala() {
  const section = $('.sala');

  // ---- the pass: an endless row of plates ----
  const track = $('[data-pass]');
  const set = WORLDS.map((w) => `<img src="${asset(w.plate)}" alt="" loading="lazy" />`).join('');
  track.innerHTML = set.repeat(4);
  let width = 1;
  let x = 0;
  let vel = 0;
  let near = false;
  const measure = () => (width = track.scrollWidth / 4);
  measure();
  window.addEventListener('load', measure);
  onWidthChange(measure);
  watch(section, (v) => (near = v));
  gsap.ticker.add((_, dt) => {
    if (!near) return;
    if (width < 10) measure();
    vel += ((lenis.velocity || 0) - vel) * 0.12;
    x -= (reduceMotion ? 0 : dt * 0.045) + vel * 0.6;
    x = (((x % width) + width) % width) - width;
    track.style.transform = `translate3d(${x}px,0,0)`;
  });

  if (reduceMotion) return;

  gsap.fromTo(
    '[data-sala-photo]',
    { scale: 1.2 },
    { scale: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: true } },
  );
  gsap.fromTo(
    '[data-sala-title]',
    { clipPath: 'inset(0 100% 0 0)' },
    { clipPath: 'inset(0 0% 0 0)', ease: 'none', scrollTrigger: { trigger: section, start: 'top 60%', end: 'top 5%', scrub: 0.5 } },
  );
  gsap.from('.sala__script, .sala .lede, .sala__labels', {
    opacity: 0,
    y: 20,
    duration: 0.8,
    ease: 'power2.out',
    stagger: 0.1,
    scrollTrigger: { trigger: section, start: 'top 35%', once: true },
  });
}
