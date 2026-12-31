// Header: in-page links glide, the bar turns solid once the hero is behind you, the current
// section is underlined, and small screens get a full-screen menu.
import { $, $$ } from '../lib/dom.js';
import { ScrollTrigger, lenis, scrollTo } from '../lib/scroll.js';

export function initNav() {
  const root = document.documentElement;
  const nav = $('#nav');
  const burger = $('.nav__burger');
  const menu = $('#mnav');

  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', !open);
    if (open) lenis.stop();
    else lenis.start();
  }
  burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  window.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => e.matches && setMenu(false));

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    scrollTo(target);
  });

  // solid bar after the hero
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'bottom top+=80',
    onEnter: () => nav.classList.add('is-solid'),
    onLeaveBack: () => nav.classList.remove('is-solid'),
  });

  // underline the section on screen
  const links = $$('.nav__links a, .mnav__links a');
  ['menu', 'sala', 'tavola', 'reserve'].forEach((id) => {
    const mine = links.filter((a) => a.getAttribute('href') === `#${id}`);
    ScrollTrigger.create({
      trigger: `#${id}`,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) =>
        mine.forEach((a) => {
          a.classList.toggle('is-current', self.isActive);
          if (self.isActive) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        }),
    });
  });
}
