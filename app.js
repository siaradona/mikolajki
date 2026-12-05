(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const app = $('#app');

/* ---------- STAN (przejście gry zapamiętane w telefonie) ---------- */
const KEY = 'bejb-mikolajki-v1';
if (new URLSearchParams(location.search).has('reset')) {
  localStorage.removeItem(KEY);
  history.replaceState(null, '', location.pathname);
}
let state = {};
try { state = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} };

/* ---------- HAPTYKA (iOS 18+: trik z przełącznikiem, Android: vibrate) ---------- */
const hapLabel = document.createElement('label');
hapLabel.setAttribute('aria-hidden', 'true');
hapLabel.style.cssText = 'position:fixed;left:-100px;top:0;opacity:0;pointer-events:none';
const hapInput = document.createElement('input');
hapInput.type = 'checkbox'; hapInput.setAttribute('switch', ''); hapInput.tabIndex = -1;
hapLabel.appendChild(hapInput); document.body.appendChild(hapLabel);
function haptic(ms = 12) {
  try { if (navigator.vibrate) { navigator.vibrate(ms); return; } hapLabel.click(); } catch (_) {}
}

/* ---------- TOAST ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- PYTANIA ---------- */
const QUIZ = [
  { q: 'Czy byłaś grzeczna w tym roku?', opts: ['Tak', 'Bardzo tak'], runaway: 'Nie',
    react: 'Mikołaj ma trochę inne informacje… ale Twój Bejb za Ciebie ręczy 😇' },
  { q: 'Co najlepiej rozgrzewa w zimny wieczór?', opts: ['Gorący grzaniec 🍷', 'Gorąca sauna 🔥', 'Gorący Bejb 😏'],
    react: 'Dobra odpowiedź. Spokojnie, dostaniesz wszystkie trzy 😘' },
  { q: 'Czy jesteś gotowa na kilka nocy tylko we dwoje?', opts: ['Tak', 'Bardzo, bardzo tak'],
    react: 'Niunia i Zuzia też się zgodziły (za smaczki 🐶🐶)' },
  { q: 'Jak gorący ma być ten wyjazd?', heat: true,
    react: 'Zanotowano: temperatura krytyczna 🔥 Mikołaj radzi spakować mniej ubrań, niż planowałaś 😈' },
];
const HEAT_LBL = [[.2, 'Zimno jak na Gubałówce 🧊'], [.45, 'Ciepło jak przy kominku ☕'], [.75, 'Gorąco jak w saunie 🔥'],
  [.999, 'Coraz goręcej… 😏'], [1, 'Przegrzanie! Mikołaj ostrzegał 😈']];
const DODGE = ['Na pewno? 🤨', 'Hehe, nie 😏', 'Nie ma opcji', 'Mikołaj widzi…', 'Serio? 🙈'];
const introEl = $('[data-step="intro"]');
QUIZ.slice().reverse().forEach((q, ri) => {
  const i = QUIZ.length - 1 - ri;
  introEl.insertAdjacentHTML('afterend', `
  <section class="step quiz" data-step="q${i}">
    <div class="dots">${QUIZ.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="kicker">Test grzeczności · ${i + 1}/${QUIZ.length}</div>
    <h2 class="disp">${q.q}</h2>
    ${q.heat ? `<div class="heat">
      <div class="heat-read"><span class="heat-num">-8</span><sup>°C</sup></div>
      <div class="heat-lbl">Przesuń serduszko w prawo</div>
      <div class="heat-track"><div class="heat-fill"></div><div class="heat-thumb">❤︎</div></div>
      <div class="heat-scale"><span>🧊</span><span>☕</span><span>🔥</span><span>😈</span></div>
    </div>` : `<div class="opts">${q.opts.map(o => `<button class="opt">${o}</button>`).join('')}${q.runaway ? `<button class="opt run">${q.runaway}</button>` : ''}</div>`}
    <div class="card react later">${q.react}</div>
    <button class="btn later" data-go="${i < QUIZ.length - 1 ? 'q' + (i + 1) : 'gifts'}" >${i < QUIZ.length - 1 ? 'Następne pytanie' : 'Dalej 😏'}</button>
  </section>`);
});

