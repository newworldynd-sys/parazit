/* Sayfa ↔ sahne bağı: bölüm görünürlüğü, beden etiketleri, Kabuk Emri, video, büyük kare. */
import { sahneKur } from './sahne.js?v=20261222b';

const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
const kok = document.documentElement;

/* ---------- üst çubuk: hero'dan çıkınca opak ---------- */
const cubuk = () => document.body.classList.toggle('kaydi', scrollY > 40);
addEventListener('scroll', cubuk, { passive: true }); cubuk();

/* ---------- video (tıklanana kadar YouTube'a istek yok) ---------- */
$$('.video-kutu').forEach(k => k.addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/Xdeb_gDD3Rw?autoplay=1&rel=0'; f.title = k.dataset.baslik;
  f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture; web-share'; f.allowFullscreen = true;
  const kap = document.createElement('div'); kap.className = 'video-kutu acik'; kap.append(f); k.replaceWith(kap);
}));

/* ---------- oyun içi döngü: yalnız görünürken oynar ---------- */
const dongu = $('#dongu');
if (dongu) {
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (azHareket || !('IntersectionObserver' in window)) dongu.controls = true;
  else {
    let elle = false;                             // ziyaretçi durdurduysa kendiliğinden başlamaz
    new IntersectionObserver(([g]) => { if (g.isIntersecting && !elle) dongu.play().catch(() => { dongu.controls = true; }); else if (!g.isIntersecting) dongu.pause(); }, { threshold: .35 }).observe(dongu);
    dongu.addEventListener('click', () => { elle = !dongu.paused; dongu.paused ? dongu.play() : dongu.pause(); });
    dongu.tabIndex = 0; dongu.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); dongu.click(); } });
  }
}

/* ---------- ses: varsayılan kapalı, dosyalar ancak açılınca iner ---------- */
const sesDugme = $('#ses');
const ses = { ctx: null, tampon: {}, acik: false };
const sesYol = ad => new URL(`../ses/${ad}.mp3`, import.meta.url);
async function sesAc(ac) {
  if (ac && !ses.ctx) {
    ses.ctx = new (window.AudioContext || window.webkitAudioContext)(); ses.ana = ses.ctx.createGain(); ses.ana.gain.value = 0; ses.ana.connect(ses.ctx.destination);
    await Promise.all(['koridor', 'sicra', 'varis', 'ret'].map(async k => { try { ses.tampon[k] = await ses.ctx.decodeAudioData(await (await fetch(sesYol(k))).arrayBuffer()); } catch (e) { console.warn('ses:', k, e.message); } }));
    if (ses.tampon.koridor) { const b = ses.tampon.koridor, k = cal('koridor', .2, true); k.loop = true; k.loopStart = .06; k.loopEnd = b.duration - .06; }
  }
  ses.acik = ac; if (!ses.ctx) return;
  if (ac) await ses.ctx.resume(); sesDuzey();
}
function sesDuzey() { if (ses.ctx) ses.ana.gain.setTargetAtTime(ses.acik && !document.hidden ? 1 : 0, ses.ctx.currentTime, .25); }
function cal(ad, guc, zorla) {
  const b = ses.tampon[ad]; if (!b || !(ses.acik || zorla)) return null;
  const k = ses.ctx.createBufferSource(), g = ses.ctx.createGain(); k.buffer = b; g.gain.value = guc; k.connect(g).connect(ses.ana); k.start(); return k;
}
/* gövde düşüşü / patlama: üretilen alçak vuruş + süzülmüş gürültü */
function vurus(guc, sure, frek) {
  if (!ses.acik) return; const c = ses.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(frek, t); o.frequency.exponentialRampToValueAtTime(28, t + sure); g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(.001, t + sure); o.connect(g).connect(ses.ana); o.start(t); o.stop(t + sure);
  const n = c.createBuffer(1, c.sampleRate * sure, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5);
  const k = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createGain(); f.type = 'lowpass'; f.frequency.value = frek * 6; h.gain.value = guc * .8; k.buffer = n; k.connect(f).connect(h).connect(ses.ana); k.start(t);
}
const SES_OLAY = { sicra: () => cal('sicra', .5), gir: () => cal('varis', .45), ret: () => cal('ret', .5), dus: () => vurus(.7, .38, 95), patla: () => vurus(1, 1.5, 130) };
sesDugme?.addEventListener('click', async () => { const a = !ses.acik; sesDugme.setAttribute('aria-pressed', a); sesDugme.textContent = a ? sesDugme.dataset.kapa : sesDugme.dataset.ac; await sesAc(a); });
document.addEventListener('visibilitychange', sesDuzey);

/* ---------- büyük kare ---------- */
const buyuk = $('#buyuk');
if (buyuk && buyuk.showModal) {
  const kareler = $$('.oyun-kare button'); let no = 0;
  const goster = i => { no = (i + kareler.length) % kareler.length; const g = $('img', kareler[no]); $('img', buyuk).src = g.src; $('img', buyuk).alt = g.alt; $('p', buyuk).innerHTML = $('figcaption', kareler[no].closest('figure')).innerHTML; };
  kareler.forEach((b, i) => b.addEventListener('click', () => { goster(i); buyuk.showModal(); }));
  buyuk.addEventListener('click', e => { const y = e.target.closest('[data-yon]'); if (y) goster(no + +y.dataset.yon); else if (e.target.closest('[data-kapat]') || e.target === buyuk) buyuk.close(); });
  buyuk.addEventListener('keydown', e => { if (e.key === 'ArrowRight') goster(no + 1); if (e.key === 'ArrowLeft') goster(no - 1); });
}

