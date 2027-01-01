// Golgelendiricileri oyun baslamadan topluca derler, hazir programi motora verir; eslesmeyen normal yoldan derlenir.
window.ISIT=async(c,D)=>{
 // D: satirlar + kaynaklar (satir sirasi) + programlar
 const Q=D.k.map(k=>k.map(i=>D.s[i]).join('\n')),K=D.p.map(p=>({s:p[0].map(([y,i])=>[y,Q[i]]),a:p[1],t:p[2]||undefined}));
 const t=performance.now(),g=c.getContext('webgl2',{alpha:true,depth:true,stencil:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false});
 if(!g)return;for(const e of g.getSupportedExtensions())g.getExtension(e);
 const x=g.getExtension('KHR_parallel_shader_compile'),say={bulunan:0,yok:0};window.ISAY=say;{const e=g.getExtension('WEBGL_debug_renderer_info');window.ISGPU=(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'')+(x?'':' (toplu derleme yok)')}
 const sh=new Map,hazir=new Map,an=(s,a,v)=>s.map(h=>h.join('\u0001')).sort().join('\u0002')+JSON.stringify(a)+JSON.stringify(v||0);
 const L=K.map(k=>{const p=g.createProgram();for(const[y,s]of k.s){const q=y+s;let h=sh.get(q);if(!h){h=g.createShader(y);g.shaderSource(h,s);g.compileShader(h);sh.set(q,h)}g.attachShader(p,h)}
  for(const[i,n]of k.a)g.bindAttribLocation(p,i,n);if(k.t)g.transformFeedbackVaryings(p,...k.t);g.linkProgram(p);hazir.set(an(k.s,k.a,k.t),p);return p});
 // Biten program bekletilir; 60 sn hic ilerlemezse birakilir (yavas telefonda yarida kesmek ayni isi ikinci kez derletiyordu).
 const dur=b=>window.ISDUR&&window.ISDUR(b,L.length),uyu=m=>new Promise(r=>setTimeout(r,m));
 if(x)for(let son=-1,an0=t;;){const b=L.filter(p=>g.getProgramParameter(p,x.COMPLETION_STATUS_KHR)).length,n=performance.now();if(b!==son){son=b;an0=n;dur(b)}if(b===L.length||n-an0>60000)break;await uyu(100)}
 else for(let i=0;i<L.length;i++){g.getProgramParameter(L[i],g.LINK_STATUS);if(i%4===3){dur(i+1);await uyu(0)}}
 for(const[k,p]of hazir)if(x&&!g.getProgramParameter(p,x.COMPLETION_STATUS_KHR)||!g.getProgramParameter(p,g.LINK_STATUS))hazir.delete(k);
 window.ISURE=[L.length,hazir.size,Math.round(performance.now()-t)];
 const S=new WeakMap,P=new WeakMap,M=new WeakMap,o={};for(const k in g)if(typeof g[k]==='function')o[k]=g[k].bind(g);
 const derle=h=>{const s=S.get(h);if(s&&!s.d){s.d=1;o.compileShader(h)}},pr=p=>{if(!P.has(p))P.set(p,{h:[],a:[]});return P.get(p)};
 g.shaderSource=(h,s)=>{S.set(h,{y:o.getShaderParameter(h,g.SHADER_TYPE),s});o.shaderSource(h,s)};
 g.compileShader=h=>{const s=S.get(h);if(!s||!sh.has(s.y+s.s)){if(s)s.d=1;o.compileShader(h)}};
 g.getShaderParameter=(h,q)=>{const s=S.get(h);return q===g.COMPILE_STATUS&&s&&!s.d?true:o.getShaderParameter(h,q)};
 g.getShaderInfoLog=h=>{const s=S.get(h);return s&&!s.d?'':o.getShaderInfoLog(h)};
 g.attachShader=(p,h)=>{pr(p).h.push(h);o.attachShader(p,h)};
 g.bindAttribLocation=(p,i,n)=>{pr(p).a.push([i,n]);o.bindAttribLocation(p,i,n)};
 g.transformFeedbackVaryings=(p,v,m)=>{pr(p).t=[v,m];o.transformFeedbackVaryings(p,v,m)};
 g.linkProgram=p=>{const r=pr(p),k=an(r.h.map(h=>{const s=S.get(h);return[s.y,s.s]}),r.a,r.t),q=hazir.get(k);if(q){hazir.delete(k);M.set(p,q);say.bulunan++}else{say.yok++;r.h.forEach(derle);o.linkProgram(p)}};
 for(const k of ['useProgram','getProgramParameter','getProgramInfoLog','getUniformLocation','getUniformBlockIndex','uniformBlockBinding','getActiveUniform','getActiveAttrib','getAttribLocation','getActiveUniforms','getUniformIndices','getActiveUniformBlockParameter','getActiveUniformBlockName','getFragDataLocation','getTransformFeedbackVarying','validateProgram','deleteProgram'])
  g[k]=(p,...a)=>o[k](p&&M.get(p)||p,...a);
};