$$('.quiz').forEach(sec => {
  const opts = sec.querySelector('.opts');
  if (!opts) return;
  const pick = btn => {
    opts.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o === btn));
    sec.querySelector('.react').classList.add('in');
    sec.querySelector('[data-go]').classList.add('in');
    haptic();
  };
  opts.querySelectorAll('.opt:not(.run)').forEach(b => b.addEventListener('click', () => pick(b)));
  const run = opts.querySelector('.run');
  if (!run) return;
  let n = 0;
  const dodge = e => {
    if (run.dataset.tamed) return;
    e.preventDefault(); e.stopPropagation();
    n++; haptic(8);
    if (n > DODGE.length) {           // po kilku próbach „Nie” się poddaje
      run.dataset.tamed = '1';
      run.classList.remove('runaway'); run.removeAttribute('style');
      run.textContent = 'No dobra, tak 😇';
      const ph = opts.querySelector('.run-ph');
      if (ph) ph.replaceWith(run); else opts.appendChild(run);
      return;
    }
    const a = app.getBoundingClientRect();
    if (!run.classList.contains('runaway')) {
      const b = run.getBoundingClientRect();
      run.style.width = b.width + 'px';
      run.style.left = (b.left - a.left) + 'px';
      run.style.top = (b.top - a.top) + 'px';
      const ph = document.createElement('div');
      ph.className = 'run-ph'; ph.style.height = b.height + 'px';
      run.replaceWith(ph);
      run.classList.add('runaway'); app.appendChild(run);
      run.offsetWidth; // reflow, żeby animacja ruszyła z bieżącego miejsca
    }
    run.textContent = DODGE[(n - 1) % DODGE.length];
    run.style.width = 'auto';
    const w = run.offsetWidth, h = run.offsetHeight;
    run.style.left = (16 + Math.random() * (a.width - w - 32)) + 'px';
    run.style.top = (90 + Math.random() * (a.height - h - 200)) + 'px';
  };
  run.addEventListener('pointerdown', dodge);
  run.addEventListener('mouseenter', dodge);
  run.addEventListener('click', e => { if (run.dataset.tamed) pick(run); else dodge(e); });
});

/* ---------- TERMOMETR ---------- */
(() => {
  const sec = $('.heat').closest('.quiz');
  const track = sec.querySelector('.heat-track'), num = sec.querySelector('.heat-num'),
    lbl = sec.querySelector('.heat-lbl'), heat = sec.querySelector('.heat');
  let p = 0, maxed = false, dragging = false, lastStep = -1, auto;
  const set = v => {
    p = Math.max(0, Math.min(1, v));
    heat.style.setProperty('--h', p.toFixed(3));
    app.style.setProperty('--hot', (p * .55).toFixed(3));
    num.textContent = Math.round(-8 + p * 108);
    if (!maxed) lbl.textContent = HEAT_LBL.find(([t]) => p <= t)[1];
    const st = Math.floor(p * 12); if (st !== lastStep) { lastStep = st; if (dragging) haptic(5); }
    if (p >= 1 && !maxed) overheat();
  };
  const fromEvent = e => { const r = track.getBoundingClientRect(); return (e.clientX - r.left - 18) / (r.width - 36); };
  function overheat() {
    maxed = true; dragging = false; cancelAnimationFrame(auto);
    lbl.textContent = HEAT_LBL[HEAT_LBL.length - 1][1];
    heat.classList.add('maxed'); app.classList.add('hot'); haptic(40);
    const r = sec.querySelector('.heat-thumb').getBoundingClientRect();
    burst(r.left + r.width / 2, r.top, 70, true);
    setTimeout(() => { sec.querySelector('.react').classList.add('in'); sec.querySelector('[data-go]').classList.add('in'); }, 500);
  }
  function autoHeat() {          // puściła za wcześnie? Mikołaj podkręca za nią
    lbl.textContent = 'Za mało… Mikołaj podkręca 😏';
    const from = p, t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
      if (!maxed) { heat.style.setProperty('--h', (from + (1 - from) * e).toFixed(3)); p = from + (1 - from) * e;
        num.textContent = Math.round(-8 + p * 108); app.style.setProperty('--hot', (p * .55).toFixed(3)); }
      if (k < 1) auto = requestAnimationFrame(tick); else set(1);
    };
    auto = requestAnimationFrame(tick);
  }
  track.addEventListener('pointerdown', e => {
    if (maxed) return; cancelAnimationFrame(auto);
    dragging = true; track.setPointerCapture(e.pointerId); set(fromEvent(e));
  });
  track.addEventListener('pointermove', e => { if (dragging && !maxed) set(fromEvent(e)); });
  ['pointerup', 'pointercancel'].forEach(t => track.addEventListener(t, () => {
    if (!dragging) return; dragging = false;
    if (!maxed && p > .02) setTimeout(() => { if (!dragging && !maxed) autoHeat(); }, 450);
  }));
  set(0); lbl.textContent = 'Przesuń serduszko w prawo';
})();

