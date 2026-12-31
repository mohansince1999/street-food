// Hero: six worlds on one turning board.
//
// The section is six screens tall and its contents stay pinned. Scrolling through it turns the
// board from one world to the next; tabs, arrows and dragging simply scroll to the same places.
import { WORLDS, asset, ingredient } from '../data/worlds.js';
import { $, $$, clamp, reduceMotion } from '../lib/dom.js';
import { Eased } from '../lib/motion.js';
import { gsap, ScrollTrigger, lenis, scrollTo } from '../lib/scroll.js';

const N = WORLDS.length;
const STEP = (Math.PI * 2) / N;
// Where the plates travel, in stage units, measured from the reference design.
const ORBIT = { rx: 21, ry: 5.4 };
// Plates shrink quickly as they go round the back: full size in front, 30% at the far side.
const sizeAt = (cos) => 0.3 + 0.7 * ((1 + cos) / 2) ** 3;

export function initHero() {
  const root = $('.hero');
  const pin = $('.hero__pin');
  const stage = $('[data-stage]');
  const wood = $('[data-wood]');
  const wordEl = $('[data-word]');
  const floatsEl = $('[data-floats]');
  const dripsEl = $('[data-drips]');
  const ceramic = $('[data-ceramic]');
  const copy = {
    no: $('[data-no]'),
    title: $('[data-title]'),
    desc: $('[data-desc]'),
    tags: $('[data-tags]'),
    price: $('[data-price]'),
    vert: $('[data-vert]'),
    list: $('[data-ingredients]'),
  };

  // ---- build the repeated pieces ----
  const plates = WORLDS.map((w) => {
    const im = new Image();
    im.src = asset(w.plate);
    im.alt = '';
    im.draggable = false;
    $('[data-plates]').appendChild(im);
    return im;
  });
  const tabsEl = $('[data-tabs]');
  tabsEl.innerHTML = WORLDS.map(
    (w) =>
      `<button class="tab" type="button" role="tab" aria-selected="${w.index === 0}" data-i="${w.index}"><b>${w.no}</b><span>${w.word}</span></button>`,
  ).join('');
  const tabs = $$('.tab', tabsEl);

  // ---- geometry ----
  let unit = 1; // one stage unit in px
  const pos = new Eased(reduceMotion ? 1 : 0.13, 0.0006); // which world faces front, as a float
  let dirty = true;

  function measure() {
    unit = stage.offsetWidth / 100;
    dirty = true;
  }

  function place() {
    plates.forEach((im, j) => {
      const a = (j - pos.v) * STEP; // 0 = facing front
      const cos = Math.cos(a);
      const k = sizeAt(cos);
      im.style.transform = `translate3d(${ORBIT.rx * Math.sin(a) * unit}px,${ORBIT.ry * cos * unit}px,0) translate(-50%,-44.3%) scale(${k})`;
      im.style.zIndex = Math.round(100 + cos * 50);
    });
    wood.style.transform = `rotate(${(-pos.v * 360) / N}deg)`;
  }

  // ---- what changes when a new world faces front ----
  let active = -1;

  function setWord(text, dir) {
    const olds = [...wordEl.children];
    olds.slice(0, -1).forEach((w) => {
      gsap.killTweensOf(w.children);
      w.remove();
    });
    const old = olds[olds.length - 1];
    const w = document.createElement('span');
    w.className = 'w';
    w.innerHTML = [...text].map((c) => `<span class="l">${c}</span>`).join('');
    wordEl.appendChild(w);
    if (reduceMotion) {
      if (old) old.remove();
      return;
    }
    if (old) {
      gsap.killTweensOf(old.children);
      gsap.to(old.children, { yPercent: -110 * dir, duration: 0.4, ease: 'power3.in', stagger: 0.018, onComplete: () => old.remove() });
    }
    gsap.fromTo(w.children, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.045, delay: 0.16 });
  }

  function setFloats(world, dir) {
    [...floatsEl.children].forEach((f) => {
      gsap.killTweensOf(f);
      if (reduceMotion) return f.remove();
      gsap.to(f, { scale: 0.3, opacity: 0, y: `-=${60 * dir}`, duration: 0.4, ease: 'power2.in', onComplete: () => f.remove() });
    });
    world.floats.forEach((f, k) => {
      const im = new Image();
      im.src = ingredient(f.img);
      im.alt = '';
      Object.assign(im.style, {
        left: `${f.x}%`,
        top: `${f.y}%`,
        width: `calc(var(--u) * ${f.size})`,
        filter: f.blur ? `blur(${f.blur}px)` : '',
        zIndex: f.blur > 2 ? 300 : f.blur ? 0 : 200,
      });
      floatsEl.appendChild(im);
      gsap.set(im, { xPercent: -50, yPercent: -50, rotation: f.rot });
      if (reduceMotion) return;
      gsap.from(im, { scale: 0.2, opacity: 0, y: 90 * dir, rotation: f.rot - 50 * dir, duration: 0.9, ease: 'back.out(1.4)', delay: 0.18 + k * 0.05 });
      // a slow drift, so the ingredients never sit perfectly still
      gsap.to(im, { y: '+=10', rotation: f.rot + (k % 2 ? 5 : -5), duration: 3 + k * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.2 });
    });
  }

  // Paint runs down the screen in the new colour, then clears once the field itself has changed.
  function drip(colour) {
    if (reduceMotion) return;
    gsap.killTweensOf(dripsEl.children);
    dripsEl.innerHTML = '';
    const cols = 9;
    for (let k = 0; k < cols; k++) {
      const col = document.createElement('i');
      col.style.left = `${(k * 100) / cols - 0.8}%`;
      col.style.width = `${100 / cols + 1.6}%`;
      col.style.background = colour;
      dripsEl.appendChild(col);
      gsap.fromTo(col, { yPercent: -104 }, { yPercent: 0, duration: 0.6 + Math.random() * 0.45, delay: Math.random() * 0.16, ease: 'power2.in' });
    }
    gsap.to(dripsEl, {
      opacity: 0,
      duration: 0.35,
      delay: 1.25,
      onComplete: () => {
        dripsEl.innerHTML = '';
        dripsEl.style.opacity = '';
      },
    });
  }

  function swapCopy(world, dir) {
    const set = () => {
      copy.no.textContent = world.no;
      copy.title.innerHTML = world.headline.join('<br />');
      copy.desc.textContent = world.desc;
      copy.tags.textContent = world.tags.join(' · ');
      copy.price.textContent = world.price;
      copy.vert.textContent = world.side;
      copy.list.innerHTML = world.ingredients
        .map(([label, im]) => `<li>${im ? `<img src="${ingredient(im)}" alt="" />` : '<i class="dot"></i>'}${label}</li>`)
        .join('');
    };
    const els = [copy.title, copy.desc, copy.tags, copy.price, copy.vert, copy.list];
    gsap.killTweensOf(els);
    if (reduceMotion || active < 0) return set();
    gsap.to(els, {
      opacity: 0,
      y: -10 * dir,
      duration: 0.22,
      ease: 'power2.in',
      onComplete: () => {
        set();
        gsap.fromTo(els, { opacity: 0, y: 14 * dir }, { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out', stagger: 0.04 });
      },
    });
  }

  function show(i, announce = true) {
    if (i === active) return;
    const dir = i > active ? 1 : -1;
    const world = WORLDS[i];
    const c = world.colours;
    if (announce && active >= 0) drip(c.bg);
    swapCopy(world, dir);
    // the whole page shares the current world's colours (header ink, browser chrome)
    const page = document.documentElement.style;
    page.setProperty('--bg', c.bg);
    page.setProperty('--glow', c.glow);
    page.setProperty('--world-ink', c.ink);
    page.setProperty('--world-word', c.word);
    page.setProperty('--nav-ink', c.ink);
    page.setProperty('--logo-ring', '#1238b4');
    const theme = $('meta[name="theme-color"]');
    if (theme) theme.content = c.bg;
    ceramic.classList.toggle('is-red', world.ceramic === 'red');
    tabs.forEach((t, k) => t.setAttribute('aria-selected', k === i));
    if (announce) {
      setWord(world.word, dir);
      setFloats(world, dir);
    }
    active = i;
  }

  // ---- scroll drives everything ----
  const span = () => root.offsetHeight - window.innerHeight;
  const top = () => root.offsetTop;
  const goTo = (i, opts) => scrollTo(top() + (clamp(i, 0, N - 1) / (N - 1)) * span(), opts);

  ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      pos.set(self.progress * (N - 1));
      show(Math.round(pos.t));
    },
  });

  gsap.ticker.add((_, dt) => {
    if (pos.step(dt) || dirty) {
      dirty = false;
      place();
    }
  });

  // Settle on a world: once scrolling stops part-way between two, glide to the nearer one.
  let settle;
  let dragging = false;
  lenis.on('scroll', () => {
    clearTimeout(settle);
    if (dragging || reduceMotion) return;
    const y = lenis.scroll;
    if (y < top() - 2 || y > top() + span() - 2) return;
    settle = setTimeout(() => {
      const p = clamp((lenis.scroll - top()) / span()) * (N - 1);
      if (Math.abs(p - Math.round(p)) > 0.01) goTo(Math.round(p), { duration: 0.7 });
    }, 170);
  });

  // ---- controls ----
  tabsEl.addEventListener('click', (e) => {
    const t = e.target.closest('.tab');
    if (t) goTo(+t.dataset.i);
  });
  $('[data-prev]').addEventListener('click', () => goTo(active - 1));
  $('[data-next]').addEventListener('click', () => goTo(active + 1));
  $('[data-see]').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    scrollTo(`#plate-${WORLDS[Math.max(0, active)].id}`);
  });

  // Drag sideways to turn the board. Vertical swipes stay with the page (touch-action: pan-y).
  pin.style.touchAction = 'pan-y';
  let drag = null;
  pin.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button') || e.button > 0) return;
    drag = { x: e.clientX, scroll: lenis.scroll, moved: false, id: e.pointerId };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 10) return;
    drag.moved = true;
    dragging = true;
    pin.style.cursor = 'grabbing';
    const perWorld = span() / (N - 1);
    const y = drag.scroll - (dx / (window.innerWidth * 0.3)) * perWorld;
    lenis.scrollTo(clamp(y, top(), top() + span()), { immediate: true, force: true });
  });
  const release = (e) => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const moved = drag.moved;
    drag = null;
    dragging = false;
    pin.style.cursor = '';
    if (moved) {
      const p = clamp((lenis.scroll - top()) / span()) * (N - 1);
      goTo(Math.round(p), { duration: 0.6 });
    }
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  window.addEventListener('resize', measure);
  measure();
  show(0, false);
  place();

  // ---- entrance, played once the loader has gone ----
  const parts = ['.hero__copy > *', '.hero__side > *', '.hero__foot', '.hero__ceramic', '.board', '.nav > *'];
  if (!reduceMotion) gsap.set(parts, { opacity: 0 });

  function open() {
    measure();
    setWord(WORLDS[0].word, 1);
    setFloats(WORLDS[0], 1);
    if (reduceMotion) return;
    gsap.fromTo('.board', { opacity: 0, y: 60, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: 'expo.out' });
    gsap.fromTo('.hero__ceramic', { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', delay: 0.1 });
    gsap.fromTo('.hero__copy > *', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, delay: 0.3 });
    gsap.fromTo('.hero__side > *', { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.4 });
    gsap.to('.hero__foot', { opacity: 1, duration: 0.8, delay: 0.7 });
    gsap.fromTo('.nav > *', { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, delay: 0.1 });
    // one small turn to show that the board moves
    pos.jump(-0.5);
    pos.set(0);
  }

  return { open, goTo, plates };
}
