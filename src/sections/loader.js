// Loader: the page stays behind a turning plate until the fonts and the six plates are in.
// It shows real progress, stays long enough not to flicker, and never longer than six seconds.
import { $, reduceMotion } from '../lib/dom.js';
import { lenis } from '../lib/scroll.js';

const wait = (ms) => new Promise((res) => setTimeout(res, ms));

export function runLoader({ images, onDone }) {
  const root = document.documentElement;
  const loader = $('#loader');
  const bar = $('[data-loader-bar]');
  const total = images.length + 1; // the fonts count as one step
  let done = 0;
  const tick = () => {
    done++;
    if (bar) bar.style.transform = `scaleX(${Math.max(0.04, done / total)})`;
  };

  const loaded = images.map(
    (im) =>
      new Promise((res) => {
        const ok = () => {
          tick();
          res();
        };
        if (im.complete && im.naturalWidth) ok();
        else {
          im.addEventListener('load', ok, { once: true });
          im.addEventListener('error', ok, { once: true });
        }
      }),
  );
  const fonts = Promise.all(['1em Anton', '700 1em "Fraunces Variable"', '700 1em "Space Mono"'].map((f) => document.fonts.load(f, 'POMODORO Sunday 01')))
    .catch(() => {})
    .then(tick);

  lenis.stop();
  Promise.all([Promise.race([Promise.all([fonts, ...loaded]), wait(6000)]), wait(reduceMotion ? 0 : 700)]).then(() => {
    if (bar) bar.style.transform = 'scaleX(1)';
    root.classList.remove('is-loading');
    $('main').removeAttribute('aria-busy');
    if (loader) {
      loader.classList.add('is-done');
      setTimeout(() => loader.remove(), 800);
    }
    lenis.start();
    onDone();
  });
}