/* ---------- sahne ---------- */
const etiketler = new Map($$('#etiketler button').map(b => [b.dataset.beden, b]));
const satir = $('#sahne-satir'), yeniden = $('#sahne-yeniden'), emirler = $$('#emirler button');
let kuruluyor = false, aktif = null, kabuk = 0, emirSaat = 0;
const Z = sahneKur((olay, ad) => {
  if (olay === 'kare') return etiketYerlestir();
  if (!Z || !kuruluyor) SES_OLAY[olay]?.();
  if (aktif?.dataset.sahne !== 'ana') return;
  if (olay === 'sicra' && Z.S.konak) { kabuk++; Z.S.acildi = true; }
  if (olay === 'gir' || olay === 'sicra') yaz();
  if (olay === 'ret') satir.textContent = satir.dataset.ret;
});

function yaz() {
  if (!satir) return; const kalan = Z.INSAN.filter(k => Z.B[k].durum === 'canli' && k !== Z.S.konak).length;
  satir.textContent = kabuk === 0 ? satir.dataset.ilk : kalan === 0 ? satir.dataset.son : satir.dataset.kabuk.replace('#', kabuk);
  yeniden.hidden = kabuk === 0;
}
function etiketYerlestir() {
  const ana = aktif?.dataset.sahne === 'ana';
  for (const [k, e] of etiketler) {
    const b = Z.B[k], gor = ana && b.hazir && b.dog >= 1 && b.durum === 'canli' && k !== Z.S.konak && !Z.S.akim;
    const p = gor && Z.ekran(b.bas());
    if (!p || p[0] < 30 || p[0] > innerWidth - 30 || p[1] < 60) { e.style.visibility = 'hidden'; continue; }
    e.style.visibility = 'visible'; e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`;
    e.classList.toggle('odakta', Z.S.hedef === k);
  }
}

if (!Z) kok.classList.add('sahne-yok'), sesDugme?.remove();
else {
  const kur0 = Z.kur; Z.kur = k => { kuruluyor = true; kur0(k); kuruluyor = false; };   // sahne kurulurken ses çalmaz
  const bolumler = $$('[data-sahne]');
  const olc = () => {
    const H = innerHeight; let iyi = null, alan = 0;
    for (const b of bolumler) { const r = b.getBoundingClientRect(), g = Math.min(H, r.bottom) - Math.max(0, r.top); if (g > alan) { alan = g; iyi = b; } }
    if (!iyi || alan < 8 || document.hidden) { Z.dur(); return; }
    if (iyi !== aktif) {
      aktif = iyi; kabuk = 0; clearTimeout(emirSaat); emirler.forEach(b => { b.disabled = false; b.removeAttribute('aria-pressed'); }); Z.kur(iyi.dataset.sahne); if (iyi.dataset.sahne === 'ana') yaz();
    }
    const r = iyi.getBoundingClientRect(); Z.S.ilerleme = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - H)));
    if (iyi.dataset.sahne === 'nasil') {
      let a = -1; $$('[data-adim]', iyi).forEach((k, i) => { if (k.getBoundingClientRect().top < H * .62) a = i; });
      Z.adimAt(a); $$('[data-adim]', iyi).forEach((k, i) => k.classList.toggle('etkin', i === a));
    }
    Z.basla();
  };
  addEventListener('scroll', olc, { passive: true }); addEventListener('resize', olc); document.addEventListener('visibilitychange', olc);
  Z.yukleme.then(olc, e => { console.warn('sahne:', e); kok.classList.add('sahne-yok'); Z.dur(); });
  olc();

  /* işaretçi: üstüne gelince akım uzanır, tıklayınca sıçrar */
  addEventListener('pointermove', e => {
    Z.S.fare = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1];
    if (e.pointerType === 'touch' || aktif?.dataset.sahne !== 'ana') return;
    const et = e.target.closest?.('#etiketler button'); const ust = et || e.target.closest?.('.hero');
    Z.S.hedef = et ? et.dataset.beden : ust && !e.target.closest('a,h1,.site-header') ? Z.sec(e.clientX, e.clientY) : null;
    $('.hero').style.cursor = Z.S.hedef ? 'pointer' : '';
  }, { passive: true });
  $('.hero')?.addEventListener('click', e => { if (e.target.closest('a,button')) return; const k = Z.sec(e.clientX, e.clientY); if (k) Z.sicra(k); });
  for (const [k, e] of etiketler) {
    e.addEventListener('click', () => { Z.sicra(k); if (document.activeElement === e) yeniden.focus({ preventScroll: true }); });
    e.addEventListener('focus', () => Z.S.hedef = k); e.addEventListener('blur', () => Z.S.hedef = null);
  }
  yeniden?.addEventListener('click', () => { kabuk = 0; Z.kur('ana'); yaz(); });

  /* Kabuk Emri: zırhlı terk edilir, seçilen son emri uygular; sonra sahne başa döner */
  emirler.forEach(b => b.addEventListener('click', () => {
    const uygula = () => { if (!Z.sicra('hemsire', b.dataset.emir)) return; emirler.forEach(x => { x.disabled = true; x.setAttribute('aria-pressed', x === b); }); emirSaat = setTimeout(() => { if (aktif?.dataset.sahne !== 'emir') return; Z.kur('emir'); emirler.forEach(x => { x.disabled = false; x.removeAttribute('aria-pressed'); }); }, b.dataset.emir === 'cildir' ? 8200 : 5600); };
    uygula();
  }));
  if (location.hash === '#olcum') window.__Z = Z;
}
