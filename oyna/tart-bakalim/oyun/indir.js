// Buyuk dosyayi 1 MB'lik parcalar halinde bes ayri baglantidan indirir ve saklar. Yurt disi tek baglanti yavas (0,55 MB/sn), besi 2,66.
// Tarayici ayni adrese kimlikli ve kimliksiz iki baglanti acar; yalitilmis cerceve ve GitHub'in ham dosya adresi otekileri verir.
// Calismayan kaynak birakilir, parcasini otekiler alir. L: {y: parca klasoru, h: surum, n: adet, b: bayt}
window.INDIR=async(L,ilerle)=>{
 const anahtar=new URL(L.y+L.h,location.href).href;let k=null;
 try{k=await caches.open('demo-parca');const r=await k.match(anahtar);if(r){const b=await r.arrayBuffer();if(b.byteLength===L.b){ilerle(L.b);return b}}}catch{}
 const P=1<<20,B=new Uint8Array(L.b),ad=i=>L.y+L.h+'-'+String(i).padStart(2,'0')+'.bin',boy=i=>Math.min(P,L.b-i*P);
 const ev=i=>new URL(ad(i),location.href).href,ham=i=>'https://raw.githubusercontent.com/newworldynd-sys/parazit/main'+new URL(ad(i),location.href).pathname;
 const al=(u,c)=>fetch(u,{credentials:c,signal:AbortSignal.timeout(90000)}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()});
 const cer=document.createElement('iframe'),bek={};let no=0;cer.sandbox='allow-scripts';cer.style.display='none';
 cer.srcdoc='<script>onmessage=async e=>{const[u,i]=e.data;try{const r=await fetch(u,{credentials:"omit"});if(!r.ok)throw 0;const v=await r.arrayBuffer();parent.postMessage([i,v],"*",[v])}catch{parent.postMessage([i,null],"*")}}<\/script>';
 const dinle=e=>{if(e.source===cer.contentWindow){bek[e.data[0]]?.(e.data[1]);delete bek[e.data[0]]}};addEventListener('message',dinle);
 const acik=new Promise(r=>{cer.onload=r});document.body.append(cer);
 const cf=async u=>{await acik;return new Promise((r,x)=>{const i=++no,z=setTimeout(()=>x(Error('süre')),90000);bek[i]=v=>{clearTimeout(z);v?r(v):x(Error('çerçeve'))};cer.contentWindow.postMessage([u,i],'*')})};
 const K=[[i=>al(ev(i),'same-origin'),1],[i=>al(ev(i),'omit'),1],[i=>cf(ev(i)),0],[i=>al(ham(i),'omit'),0],[i=>cf(ham(i)),0]];
 const durum=Array(L.n).fill(0),yolda=Array(L.n).fill(0);let inen=0,kalan=L.n;const say=window.INSAY=window.INSAY||[0,0,0,0,0];   // durum: 1 indi
 const isci=async s=>{let kotu=0;while(kalan){
   let i=durum.findIndex((d,j)=>!d&&!yolda[j]);if(i<0)i=durum.findIndex((d,j)=>!d&&yolda[j]<2);   // sonda kalan yavas parca ikinci kez istenir
   if(i<0){await new Promise(r=>setTimeout(r,150));continue}
   yolda[i]++;
   try{const v=new Uint8Array(await K[s][0](i));if(v.length!==boy(i))throw Error('eksik parça');kotu=0;if(!durum[i]){durum[i]=1;B.set(v,i*P);inen+=v.length;kalan--;say[s]++;ilerle(inen)}}
   catch(e){if(++kotu>(K[s][1]?5:1)){if(K[s][1])throw e;return}await new Promise(r=>setTimeout(r,400*2**kotu))}
   finally{yolda[i]--}}};
 // ilk iki kaynak evin kendisi: ikisi de tukenirse indirme basarisiz sayilir
 await new Promise((tamam,hata)=>{let ev2=4;for(const s of[0,1,0,1])isci(s).then(tamam,e=>{if(!--ev2)hata(e)});for(const s of[2,3,4,2,3,4])isci(s).then(()=>{if(!kalan)tamam()},()=>{})});
 removeEventListener('message',dinle);cer.remove();
 if(k)(async()=>{for(const q of await k.keys())if(q.url.startsWith(new URL(L.y,location.href).href)&&q.url!==anahtar)await k.delete(q);await k.put(anahtar,new Response(B.slice(0)))})().catch(()=>{});
 return B.buffer};
// Motoru da parcalardan verir: Godot'nun index.wasm istegi yakalanir
window.INMOTOR=(L,ilerle)=>{const f=window.fetch;if(!window.DecompressionStream)return;
 window.fetch=(u,o)=>{if(!/index\.wasm/.test(u.url||u))return f(u,o);window.fetch=f;
  return INDIR(L,ilerle).then(b=>new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':'application/wasm'}}),()=>f(u,o))}};
