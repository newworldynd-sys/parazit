/* Stüdyo ana sayfası: açılış panoları ve Parazit videosu. */
const panolar = [...document.querySelectorAll('.panolar li')];
const ac = p => panolar.forEach(k => k.classList.toggle('acik', k === p));
for (const p of panolar) {
  const a = p.querySelector('a');
  p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ac(p); });
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) ac(p); });
  // Dokunmatikte ilk dokunuş panoyu açar, ikincisi oyuna götürür.
  a.addEventListener('click', e => { if (!p.classList.contains('acik')) { e.preventDefault(); ac(p); } });
}

/* Video yalnız görünürken iner ve oynar; az hareket ya da veri tasarrufu açıksa kapak karesi kalır. */
const video = document.querySelector('.sahne video');
if (video && !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) {
  new IntersectionObserver(([g]) => { if (g.isIntersecting) video.play().catch(() => {}); else video.pause(); }, { threshold: .15 }).observe(video);
}

/* Eski ana sayfanın bölüm bağlantıları (#video, #hikaye…) artık Parazit sayfasında. */
if (/^#(video|oyun|nasil|kabukemri|hikaye|oyunici|durum|perde|haber|iletisim|game|story|ingame|contact)$/.test(location.hash)) location.replace(document.body.dataset.parazit + location.hash);
