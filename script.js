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

// 02. Carrito de compras y pedidos por WhatsApp
const phone = '51908501309';
// PRECIOS DE VENTA: editar aquí, en soles.
const PRICES = { '90': 4, '250': 9, '500': 17 };
const money = cents => `S/ ${(cents / 100).toFixed(2)}`;
const unit = key => Math.round(PRICES[key] * 100);
const cart = new Map();
// Conserva el carrito en este navegador, sin enviar datos a un servidor.
try {
  const saved = JSON.parse(localStorage.getItem('ambar-cart-v7') || '[]');
  for (const [key, count] of saved) {
    if (Object.hasOwn(PRICES, key) && Number.isInteger(count) && count > 0 && count <= 999) cart.set(key, count);
  }
} catch (_) { /* El carrito sigue funcionando si el almacenamiento está bloqueado. */ }
const form = document.querySelector('#pedido');
const size = document.querySelector('#size');
const qty = document.querySelector('#qty');
const summary = document.querySelector('#order-summary');
const toast = document.querySelector('.toast');
const items = document.querySelector('#cart-items');
const send = document.querySelector('#send-cart');
const clear = document.querySelector('#clear-cart');
let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}
function total() {
  return [...cart].reduce((sum, [key, count]) => sum + unit(key) * count, 0);
}
function updateSummary() {
  const count = Number(qty.value);
  summary.textContent = Number.isInteger(count) && count >= 1 && count <= 999
    ? `${money(unit(size.value))} por frasco · Subtotal: ${money(unit(size.value) * count)}`
    : 'Ingresa una cantidad entre 1 y 999.';
}
function renderCart() {
  const active = document.activeElement;
  const focusKey = active?.closest('.cart-row')?.dataset.key;
  const focusChange = active?.dataset.change;
  items.replaceChildren();
  for (const [key, count] of cart) {
    const row = document.createElement('li');
    row.className = 'cart-row';
    row.dataset.key = key;
    row.innerHTML = `<img class="basket-thumb" src="${document.querySelector('.hero-art img').getAttribute('src')}" alt="Envase referencial de ${key} g" width="88" height="110">
      <div class="cart-product"><small class="basket-brand">ÁMBAR ANDINO</small><strong>Mermelada de aguaymanto · ${key} g</strong><small>${money(unit(key))} por unidad</small><button class="remove-item" type="button" data-remove aria-label="Eliminar presentación de ${key} g">Eliminar</button></div>
      <div class="basket-quantity"><span>Cantidad</span><div class="cart-controls"><button type="button" data-change="-1" aria-label="Restar frasco de ${key} g">−</button><span>${count}</span><button type="button" data-change="1" aria-label="Sumar frasco de ${key} g">+</button></div></div>
      <div class="basket-price"><span>Subtotal</span><strong class="cart-subtotal">${money(unit(key) * count)}</strong></div>`;
    row.querySelector('.basket-thumb').addEventListener('error', event => { if (event.target.getAttribute('src') !== 'assets/envase.webp') event.target.src = 'assets/envase.webp'; });
    row.querySelectorAll('[data-change]').forEach(button => button.addEventListener('click', () => {
      const next = Math.min(999, count + Number(button.dataset.change));
      if (next <= 0) cart.delete(key); else cart.set(key, next);
      renderCart();
    }));
    row.querySelector('[data-remove]').addEventListener('click', () => { cart.delete(key); renderCart(); });
    items.append(row);
  }
  document.querySelector('#cart-empty').hidden = cart.size > 0;
  document.querySelector('#cart-total').textContent = money(total());
  send.disabled = clear.disabled = cart.size === 0;
  const count = [...cart.values()].reduce((sum, n) => sum + n, 0);
  document.querySelector('#basket-count').textContent = `(${count})`;
  document.querySelector('#summary-count').textContent = `(${count})`;
  document.querySelector('#basket-subtotal').textContent = money(total());
  try { localStorage.setItem('ambar-cart-v7', JSON.stringify([...cart])); } catch (_) {}
  if (focusKey && focusChange) {
    const target = items.querySelector(`[data-key="${focusKey}"] [data-change="${focusChange}"]`);
    (target || document.querySelector('#cart-title')).focus({ preventScroll: true });
  }
  const floating = document.querySelector('.floating-cart');
  document.querySelector('#floating-count').textContent = count;
  floating.setAttribute('aria-label', `Ver carrito, ${count} frascos`);
  floating.classList.toggle('has-items', count > 0);
}
function addProduct(key, count) {
  if (!Object.hasOwn(PRICES, key) || !Number.isInteger(count) || count < 1 || count > 999) return;
  const next = (cart.get(key) || 0) + count;
  if (next > 999) { notify('Máximo 999 frascos por presentación.'); return; }
  cart.set(key, next);
  renderCart();
  notify(`Agregado: ${count} frasco(s) de ${key} g.`);
}
size.addEventListener('change', updateSummary);
qty.addEventListener('input', updateSummary);
document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
  qty.value = Math.max(1, Math.min(999, (Math.trunc(Number(qty.value)) || 1) + Number(button.dataset.step)));
  updateSummary();
}));
document.querySelectorAll('[data-pick]').forEach(button => {
  const key = button.dataset.pick;
  button.closest('.product').querySelector('[data-price]').textContent = money(unit(key));
  button.addEventListener('click', () => { addProduct(key, 1); button.classList.add('added'); setTimeout(() => button.classList.remove('added'), 650); });
});
document.querySelector('#add-cart').addEventListener('click', () => {
  if (qty.reportValidity()) addProduct(size.value, Number(qty.value));
});
clear.addEventListener('click', () => { cart.clear(); renderCart(); });
// Selección de pago y revisión previa al envío.
const paymentOptions = [...form.querySelectorAll('[name="payment"]')];
const paymentInfo = document.querySelector('#payment-info');
const dialog = document.querySelector('#checkout-dialog');
const selectedPayment = () => paymentOptions.find(option => option.checked)?.value;
for (const option of paymentOptions) {
  option.addEventListener('change', () => {
    paymentInfo.textContent = `Elegiste ${option.value}. Confirma los datos del destinatario y el importe final por WhatsApp antes de pagar.`;
  });
}
function orderLines() {
  return [...cart].map(([key, count]) => `• ${count} x ${key} g | ${money(unit(key))} c/u | ${money(unit(key) * count)}`);
}
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!cart.size) return;
  if (!selectedPayment()) { paymentOptions[0].reportValidity(); paymentOptions[0].focus(); return; }
  const review = document.querySelector('#review-items');
  review.replaceChildren();
  for (const [key, count] of cart) {
    const row = document.createElement('li');
    const description = document.createElement('span');
    description.textContent = `${count} × ${key} g · ${money(unit(key))} c/u`;
    const subtotal = document.createElement('strong');
    subtotal.textContent = money(unit(key) * count);
    row.append(description, subtotal); review.append(row);
  }
  document.querySelector('#review-payment').textContent = `Método elegido: ${selectedPayment()}`;
  document.querySelector('#review-total').textContent = money(total());
  dialog.showModal();
});
for (const button of dialog.querySelectorAll('.modal-close, .modal-edit')) button.addEventListener('click', () => dialog.close());
document.querySelector('#confirm-order').addEventListener('click', () => {
  if (!cart.size || !selectedPayment()) return;
  const message = ['Hola Erika, quisiera consultar este pedido de Ámbar Andino:', ...orderLines(),
    `Total de productos: ${money(total())}`, `Método de pago elegido: ${selectedPayment()}`,
    'Por favor confirmar disponibilidad, costo de envío y datos de pago antes de transferir.'].join('\n');
  window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
});
updateSummary();
renderCart();