/* ---------- NAWIGACJA ---------- */
const steps = () => $$('.step');
function go(name, instant) {
  $$('#app > .runaway').forEach(r => r.remove());  // placeholder zostaje, więc nic nie skacze
  const next = $(`[data-step="${name}"]`);
  steps().forEach(s => { if (s !== next) s.classList.remove('active'); });
  if (instant) next.style.transition = 'none';
  next.classList.add('active'); next.scrollTop = 0; app.scrollTop = 0;
  if (instant) requestAnimationFrame(() => next.style.transition = '');
  if (!next.querySelector('.heat')) app.classList.remove('hot');
  if (name === 'scratch') setTimeout(initScratch, 350);
  if (name === 'final') playFinal(instant);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) { haptic(); go(b.dataset.go); }
});

/* ---------- KOPERTA ---------- */
let envOpened = false;
function openEnvelope() {
  if (envOpened) return; envOpened = true;
  haptic(20);
  const env = $('#env');
  env.closest('.step').classList.add('opening');
  env.classList.add('open');                                // pieczęć + klapka
  setTimeout(() => { env.classList.add('lift'); haptic(10); }, 600);   // list wyjeżdża
  setTimeout(() => {
    const r = env.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top - 40, 70);
  }, 1100);
  setTimeout(() => go('intro'), 2700);
}
$('#env').addEventListener('click', openEnvelope);
$('#openEnv').addEventListener('click', openEnvelope);

