// Director de escenas de la invitación
import { Music } from './audio.js';

const DURS = [0, 8000, 11000, 12500, 16000, 14000, 0]; // ms por escena (0 y 6 no avanzan solas)
const LAST = 6;
const EVENT_UTC = Date.UTC(2026, 11, 17, 23, 0, 0);    // 17 dic 2026, 6:00 p. m. (Perú, UTC-5)
const CAPTIONS = [
  'Aventuras compartidas',
  'Comprometidos con el cambio',
  'Compartiendo la mesa',
  'Orgullo de nuestras raíces',
  'Tradición que nos une',
  'Días de campo y amistad',
  'Celebrando juntos',
];

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const body = document.body;
const scenes = $$('.scene');
const progress = $('#progress');
const music = new Music();
let world = null;
let scene = 0;
let opening = false;
let timer = 0;

// ---------- Ajuste a pantalla (responsive) ----------
// Escala el contenido de la escena para que siempre quepa: se reduce en
// pantallas bajas (celular horizontal) y crece un poco en pantallas grandes.
function fit(sec) {
  if (!sec || sec.classList.contains('scene-gallery')) return;
  const el = sec.firstElementChild;
  if (!el) return;
  const cs = getComputedStyle(sec);
  const availH = sec.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  el.style.transform = 'none';
  const h = el.offsetHeight;
  if (!h || !availH) return;
  const big = innerWidth >= 768 && innerHeight >= 760;
  const s = Math.min(big ? Math.min(1.3, innerHeight / 760) : 1, availH / h);
  el.style.transform = `scale(${s.toFixed(3)})`;
}
function fitActive() {
  for (const s of scenes) if (s.classList.contains('active')) fit(s);
}
let fitRaf = 0;
addEventListener('resize', () => {
  cancelAnimationFrame(fitRaf);
  fitRaf = requestAnimationFrame(() => { fitActive(); world?.resize(); });
});

// ---------- Escenas ----------
function show(n) {
  for (const s of scenes) {
    const id = Number(s.dataset.scene);
    if (id === n) {
      s.classList.remove('leaving');
      s.classList.add('active');
      fit(s);
    } else if (s.classList.contains('active')) {
      s.classList.remove('active');
      s.classList.add('leaving');
      setTimeout(() => s.classList.remove('leaving'), 700);
    }
  }
}

function renderProgress(durOverride) {
  progress.innerHTML = '';
  for (let i = 1; i <= LAST; i++) {
    const seg = document.createElement('i');
    const cur = i === scene && i < LAST && !reduced;
    if (i < scene || (i === scene && !cur)) seg.className = 'done';
    if (cur) {
      seg.className = 'cur';
      seg.innerHTML = `<b style="animation-duration:${(durOverride ?? DURS[i]) / 1000}s"></b>`;
    } else {
      seg.innerHTML = '<b></b>';
    }
    progress.appendChild(seg);
  }
}

function schedule(ms) {
  clearTimeout(timer);
  if (reduced || scene >= LAST || scene < 1) return;
  timer = setTimeout(() => go(scene + 1), ms);
}

function go(n) {
  n = Math.max(1, Math.min(LAST, n));
  if (scene > 0 && n !== scene) music.sfx('chime');
  scene = n;
  show(n);
  world?.setScene(n);
  renderProgress();
  schedule(DURS[n]);
}

// ---------- Apertura ----------
function open() {
  if (opening || scene !== 0) return;
  opening = true;
  music.start();
  $('[data-scene="0"]').classList.add('opening');
  const env = $('.envelope');
  env.classList.add('open');
  // 0 s: se rompe el sello · 0.15 s: se abre la solapa · 0.75 s: sale la carta
  // 1.85 s: cae el sobre · 2.05 s: la carta crece · 2.75 s: destello + birretes al aire
  const seal = $('.seal').getBoundingClientRect();
  world?.sparkleAt(seal.left + seal.width / 2, seal.top + seal.height / 2, 0.7);
  music.sfx('seal');
  if (reduced) { body.classList.add('playing'); go(1); return; }
  setTimeout(() => music.sfx('paper'), 750);
  setTimeout(() => music.sfx('whoosh'), 2000);
  setTimeout(() => { world?.celebrate(); music.sfx('popper'); }, 2700);
  setTimeout(() => {
    body.classList.add('playing');
    go(1);
  }, 3700);
}

