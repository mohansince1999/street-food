// Entry point: fonts and styles first, then each section sets itself up.
import '@fontsource/anton';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import './styles/index.css';

import { ScrollTrigger, lenis } from './lib/scroll.js';
import { initNav } from './sections/nav.js';
import { initHero } from './sections/hero.js';
import { initCollection } from './sections/collection.js';
import { initSala } from './sections/sala.js';
import { initTavola } from './sections/tavola.js';
import { initReserve } from './sections/reserve.js';
import { initFooter } from './sections/footer.js';
import { runLoader } from './sections/loader.js';

const hero = initHero();
initCollection({ turnTo: hero.goTo });
initSala();
initTavola();
initReserve();
initFooter();
initNav();

runLoader({ images: hero.plates, onDone: hero.open });

document.fonts.ready.then(() => ScrollTrigger.refresh());
window.addEventListener('load', () => ScrollTrigger.refresh());

if (import.meta.env.DEV) window.__lenis = lenis;
