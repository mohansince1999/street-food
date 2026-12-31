// Prenota: fills in the practical details and answers the booking form.
// There is no server behind the form; it checks the two required fields and confirms on the page.
import { HOURS, CONTACT } from '../data/site.js';
import { $, reduceMotion } from '../lib/dom.js';
import { gsap } from '../lib/scroll.js';

export function initReserve() {
  $('[data-address]').innerHTML = CONTACT.address.join('<br />');
  $('[data-hours]').innerHTML = HOURS.map(([d, h]) => `<div><dt>${d}</dt><dd>${h}</dd></div>`).join('');
  $('[data-contact]').innerHTML = `<a href="tel:${CONTACT.phone.replace(/\s/g, '')}">${CONTACT.phone}</a><br /><a href="mailto:${CONTACT.email}">${CONTACT.email}</a>`;

  const form = $('[data-form]');
  const note = $('[data-form-note]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    let missing = false;
    ['name', 'date'].forEach((key) => {
      const empty = !String(data.get(key) || '').trim();
      form.elements[key].closest('.field').classList.toggle('is-missing', empty);
      missing = missing || empty;
    });
    note.classList.toggle('is-error', missing);
    if (missing) {
      note.textContent = 'Add your name and a date and we will hold the table.';
      return;
    }
    const date = new Date(`${data.get('date')}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    note.textContent = `Grazie, ${String(data.get('name')).trim()}. A table for ${data.get('guests')} on ${date} at ${data.get('time')}.`;
  });
  form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-missing'));

  if (reduceMotion) return;
  gsap.from('.reserve__card, .reserve__info > div', {
    opacity: 0,
    y: 26,
    duration: 0.8,
    ease: 'power2.out',
    stagger: 0.09,
    clearProps: 'transform',
    scrollTrigger: { trigger: '.reserve', start: 'top 72%', once: true },
  });
}