/* ---------- PREZENTY ---------- */
const GIFTS = [
  { e: '🎄', t: 'Jarmark', d: 'Światełka, muzyka i grzaniec w dłoni. Ubierz się ciepło, bo będzie zimno… ale grzaniec swoje zrobi. Resztę zrobię ja 😏' },
  { e: '🎶', t: 'Muzyka na żywo', d: 'Muzyka na żywo rozpali nas w te zimne noce… a to, co będzie potem, zostaje między nami 🔥' },
  { e: '🧖‍♀️', t: 'Gorąco', d: 'Po spacerach sauna, jacuzzi i gorące źródła. Dress code: strój kąpielowy. Przynajmniej na początku 😈' },
];
const LOCK = ['Tylko dla dorosłych 🔒 Otworzysz na miejscu 😈', 'Nie podglądaj 🙈', 'Cierpliwości, Bejb 😘'];
let lockN = 0;
const opened = new Set();
let giftSwap = 0;
function showGift(i) {
  const g = GIFTS[i], c = $('#giftCard'), token = ++giftSwap;
  const html = `<div class="emoji">${g.e}</div><div class="ttl">${g.t}</div><div>${g.d}</div>`;
  c.getAnimations().forEach(a => a.cancel());
  const enter = () => {
    if (token !== giftSwap) return;
    c.innerHTML = html;
    c.animate([
      { opacity: 0, transform: 'perspective(700px) rotateX(-22deg) translateY(12px) scale(.97)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
  };
  if (c.querySelector('.placeholder')) {
    // pierwszy prezent: placeholder znika i od razu wjeżdża treść
    const out = c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    out.onfinish = () => { out.cancel(); enter(); };
  } else {
    // kolejny prezent: stara treść odpływa w górę, nowa wjeżdża
    const out = c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }],
      { duration: 220, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = () => { out.cancel(); enter(); };
  }
}
$$('.gift').forEach(btn => btn.addEventListener('click', () => {
  const id = btn.dataset.gift;
  if (id === 'lock') {
    btn.classList.remove('shake'); btn.offsetWidth; btn.classList.add('shake');
    haptic(30); toast(LOCK[lockN++ % LOCK.length]);
    return;
  }
  const i = +id;
  if (opened.has(i)) { showGift(i); return; }
  if (btn.dataset.busy) return;
  btn.dataset.busy = '1'; haptic(6);
  btn.classList.add('anticipate');                 // chwila niecierpliwości
  setTimeout(() => {
    btn.classList.remove('anticipate');
    opened.add(i); btn.classList.add('open'); haptic(25);
    const r = btn.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 3, 45);
    setTimeout(() => showGift(i), 250);
    afterOpen();
  }, 450);
}));
function afterOpen() {
  const hint = $('#giftHint');
  if (opened.size === 1) { hint.textContent = 'No dobra, otwórz wszystkie 😏'; $('#giftTitle').textContent = 'A teraz pozostałe…'; }
  if (opened.size === 2) hint.textContent = 'Jeszcze jeden…';
  if (opened.size === 3) {
    hint.textContent = 'A ten zamknięty? Na miejscu 😈';
    $('#giftTitle').textContent = 'Wszystko Twoje.';
    $('#giftNext').classList.add('in');
  }
}

/* ---------- ZDRAPKA ---------- */
let scratchReady = false, scratchDone = false;
async function initScratch() {
  if (scratchReady) return; scratchReady = true;
  try { await document.fonts.ready; } catch (_) {}
  const wrap = $('#scratch'), c = $('#scratchCanvas'), ctx = c.getContext('2d');
  const r = wrap.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
  const W = r.width, H = r.height;
  c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#f6d4c4'); g.addColorStop(.5, '#d99b84'); g.addColorStop(1, '#f3d3c4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * .45})`;
    const s = Math.random() * 2 + .5; ctx.fillRect(Math.random() * W, Math.random() * H, s, s);
  }
  ctx.fillStyle = 'rgba(42,7,16,.6)'; ctx.textAlign = 'center';
  ctx.font = 'italic 600 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('✦ zdrap mnie ✦', W / 2, H / 2 + 4);
  ctx.font = '700 10px "DM Sans", sans-serif';
  ctx.fillText('P A L C E M', W / 2, H / 2 + 28);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 46;

  let drawing = false, last = null, moves = 0;
  const pos = e => { const b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const draw = p => {
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, 23, 0, Math.PI * 2); ctx.fill();
    last = p;
    if (++moves % 8 === 0) { check(); if (moves % 24 === 0) haptic(4); }
  };
  c.addEventListener('pointerdown', e => { drawing = true; last = pos(e); c.setPointerCapture(e.pointerId); draw(last); });
  c.addEventListener('pointermove', e => { if (drawing) draw(pos(e)); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => c.addEventListener(t, () => { drawing = false; check(); }));

  function check() {
    if (scratchDone) return;
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let clear = 0, total = 0;
    for (let i = 3; i < d.length; i += 4 * 24) { total++; if (d[i] < 40) clear++; }
    if (clear / total > 0.5) finishScratch();
  }
  function finishScratch() {
    scratchDone = true; drawing = false;
    c.style.opacity = '0'; c.style.pointerEvents = 'none';
    haptic(30);
    const b = wrap.getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height / 2, 90);
    setTimeout(() => { $('#scratchNext').classList.add('in'); }, 600);
  }
}

