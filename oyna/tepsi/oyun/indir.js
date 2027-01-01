// Buyuk dosyayi parca parca, iki ayri baglantidan indirir (tarayici tek baglantida kaliyordu: 6 MB 8,7 sn yerine 5,5 sn) ve saklar:
// ikinci acilista hic inmez. Parca veremeyen sunucuda tek parca iner.
window.INDIR=async(u,boy,ilerle)=>{
 const AD='demo-'+location.pathname;let k=null;
 try{k=await caches.open(AD);const r=await k.match(u);if(r){const b=await r.arrayBuffer();if(b.byteLength===boy){ilerle(boy);return b}}}catch{}
 const P=1<<20,n=Math.ceil(boy/P),B=new Uint8Array(boy);let sira=0,inen=0,tek=false;
 const al=async(i,c)=>{const a=i*P,b=Math.min(boy,a+P)-1;
  for(let d=0;;d++)try{const r=await fetch(u,{credentials:c,headers:{Range:`bytes=${a}-${b}`}});
   if(r.status===200){tek=true;r.body?.cancel();return}
   if(r.status!==206)throw Error('HTTP '+r.status);
   const v=new Uint8Array(await r.arrayBuffer());if(v.length!==b-a+1)throw Error('eksik parça');
   B.set(v,a);inen+=v.length;ilerle(inen);return}catch(e){if(d>3)throw e;await new Promise(r=>setTimeout(r,500*2**d))}};
 const isci=async c=>{while(sira<n&&!tek)await al(sira++,c)};
 await Promise.all(['same-origin','omit','same-origin','omit','omit'].map(isci));
 let sonuc=B.buffer;
 if(tek){const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);sonuc=await r.arrayBuffer();ilerle(boy)}
 if(k)(async()=>{for(const q of await k.keys())await k.delete(q);await k.put(u,new Response(sonuc.slice(0)))})().catch(()=>{});
 return sonuc};