// 03. Fotografías: conservar rutas explícitas del HTML.
for (const image of document.querySelectorAll('img[data-fallback]')) {
  const fallback = () => { if (image.getAttribute('src') !== image.dataset.fallback) image.src = image.dataset.fallback; };
  image.addEventListener('error', fallback);
  if (image.complete && !image.naturalWidth) fallback();
}
for (const image of document.querySelectorAll('.portrait')) {
  if (!image.dataset.person) continue;
  const base = `assets/equipo/${image.dataset.person}`;
  const extensions = ['jpeg', 'jpg', 'webp', 'png'];
  let index = 0;
  const next = () => { if (index < extensions.length) image.src = `${base}.${extensions[index++]}`; };
  image.addEventListener('load', () => { image.hidden = false; });
  image.addEventListener('error', next);
  next();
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
    const active = !!current && (link.hash === `#${current.id}` || (current.id === "contacto" && link.hash === "#pedido"));
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
topButton.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
onScroll();

// 05. Profundidad y movimiento global, sin librerías externas.
const orchard = document.querySelector('.hero');
const motionToggle = document.querySelector('.motion-toggle');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
let paused = false;
let frame = 0;
let pointer = null;
const tiltCards = [...document.querySelectorAll('.product, .benefit-card, .team-card, .hero-art, .guide-card')];
function resetDepth() {
  for (const name of ['--depth-x','--depth-y','--light-x','--light-y']) root.style.removeProperty(name);
  orchard.style.removeProperty('--mx'); orchard.style.removeProperty('--my');
  for (const card of tiltCards) { card.style.removeProperty('--tilt-x'); card.style.removeProperty('--tilt-y'); }
}
motionToggle.addEventListener('click', () => {
  paused = !paused;
  root.classList.toggle('depth-paused', paused);
  orchard.classList.toggle('motion-paused', paused);
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionToggle.textContent = paused ? 'Reanudar movimiento' : 'Pausar movimiento';
  if (paused) resetDepth();
});
function paintDepth() {
  frame = 0;
  if (!pointer || paused || motionPreference.matches) return;
  const {x,y} = pointer;
  root.style.setProperty('--depth-x', `${(x / Math.max(innerWidth,1) - .5) * 36}px`);
  root.style.setProperty('--depth-y', `${(y / Math.max(innerHeight,1) - .5) * 28}px`);
  root.style.setProperty('--light-x', `${x}px`);
  root.style.setProperty('--light-y', `${y}px`);
  const rect = orchard.getBoundingClientRect();
  if (y >= rect.top && y <= rect.bottom) {
    orchard.style.setProperty('--mx', `${100 * (x-rect.left)/rect.width}%`);
    orchard.style.setProperty('--my', `${100 * (y-rect.top)/rect.height}%`);
  }
}
window.addEventListener('pointermove', event => {
  if (paused || motionPreference.matches || event.pointerType !== 'mouse') return;
  pointer = {x:event.clientX,y:event.clientY};
  if (!frame) frame = requestAnimationFrame(paintDepth);
}, {passive:true});
document.documentElement.addEventListener('pointerleave', () => { pointer=null; resetDepth(); });
for (const card of tiltCards) {
  card.classList.add('depth-tilt');
  card.addEventListener('pointermove', event => {
    if (paused || motionPreference.matches || event.pointerType !== 'mouse') return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--tilt-x', `${Math.max(-5,Math.min(5,(.5-(event.clientY-r.top)/r.height)*10))}deg`);
    card.style.setProperty('--tilt-y', `${Math.max(-5,Math.min(5,((event.clientX-r.left)/r.width-.5)*10))}deg`);
  }, {passive:true});
  card.addEventListener('pointerleave', () => {card.style.removeProperty('--tilt-x');card.style.removeProperty('--tilt-y');});
}
motionPreference.addEventListener?.('change', resetDepth);

// V12 — Atención al cliente: envío por correo mediante FormSubmit.
const supportForm = document.querySelector('#support-form');
supportForm?.addEventListener('submit', event => {
  const data = new FormData(supportForm);
  const status = document.querySelector('#support-status');
  if (!String(data.get('name')).trim() || !String(data.get('message')).trim()) {
    event.preventDefault();
    status.textContent = 'Completa tu nombre y el detalle de tu solicitud.';
    return;
  }
  status.textContent = 'Procesando solicitud. Completa la verificación si se solicita.';
});