// ---------- Galería ----------
const caption = $('[data-caption]');
function setCaption(i) {
  if (i < 0) return;
  caption.classList.add('swap');
  setTimeout(() => {
    caption.textContent = CAPTIONS[i];
    caption.classList.remove('swap');
  }, 250);
}

function galleryInteract() {
  if (scene !== 4) return;
  // Si el invitado está explorando las fotos, le damos más tiempo
  renderProgress(12000);
  schedule(12000);
}

const lightbox = $('#lightbox');
function openPhoto(i) {
  clearTimeout(timer);
  $('img', lightbox).src = `assets/img/foto${i + 1}.jpg`;
  $('img', lightbox).alt = CAPTIONS[i];
  $('figcaption', lightbox).textContent = CAPTIONS[i];
  lightbox.hidden = false;
  music.sfx('click');
  $('.cur', progress)?.classList.add('paused');
}
function closePhoto() {
  if (lightbox.hidden) return;
  lightbox.hidden = true;
  galleryInteract();
}

// ---------- Cuenta regresiva ----------
const pad = (n) => String(n).padStart(2, '0');
function tick() {
  const diff = EVENT_UTC - Date.now();
  const cd = $('[data-countdown]');
  const msg = $('[data-cdmsg]');
  if (diff > 0) {
    const s = Math.floor(diff / 1000);
    $('[data-cd="d"]').textContent = pad(Math.floor(s / 86400));
    $('[data-cd="h"]').textContent = pad(Math.floor((s % 86400) / 3600));
    $('[data-cd="m"]').textContent = pad(Math.floor((s % 3600) / 60));
    $('[data-cd="s"]').textContent = pad(s % 60);
  } else {
    cd.hidden = true;
    msg.hidden = false;
    msg.textContent = diff > -6 * 3600000 ? '¡La celebración es hoy!' : '¡Gracias por acompañarnos!';
  }
}
tick();
setInterval(tick, 1000);

// ---------- Controles ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) {
    if (e.target === lightbox) closePhoto();
    return;
  }
  if (el.dataset.action !== 'open' && el.dataset.action !== 'sound') music.sfx('click');
  switch (el.dataset.action) {
    case 'open': open(); break;
    case 'next': go(scene + 1); break;
    case 'prev': go(scene - 1); break;
    case 'replay': go(1); break;
    case 'close-lightbox': closePhoto(); break;
    case 'sound': {
      const m = !music.muted;
      music.setMuted(m);
      body.classList.toggle('muted', m);
      el.setAttribute('aria-label', m ? 'Activar música' : 'Silenciar música');
      break;
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return closePhoto();
  if (!lightbox.hidden) return;
  if (scene === 0 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return open(); }
  if (scene === 0) return;
  if (e.key === 'ArrowRight') go(scene + 1);
  if (e.key === 'ArrowLeft') go(scene - 1);
});

// Algunos navegadores pausan el audio: lo reanudamos con cualquier toque
document.addEventListener('pointerdown', () => music.resume(), { passive: true });

// Pausa al cambiar de pestaña
document.addEventListener('visibilitychange', () => {
  music.setPaused(document.hidden);
  if (document.hidden) clearTimeout(timer);
  else if (scene > 0 && lightbox.hidden) { renderProgress(); schedule(DURS[scene]); }
});

// ---------- Arranque ----------
async function boot() {
  show(0);
  const loader = $('#loader');
  try {
    const { World } = await import('./world.js');
    world = new World($('#world'), {
      onFrontPhoto: setCaption,
      onPhotoTap: openPhoto,
      onInteract: galleryInteract,
      onSound: (name, opt) => music.sfx(name, opt),
    });
    await Promise.race([
      world.init(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Tiempo de carga agotado')), 20000)),
    ]);
    if (new URLSearchParams(location.search).has('debug')) window.__inv = { world, go, music };
  } catch (err) {
    console.warn('[invitación] Modo sin 3D:', err);
    world = null;
    body.classList.add('no-webgl');
    $('#world').style.display = 'none';
  }
  await document.fonts?.ready;
  fitActive();
  loader.classList.add('done');
  // Enlace directo a una escena: index.html#escena-4
  const jump = /^#escena-([1-6])$/.exec(location.hash);
  if (jump) { opening = true; body.classList.add('playing'); go(Number(jump[1])); }
}
boot();