/* ---------- FINAŁ ---------- */
function playFinal(returning) {
  state.done = true; save();
  const f = $('.final');
  f.classList.toggle('is-reserved', !!state.reserved);
  f.classList.remove('play'); f.offsetWidth; f.classList.add('play');
  setTimeout(() => {
    const r = $('#ticket').getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + 40, returning ? 50 : 140);
    haptic(25);
  }, returning ? 900 : 1600);
}
const HOLD = 1400;
const rb = $('#reserve');
let hold = null;
function holdEnd(cancelled) {
  if (!hold) return;
  cancelAnimationFrame(hold.raf);
  const short = performance.now() - hold.t0 < 350;
  hold = null; rb.classList.remove('holding');
  if (cancelled) { rb.style.setProperty('--p', 0); if (short) toast('Przytrzymaj dłużej, podpis buziakiem trwa chwilę 😘'); }
}
rb.addEventListener('pointerdown', e => {
  if (state.reserved || hold) return;
  e.preventDefault();
  hold = { t0: performance.now(), last: 0 }; rb.classList.add('holding');
  const tick = now => {
    if (!hold) return;
    const p = Math.min(1, (now - hold.t0) / HOLD);
    rb.style.setProperty('--p', p.toFixed(3));
    const st = Math.floor(p * 7); if (st > hold.last) { hold.last = st; haptic(6 + st * 2); }
    if (p >= 1) { holdEnd(false); reserve(); return; }
    hold.raf = requestAnimationFrame(tick);
  };
  hold.raf = requestAnimationFrame(tick);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => rb.addEventListener(t, () => holdEnd(true)));
rb.addEventListener('contextmenu', e => e.preventDefault());
rb.addEventListener('click', e => { if (e.detail === 0) reserve(); });   // klawiatura
function reserve() {
  if (state.reserved) return;
  state.reserved = true; save(); haptic(30);
  const f = $('.final'), r = $('#reserve').getBoundingClientRect();
  f.classList.add('is-reserved');                       // bilet się rozwija, reszta wjeżdża
  burst(r.left + r.width / 2, r.top, 160, true);
  setTimeout(() => {                                     // pieczątka spada
    const t = $('#ticket').getBoundingClientRect();
    burst(t.right - 50, t.top + 150, 40); haptic(35);
  }, 800);
  setTimeout(() => {                                     // buziak ląduje na bilecie
    const k = $('.kiss').getBoundingClientRect();
    burst(k.left + k.width / 2, k.top + k.height / 2, 30, true); haptic(25);
  }, 1350);
}

/* ---------- ODLICZANIE ---------- */
const TRIP = new Date(2026, 11, 17, 7, 0, 0), BACK = new Date(2026, 11, 20, 23, 59, 59);
const pad2 = n => String(n).padStart(2, '0');
function countdown() {
  const el = $('#countdown'), now = new Date(), ms = TRIP - now;
  if (now > BACK) el.innerHTML = 'Było cudownie. Powtórzymy? ❤︎';
  else if (ms <= 0) el.innerHTML = 'To już! Wsiadaj, jedziemy 🚗';
  else {
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    el.innerHTML = `<span>do wyjazdu</span><b>${d}</b> dni <b>${pad2(h)}</b> godz <b>${pad2(m)}</b> min <b>${pad2(s % 60)}</b> s`;
  }
}
countdown(); setInterval(countdown, 1000);

/* ---------- BILET: lekkie przechylenie pod palcem ---------- */
const tk = $('#ticket');
tk.addEventListener('pointermove', e => {
  const r = tk.getBoundingClientRect();
  tk.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg');
  tk.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 8 + 'deg');
  tk.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
});
['pointerleave', 'pointerup', 'pointercancel'].forEach(t => tk.addEventListener(t, () => {
  tk.style.setProperty('--rx', '0deg'); tk.style.setProperty('--ry', '0deg'); tk.style.removeProperty('--gx');
}));

