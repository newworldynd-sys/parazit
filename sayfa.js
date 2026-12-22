/* Ana sayfa: arka plan videoları, bölüm adımları, video, büyük kare. */
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];

/* ---------- üst çubuk: açılıştan çıkınca opak ---------- */
const cubuk = () => document.body.classList.toggle('kaydi', scrollY > 40);
addEventListener('scroll', cubuk, { passive: true }); cubuk();

/* ---------- video (tıklanana kadar YouTube'a istek yok) ---------- */
$$('.video-kutu').forEach(k => k.addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/Xdeb_gDD3Rw?autoplay=1&rel=0'; f.title = k.dataset.baslik;
  f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture; web-share'; f.allowFullscreen = true;
  const kap = document.createElement('div'); kap.className = 'video-kutu acik'; kap.append(f); k.replaceWith(kap);
}));

/* ---------- arka plan videoları: yalnız görünen bölümünki iner ve oynar ---------- */
const arka = $$('.arka video'), dugme = $('#arka-dugme'), azHareket = matchMedia('(prefers-reduced-motion: reduce)');
const acilis = $('.hero .arka video'), dar = matchMedia('(max-width: 47.5rem)');
let acik = !azHareket.matches && !navigator.connection?.saveData;
const kaynak = () => { const v = dar.matches ? 'dik' : 'yatay'; if (acilis.dataset.secili === v) return; acilis.dataset.secili = v; acilis.poster = acilis.dataset[v] + '.jpg?v=2'; acilis.src = acilis.dataset[v] + '.mp4?v=2'; };
function oynat() {
  for (const v of arka) {
    const r = v.closest('section').getBoundingClientRect(), gor = r.top < innerHeight * .9 && r.bottom > innerHeight * .1 && !document.hidden;
    const adim = v.dataset.adimVideo, sira = adim === undefined || v.classList.contains('acik');
    if (acik && gor && sira) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }
}
const adimlar = $$('[data-adim]'), adimVideo = $$('[data-adim-video]');
function adimSec() {
  let a = 0; adimlar.forEach((k, i) => { if (k.getBoundingClientRect().top < innerHeight * .62) a = i; });
  adimlar.forEach((k, i) => k.classList.toggle('etkin', i === a)); adimVideo.forEach((v, i) => v.classList.toggle('acik', i === a));
}
const yenile = () => { adimSec(); oynat(); };
const yaz = () => { dugme.textContent = acik ? dugme.dataset.dur : dugme.dataset.oynat; };
dugme.addEventListener('click', () => { acik = !acik; yaz(); oynat(); });
azHareket.addEventListener?.('change', () => { acik = !azHareket.matches; yaz(); oynat(); });
dar.addEventListener?.('change', () => { kaynak(); oynat(); });
addEventListener('scroll', yenile, { passive: true }); addEventListener('resize', yenile); document.addEventListener('visibilitychange', oynat);
dugme.hidden = false; kaynak(); yaz(); yenile();

/* ---------- büyük kare ---------- */
const buyuk = $('#buyuk');
if (buyuk && buyuk.showModal) {
  const kareler = $$('.oyun-kare button'); let no = 0;
  const goster = i => { no = (i + kareler.length) % kareler.length; const g = $('img', kareler[no]); $('img', buyuk).src = g.src; $('img', buyuk).alt = g.alt; $('p', buyuk).innerHTML = $('figcaption', kareler[no].closest('figure')).innerHTML; };
  kareler.forEach((b, i) => b.addEventListener('click', () => { goster(i); buyuk.showModal(); }));
  buyuk.addEventListener('click', e => { const y = e.target.closest('[data-yon]'); if (y) goster(no + +y.dataset.yon); else if (e.target.closest('[data-kapat]') || e.target === buyuk) buyuk.close(); });
  buyuk.addEventListener('keydown', e => { if (e.key === 'ArrowRight') goster(no + 1); if (e.key === 'ArrowLeft') goster(no - 1); });
}
