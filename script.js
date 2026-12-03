'use strict';

// 01. Menú adaptable
const menu = document.querySelector('.menu');
const nav = document.querySelector('#links');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  menu.textContent = open ? '×' : '☰';
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

// 02. Pedido por WhatsApp
const phone = '51908501309';
const form = document.querySelector('#pedido');
const size = document.querySelector('#size');
const qty = document.querySelector('#qty');
const summary = document.querySelector('#order-summary');
const toast = document.querySelector('.toast');
let toastTimer;
function updateSummary() {
  const count = Number(qty.value);
  summary.textContent = Number.isInteger(count) && count >= 1 && count <= 999
    ? `${count} ${count === 1 ? 'frasco' : 'frascos'} · ${size.value} g c/u`
    : 'Ingresa una cantidad entre 1 y 999.';
}
function notify(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}
size.addEventListener('change', updateSummary);
qty.addEventListener('input', updateSummary);
document.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => {
    qty.value = Math.max(1, Math.min(999, (Math.trunc(Number(qty.value)) || 1) + Number(button.dataset.step)));
    updateSummary();
  });
});
document.querySelectorAll('[data-pick]').forEach(button => {
  button.addEventListener('click', () => {
    size.value = button.dataset.pick;
    updateSummary();
    document.querySelector('#contacto').scrollIntoView({ block: 'start' });
    notify(`Presentación de ${size.value} g seleccionada.`);
  });
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const message = `Hola Erika, quisiera consultar por ${qty.value} frasco(s) de mermelada de aguaymanto de ${size.value} g. ¿Podrías indicarme el precio y la disponibilidad?`;
  window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
});
updateSummary();

// 03. Fotografías: acepta JPEG y JPG sin modificar código
for (const image of document.querySelectorAll('.portrait')) {
  const base = `assets/equipo/${image.dataset.person}`;
  const extensions = ['jpeg', 'jpg', 'webp', 'png'];
  let index = 0;
  function next() {
    if (index >= extensions.length) return;
    image.src = `${base}.${extensions[index++]}`;
  }
  image.addEventListener('load', () => { image.hidden = false; });
  image.addEventListener('error', next);
  next();
  if (image.complete && image.naturalWidth) image.hidden = false;
}

// 04. Animaciones al desplazarse y navegación activa
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window) {
  if (!reduced) {
    document.documentElement.classList.add('motion');
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          reveal.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(element => reveal.observe(element));
  }
}
const progress = document.querySelector('.scroll-progress');
const topButton = document.querySelector('.back-top');
const sections = [...document.querySelectorAll('main section[id]')];
function onScroll() {
  const y = window.scrollY;
  const total = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${total > 0 ? Math.min(100, y / total * 100) : 0}%`;
  topButton.hidden = y < 650;
  const current = sections.filter(section => section.getBoundingClientRect().top <= 150).pop();
  nav.querySelectorAll('a').forEach(link => {
    const active = !!current && link.hash === `#${current.id}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
topButton.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
onScroll();