/* ---------- ŚNIEG ---------- */
const snow = $('#snow'), sctx = snow.getContext('2d');
let flakes = [], SW = 0, SH = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function sizeSnow() {
  const r = app.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  SW = r.width; SH = r.height; snow.width = SW * dpr; snow.height = SH * dpr;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.round(SW * SH / (reduce ? 30000 : 8000));
  flakes = Array.from({ length: n }, () => mkFlake(true));
}
function mkFlake(anyY) {
  return { x: Math.random() * SW, y: anyY ? Math.random() * SH : -6, r: Math.random() * 2.2 + .6,
    v: Math.random() * .6 + .25, s: Math.random() * 2 * Math.PI, a: Math.random() * .5 + .35 };
}
let hotSnow = false;
new MutationObserver(() => { hotSnow = app.classList.contains('hot'); }).observe(app, { attributes: true, attributeFilter: ['class'] });
function snowLoop() {
  sctx.clearRect(0, 0, SW, SH);
  for (const f of flakes) {
    f.y += f.v * (reduce ? .3 : 1); f.s += .012; f.x += Math.sin(f.s) * .35;
    if (f.y > SH + 6) Object.assign(f, mkFlake(false));
    sctx.globalAlpha = f.a; sctx.fillStyle = hotSnow ? '#ff7d93' : '#f8d9cc';
    sctx.beginPath(); sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); sctx.fill();
  }
  requestAnimationFrame(snowLoop);
}
addEventListener('resize', sizeSnow);
sizeSnow(); requestAnimationFrame(snowLoop);

/* ---------- KONFETTI ---------- */
const cf = $('#confetti'), cctx = cf.getContext('2d');
let parts = [], cfRunning = false;
const COLORS = ['#e8b4a0', '#d4153b', '#f5e1d8', '#f2c9b6', '#7a1430', '#ffffff'];
function sizeCf() { const d = Math.min(devicePixelRatio || 1, 2); cf.width = innerWidth * d; cf.height = innerHeight * d; cctx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', sizeCf); sizeCf();
function burst(x, y, n = 80, hearts = false) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2, sp = Math.random() * 7 + 3;
    parts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 5, g: .22, rot: Math.random() * 6, vr: (Math.random() - .5) * .35,
      w: Math.random() * 7 + 5, h: Math.random() * 4 + 3, c: COLORS[i % COLORS.length], life: 0, max: 110 + Math.random() * 60,
      heart: hearts && Math.random() < .35 });
  }
  if (!cfRunning) { cfRunning = true; requestAnimationFrame(cfLoop); }
}
function cfLoop() {
  cctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life < p.max && p.y < innerHeight + 40);
  for (const p of parts) {
    p.life++; p.vy += p.g; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    cctx.save(); cctx.globalAlpha = Math.max(0, 1 - p.life / p.max); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
    if (p.heart) { cctx.fillStyle = p.c === '#ffffff' || p.c === '#f5e1d8' ? '#d4153b' : p.c; cctx.font = '18px Georgia, serif'; cctx.fillText('\u2764\uFE0E', -8, 6); }
    else { cctx.fillStyle = p.c; cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
    cctx.restore();
  }
  if (parts.length) requestAnimationFrame(cfLoop); else { cfRunning = false; cctx.clearRect(0, 0, innerWidth, innerHeight); }
}

app.addEventListener('scroll', () => { if (app.scrollTop) app.scrollTop = 0; });
/* ---------- DOPASOWANIE DO EKRANU (bez scrolla) ---------- */
function fitStep(st) {
  const cs = getComputedStyle(st);
  const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  let z = 1;
  st.style.setProperty('--z', 1);
  for (let k = 0; k < 4; k++) {
    if (st.scrollHeight - st.clientHeight <= 1) break;
    z = Math.max(.6, z * (st.clientHeight - pad) / (st.scrollHeight - pad) - .01);
    st.style.setProperty('--z', z.toFixed(3));
  }
}
function fitAll() {
  steps().forEach(st => {
    if (st.classList.contains('final')) {
      // mierzymy niewidoczną kopię finału w stanie „po rezerwacji” (wtedy jest najwyższy)
      const c = st.cloneNode(true);
      c.removeAttribute('data-step');
      c.classList.add('measuring', 'is-reserved', 'active');
      c.style.visibility = 'hidden'; c.style.pointerEvents = 'none';
      c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      app.appendChild(c);
      fitStep(c);
      st.style.setProperty('--z', c.style.getPropertyValue('--z') || 1);
      c.remove();
    } else fitStep(st);
  });
}
let fitT;
addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fitAll, 120); });
fitAll();
document.fonts && document.fonts.ready.then(fitAll);

/* ---------- START ---------- */
if (state.done) go('final', true);
else go('envelope', true);
})();
