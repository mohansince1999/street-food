// La collezione: one full-screen panel per world. Each panel sticks to the top of the screen
// while the next one slides up over it.
import { WORLDS, asset, ingredient } from '../data/worlds.js';
import { $, $$, html, reduceMotion } from '../lib/dom.js';
import { gsap, ScrollTrigger, scrollTo } from '../lib/scroll.js';

export function initCollection({ turnTo }) {
  const wrap = $('[data-panels]');

  WORLDS.forEach((w) => {
    const c = w.colours;
    // two ingredients travel with every plate: the first two distinct ones this world floats
    const [a, b] = [...new Set(w.floats.map((f) => f.img))];
    wrap.appendChild(
      html(`
      <article class="panel" id="plate-${w.id}" style="--p-bg:${c.bg};--p-glow:${c.glow};--p-ink:${c.ink};--p-word:${c.word}">
        <span class="panel__ghost" aria-hidden="true">${w.word}</span>
        <div class="panel__media">
          <img class="panel__float panel__float--a" src="${ingredient(a)}" alt="" loading="lazy" />
          <img class="panel__plate" src="${asset(w.plate)}" alt="${w.dish}" loading="lazy" />
          <img class="panel__float panel__float--b" src="${ingredient(b || a)}" alt="" loading="lazy" />
        </div>
        <div class="panel__text">
          <p class="panel__label">${w.no} / 06 · ${w.word} · ${w.origin}</p>
          <h3 class="panel__name">${w.word}</h3>
          <p class="panel__dish">${w.dish}</p>
          <p class="panel__desc">${w.desc}</p>
          <div class="panel__buy">
            <span class="panel__price">€${w.price}</span>
            <a class="btn btn--line" href="#reserve">Reserve this plate</a>
            <button class="btn btn--line" type="button" data-turn="${w.index}">Turn to it</button>
          </div>
        </div>
      </article>`),
    );
  });

  wrap.addEventListener('click', (e) => {
    const b = e.target.closest('[data-turn]');
    if (b) turnTo(+b.dataset.turn);
  });

  if (reduceMotion) return;

  // heading on cream
  gsap.from('.collection__head > *', {
    opacity: 0,
    y: 24,
    duration: 0.8,
    ease: 'power2.out',
    stagger: 0.1,
    scrollTrigger: { trigger: '.collection__head', start: 'top 85%', once: true },
  });

  $$('.panel', wrap).forEach((panel) => {
    const plate = $('.panel__plate', panel);
    const floats = $$('.panel__float', panel);
    const ghost = $('.panel__ghost', panel);
    // while the panel rises into place: the plate rolls in, the ghost word slides, ingredients drift
    gsap
      .timeline({ scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top top', scrub: 0.6 } })
      .fromTo(plate, { rotation: -26, xPercent: -14 }, { rotation: 0, xPercent: 0, ease: 'none' }, 0)
      .fromTo(ghost, { xPercent: 14 }, { xPercent: 0, ease: 'none' }, 0)
      .fromTo(floats[0], { yPercent: 70, rotation: -30 }, { yPercent: 0, rotation: 0, ease: 'none' }, 0)
      .fromTo(floats[1], { yPercent: -60, rotation: 40 }, { yPercent: 0, rotation: 0, ease: 'none' }, 0);
    // the copy arrives once, as a short staggered rise
    gsap.from($$('.panel__text > *', panel), {
      opacity: 0,
      y: 22,
      duration: 0.7,
      ease: 'power2.out',
      stagger: 0.07,
      scrollTrigger: { trigger: panel, start: 'top 55%', once: true },
    });
  });
}
