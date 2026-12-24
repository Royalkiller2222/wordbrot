{
let tt;
const $ = i => document.getElementById(i), cv = $('view'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
// c: colour bands from far away to the edge (the first is the background). Dark palettes also set
// rim: the edge itself, glow: light around the edge, fill: inside the letters, ter: valley, plain and cliff in the tour
const PALS = [
  { name: 'Aurora', dark: 1, ink: '#e6f4ff', paper: '#10162e', pop: '#4fe3d2', fill: '#04060f', rim: '#d9fff6', glow: '#1fc9c4', ter: ['#5a4be0', '#0d1a40', '#4fe3d2'], c: ['#080d20', '#143a78', '#1fb3c9', '#c4fff2', '#6f63ff', '#22195c'] },
  { name: 'Glacier', dark: 1, ink: '#e8f6ff', paper: '#0d1c2b', pop: '#7cd3ff', fill: '#02080d', rim: '#f2fbff', glow: '#2f9de8', ter: ['#2f7fd6', '#0a2436', '#bfeaff'], c: ['#06121c', '#0f4a6b', '#46b8f5', '#eefaff', '#3a73d8', '#0b2444'] },
  { name: 'Ultraviolet', dark: 1, ink: '#f3ecff', paper: '#1b1236', pop: '#b9a0ff', fill: '#07030f', rim: '#f6e9ff', glow: '#7f4dff', ter: ['#8a5cff', '#1c1046', '#ff8adf'], c: ['#0e0820', '#3a1f94', '#9468ff', '#f1dfff', '#f065cf', '#38105e'] },
  { name: 'Tidepool', dark: 1, ink: '#e4fff5', paper: '#0a2024', pop: '#54efb6', fill: '#010b0b', rim: '#e9ffe4', glow: '#17c98f', ter: ['#168fb5', '#07302f', '#54efb6'], c: ['#041416', '#0a5a5c', '#2ddea6', '#e4ffdc', '#1d93bd', '#0a2f4c'] },
  { name: 'Nebula', dark: 1, ink: '#eef0ff', paper: '#141736', pop: '#ff8fdc', fill: '#04040f', rim: '#ffe6f8', glow: '#4a6bff', ter: ['#6d3ad8', '#101a4c', '#45c8ff'], c: ['#0a0b20', '#2a46b0', '#3cc2ff', '#ff86da', '#6d3ad8', '#161b50'] },
  { name: 'Guava', ink: '#2b1036', paper: '#fff6e6', pop: '#ffd23f', c: ['#ff6b5e', '#ffb088', '#fff3d6', '#36c5b5', '#13708f', '#f2417a'] },
  { name: 'Lagoon', ink: '#0b2545', paper: '#fdf9ec', pop: '#ffb703', c: ['#19b5c1', '#a9e8e4', '#fffbea', '#ffd166', '#f7855b', '#1c7fb0'] },
  { name: 'Riso', ink: '#16161d', paper: '#ffffff', pop: '#ffe800', c: ['#ffe800', '#ffffff', '#ff5fb7', '#0078ff', '#ffffff', '#ff7a45'] },
  { name: 'Harbour', ink: '#fff4dc', paper: '#0e2c4d', pop: '#ffb84d', c: ['#174a7c', '#0c2a4a', '#e4572e', '#ffb84d', '#2f9aa0', '#0f3963'] },
  { name: 'Marigold', ink: '#4a0d24', paper: '#fff8e1', pop: '#ff9d5c', c: ['#ffc531', '#fff0b8', '#ff7f3f', '#c4264e', '#ff9d9d', '#fff0b8'] },
];
const WORDS = ['HELLO', 'INFINITY', 'WOW', 'CHAOS', 'BOO!', 'DEEPER', 'PIZZA', 'ZOOM', 'MATHS', 'ODD', 'i²=-1', '🐙', '🦖', '🍄', '🐝', '♫', '&', '∞', 'YES & NO', 'BIG BANG', 'HI MUM'];
let S, maskNow, pal = 0, home, cx = 0n, cy = 0n, scale = 1, want = 1, anchor = null, morph = 1, morphing = 0, dive = null, julia = false, label = 'HELLO';

// what the forming sequence shows right now: outline, zeros, poles, height map, fractal, rounds of z²+k
const DONE = { trace: 0, zero: 0, pole: 0, line: 1, field: 0, frac: 1, iter: 400 }, V = { ...DONE };
let forming = 0, tour = -1, tw = null, rounds = 0;

// ---------- Three.js renderer ----------
let gl = null, rd = null;
try { rd = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); rd.autoClear = false; rd.setPixelRatio(1); gl = rd.getContext(); } catch { toast('This page needs WebGL 2 and Three.js, and one of them did not load.', 1e9); }
const VS = `in vec3 position;void main(){gl_Position=vec4(position.xy,0,1);}`;
const FS = `precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D uCells,uNear,uOrb;
uniform vec2 uRes,uC,uOrg,uOff;uniform float uScale,uG,uOut,uMorph,uMu;uniform ivec2 uN;
uniform int uDeep,uMax,uLen,uE0,uAA;uniform vec2 uH[25];uniform vec3 uPal[6],uInk;uniform vec3 uFit;
uniform float uField,uFrac,uBail;uniform vec3 uRim,uGlow,uTer[3];uniform float uNight;
out vec4 o;
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
vec2 dv(vec2 a,vec2 b){return vec2(dot(a,b),a.y*b.x-a.x*b.y)/max(dot(b,b),1e-30);}
float ex2(int e){return e<-126?0.:uintBitsToFloat(uint(min(e,127)+127)<<23);}
vec4 cell(int i){return texelFetch(uCells,ivec2(i&2047,i>>11),0);}
vec2 orb(int i){return texelFetch(uOrb,ivec2(i&1023,i>>10),0).rg;}
// k=f(c) and f'(c): a short power series for far charges, exact factors for near ones
void field(vec2 c,out vec2 k,out vec2 dk){
  vec2 q=(c-uOrg)/uG;ivec2 id=ivec2(floor(q));
  if(id.x<0||id.y<0||id.x>=uN.x||id.y>=uN.y){k=vec2(uOut,0);dk=vec2(0);return;}
  vec2 d=q-vec2(id)-.5;int b=(id.y*uN.x+id.x)*6;vec4 h=cell(b);
  vec2 P=vec2(0),Q=vec2(0);
  for(int j=5;j>=1;j--){vec4 t=cell(b+j);Q=mul(Q,d)+P;P=mul(P,d)+t.zw;Q=mul(Q,d)+P;P=mul(P,d)+t.xy;}
  Q=mul(Q,d)+P;P=mul(P,d)+h.zw;
  vec2 p=vec2(1,0);int s=int(h.x),e=s+int(h.y);
  for(int i=s;i<e;i++){vec3 t=texelFetch(uNear,ivec2(i&2047,i>>11),0).xyz;vec2 r=d-t.xy;float m=max(dot(r,r),1e-12);vec2 v=vec2(r.x,-r.y)/m;
    if(t.z>0.)p=mul(p,r);else p=mul(p,v);Q+=t.z*v;}
  k=mul(p,exp(min(P.x,40.))*vec2(cos(P.y),sin(P.y)));dk=mul(k,Q)/uG;
  vec2 a=min(q,vec2(uN)-q);float f=smoothstep(0.,4.,min(a.x,a.y));k=mix(vec2(uOut,0),k,f);dk*=f;
}
vec3 ramp(float t){t=fract(t)*6.;int i=int(t);float f=t-float(i);return mix(uPal[i%6],uPal[(i+1)%6],f*f*(3.-2.*f));}
// tour view: the size of f as height lines, its angle as spokes
vec4 terrain(vec2 uv){
  vec2 k,dk;field(uC+uv*uScale,k,dk);float l=log(max(length(k),1e-6)),g=length(dk)/max(length(k),1e-9)*uScale*2./uRes.y;
  vec3 c=mix(uTer[0],uTer[1],smoothstep(-2.4,1.9,l));float b=abs(fract(l*1.2)-.5)/max(g*1.2,1e-6),a=atan(k.y,k.x)*1.27324,w=abs(fract(a)-.5)/max(g*1.27324,1e-6);
  float on=smoothstep(1.55,1.2,abs(l+.35));c=mix(c,uTer[2],on*smoothstep(1.7,.6,b));return vec4(mix(c,mix(uInk,c,smoothstep(.2,1.3,w)),.35*on),.8*smoothstep(.4,1.9,l));
}
vec4 shade(vec2 uv){
  vec2 z=vec2(0),D=vec2(0);float r=0.,mz=1e9,ds=1.;int n=0;bool esc=false;
  if(uDeep==0){
    vec2 c=uC+uv*uScale,k,dk;field(c,k,dk);
    if(uMorph<1.){vec2 m=(c-uFit.xy)*uFit.z-vec2(.55,0);float w=uMorph*uMorph*uMorph;k=mix(m,k,w);dk=mix(vec2(uFit.z,0),dk,w);}
    dk*=uScale;if(!(dot(k,k)<1e12))k=vec2(1e6,0);
    for(n=0;n<uMax;n++){D=2.*mul(z,D)+dk;z=mul(z,z)+k;r=dot(z,z);mz=min(mz,r);if(r>uBail){esc=true;break;}}
  }else{
    // perturbation: follow a high-precision orbit, track only the scaled difference w*2^e
    vec2 u=uv+uOff,kk=vec2(0),kd=vec2(0);
    for(int j=24;j>=1;j--){kd=mul(kd,u)+kk;kk=mul(kk,u)+uH[j];}
    kd=mul(kd,u)+kk;kk=mul(kk,u);
    vec2 w=vec2(0),Z=vec2(0);int e=uE0,m=0;float s=ex2(e),kf=1.;
    for(n=0;n<uMax;n++){
      D=2.*mul(Z+s*w,D)+kd*kf;w=mul(2.*Z+s*w,w)+kk*kf;m++;
      Z=orb(m);vec2 d=s*w;z=Z+d;r=dot(z,z);mz=min(mz,r);
      if(r>1e8){esc=true;ds=s;break;}
      float az=max(abs(z.x),abs(z.y));
      if(m>=uLen-1||az<max(abs(d.x),abs(d.y))){int e2=int(floor(log2(max(az,1e-36))));D*=ex2(e-e2);e=e2;s=ex2(e);w=z/s;kf=ex2(uE0-e);m=0;Z=vec2(0);}
      else if(max(abs(w.x),abs(w.y))>1e6){w*=ex2(-20);D*=ex2(-20);e+=20;s=ex2(e);kf=ex2(uE0-e);}
    }
  }
  if(!esc)return vec4(mix(uInk,mix(uInk,uPal[4],.55),.42*pow(clamp(mz,0.,1.),.55)),0);
  float R=sqrt(r),mu=float(n)+1.-log2(log(R)/9.21034),l=length(D)*ds;
  float px=R*log(R)/max(l,1e-30)*uRes.y*.5;                       // distance to the set, in pixels
  float x=max(mu-uMu,0.);vec3 col=ramp(.27*log(1.+x*.55)+.0105*x);
  vec2 nrm=dv(z,D);nrm/=max(length(nrm),1e-20);
  float li=dot(nrm,vec2(-.6,.8)),near=1./(1.+px/(uRes.y*.07));
  col*=1.+near*.3*li;col+=near*.16*max(li,0.);
  float h=px/uRes.y,sp=1.-1./(1.+h*h*500.+h*5.);
  if(uNight>0.){                                                 // dark palettes: colour lives near the edge, open space falls to night
    col=mix(uPal[0],min(col,1.),.07+.8/(1.+h*h*420.+h*9.));
    col=1.-(1.-col)*(1.-uGlow*(.4/(1.+h*70.)+.14/(1.+h*12.)));
  }
  vec3 rim=uNight>0.?mix(ramp(.27*log(1.+x*.55)+.0105*x+.12),uRim,.2+.55*smoothstep(0.,.9,px)):uRim;
  return mix(vec4(rim,0),vec4(col,sp),smoothstep(0.,1.1,px));
}
void main(){
  vec4 c=vec4(0);for(int j=0;j<uAA;j++)for(int i=0;i<uAA;i++){vec2 q=gl_FragCoord.xy+(vec2(i,j)+.5)/float(uAA)-.5,uv=(2.*q-uRes)/uRes.y;
    vec4 s=vec4(uPal[0],1);if(uFrac<1.&&uField>0.)s=mix(s,terrain(uv),uField);if(uFrac>0.)s=mix(s,shade(uv),uFrac);c+=vec4(s.rgb*s.rgb,s.a);}
  c/=float(uAA*uAA);o=vec4(sqrt(c.rgb),c.a);}`;
const U = {}; let scene, copyScene, dotScene, nebScene, compScene, cam, low, hi, neb, shown, dots, traceDots;
const X = {}; for (const k of ['uTime', 'uZoom', 'uVel', 'uBeat', 'uAmt', 'uNight', 'uDpr', 'uRes', 'uPan', 'uPal', 'uGlow', 'uPop', 't', 'uNeb']) X[k] = { value: 0 };
const V2 = `uniform vec2 uC,uRes;uniform float uScale,uT,uSize;in vec3 position;out float vT;
void main(){vec2 p=(position.xy-uC)/uScale;gl_Position=vec4(p.x*uRes.y/uRes.x,p.y,0,1);vT=position.z;gl_PointSize=uSize;}`;
const F2 = `precision highp float;uniform float uT,uSize;uniform vec3 uA,uB;in float vT;out vec4 o;
void main(){if(vT>uT)discard;float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;o=vec4(r>.66?uB:uA,1);}`;
function initGL() {
  for (const k of ['uCells', 'uNear', 'uOrb', 'uRes', 'uC', 'uOrg', 'uOff', 'uScale', 'uG', 'uOut', 'uMorph', 'uMu', 'uN', 'uDeep', 'uMax', 'uLen', 'uE0', 'uAA', 'uH', 'uPal', 'uInk', 'uRim', 'uGlow', 'uTer', 'uNight', 'uFit', 'uField', 'uFrac', 'uBail']) U[k] = { value: null };
  Object.assign(U.uOff, { value: [0, 0] }); U.uH.value = new Float32Array(50); U.uLen.value = 1; U.uE0.value = 0; U.uBail.value = 1e8; U.uField.value = 0; U.uFrac.value = 1; U.uAA.value = 1;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const raw = (vertexShader, fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const full = m => { const o = new THREE.Mesh(tri, m), q = new THREE.Scene(); o.frustumCulled = false; q.add(o); return q; };
  cam = new THREE.Camera(); low = new THREE.WebGLRenderTarget(64, 64, { depthBuffer: false });
  hi = low.clone(); neb = low.clone(); X.uNeb.value = neb.texture; X.uRes.value = [1, 1]; X.uPan.value = [0, 0]; nebScene = full(raw(VS, NEBULA, X)); compScene = full(raw(VS, COMPOSITE, X));
  scene = full(raw(VS, FS, U)); copyScene = full(raw(VS, 'precision highp float;uniform sampler2D t;uniform vec2 r;out vec4 o;void main(){o=texture(t,gl_FragCoord.xy/r);}', { t: { value: low.texture }, r: { value: [1, 1] } }));
  dotScene = new THREE.Scene(); const mk = () => { const o = new THREE.Points(new THREE.BufferGeometry(), raw(V2, F2, { uC: U.uC, uScale: U.uScale, uRes: { value: [1, 1] }, uT: { value: 0 }, uSize: { value: 1 }, uA: { value: [1, 1, 1] }, uB: { value: [0, 0, 0] } })); o.frustumCulled = false; dotScene.add(o); return o; };
  traceDots = mk(); dots = [mk(), mk()];                                     // outline, zeros, poles
}
function upload(name, w, data, rg) {
  U[name].value?.dispose(); const t = new THREE.DataTexture(data, w, data.length / (rg ? 2 : 4) / w, rg ? THREE.RGFormat : THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; U[name].value = t;
}
const SET = (k, v) => { U[k].value = v; }, SETV = (k, ...v) => { U[k].value = v; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function shapeToGPU() {
  const g = S.grid; upload('uCells', g.TW, g.cells); upload('uNear', g.TW, g.near);
  U.uOrg.value = [g.gx, g.gy]; U.uG.value = g.g; U.uN.value = [g.nx, g.ny]; U.uOut.value = Math.exp(S.C); upload('uOrb', 1024, new Float32Array(2048), true);
  const set = (o, a) => { o.geometry.dispose(); o.geometry = new THREE.BufferGeometry(); o.geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(a), 3)); };
  set(traceDots, S.trace); [1, -1].forEach((sg, j) => { const a = []; for (let i = 0; i < S.n; i++) if (S.G[i] === sg) a.push(S.X[i], S.Y[i], i / S.n); set(dots[j], a); });
}
function setPal(i, keep) {
  if (!PALS[i]) i = 0; pal = i; const p = PALS[i], st = document.documentElement.style, fill = p.fill || p.ink;
  document.documentElement.dataset.mode = p.dark ? 'dark' : 'bright'; $('tc').content = p.c[0];
  for (const [k, v] of [['ink', p.ink], ['paper', p.paper], ['pop', p.pop], ['ground', p.c[0]]]) st.setProperty('--' + k, v);
  if (gl) {
    U.uPal.value = p.c.flatMap(rgb); U.uInk.value = rgb(fill); U.uRim.value = rgb(p.rim || p.ink); U.uGlow.value = rgb(p.glow || '#000000'); U.uNight.value = X.uNight.value = p.dark ? 1 : 0; X.uPal.value = U.uPal.value; X.uGlow.value = U.uGlow.value; X.uPop.value = rgb(p.pop); U.uTer.value = (p.ter || [p.c[4], p.c[2], p.c[5]]).flatMap(rgb);
    const I = rgb(fill), P = rgb(p.pop), W = rgb('#ffffff'), T = p.dark ? P : I;
    [[traceDots, T, T], [dots[0], W, I], [dots[1], p.dark ? P : I, p.dark ? I : P]].forEach(([o, a, b]) => { o.material.uniforms.uA.value = a; o.material.uniforms.uB.value = b; });
  }
  if (keep) try { localStorage.setItem('wordbrot-look', p.name); } catch {}
  document.querySelectorAll('.sw').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); lens(); dirty();
}

// ---------- text, emoji and shapes -> mask ----------
const FONT = "'Titan One',Rubik,'Arial Black',system-ui,sans-serif";
function textMask(str) {
  const H = 190, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), gap = H * .055;
  x.font = `${H}px ${FONT}`;
  const seg = s => /^[\u0020-\u024f\u2010-\u2bff]*$/.test(s) ? [...s] : globalThis.Intl?.Segmenter && !/[\u0590-\u0dff]/.test(s) ? [...new Intl.Segmenter().segment(s)].map(q => q.segment) : [s];
  const wid = s => seg(s).reduce((a, g) => a + x.measureText(g).width + gap, -gap);
  const ws = str.split(/\s+/).filter(Boolean), W = innerWidth, V = Math.max(120, innerHeight - 260); let best = null;
  for (let m = 0; m < 1 << Math.min(ws.length - 1, 5); m++) {          // choose the line breaks that make the biggest letters
    const L = [ws[0]]; ws.slice(1).forEach((q, i) => m >> i & 1 ? L.push(q) : L[L.length - 1] += ' ' + q);
    const w = Math.max(...L.map(wid)), k = Math.min(W / w, V / (L.length * H * .95)); if (!best || k > best.k) best = { k, L, w };
  }
  const { L, w } = best, pad = 30; c.width = Math.ceil(w + 2 * pad); c.height = Math.ceil(L.length * H * .95 + H * .5 + 2 * pad);
  x.font = `${H}px ${FONT}`; x.textBaseline = 'alphabetic'; x.fillStyle = '#000';
  L.forEach((l, i) => { let X = pad + (w - wid(l)) / 2; for (const g of seg(l)) { x.fillText(g, X, pad + H * (1.02 + .95 * i)); X += x.measureText(g).width + gap; } });
  return grab(x, c, H * .72);
}
function shapeMask(name) {
  const P = { heart: 'M150 275C30 185 10 130 10 88C10 40 48 12 86 12C116 12 138 28 150 52C162 28 184 12 214 12C252 12 290 40 290 88C290 130 270 185 150 275Z',
    star: 'M150 8L190 102L292 110L214 176L238 276L150 222L62 276L86 176L8 110L110 102Z',
    cat: 'M52 14L112 62Q150 50 188 62L248 14Q268 80 262 130C280 210 220 270 150 270S20 210 38 130Q32 80 52 14ZM100 128A20 24 0 1 0 100.100 128ZM200 128A20 24 0 1 0 200.100 128ZM132 196L168 196L150 218Z' }[name];
  const c = document.createElement('canvas'); c.width = 360; c.height = 340; const x = c.getContext('2d', { willReadFrequently: true }); x.translate(30, 28); x.fill(new Path2D(P), 'evenodd'); return grab(x, c, 150);
}
function grab(x, c, U) { const d = x.getImageData(0, 0, c.width, c.height).data, a = new Float32Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[4 * i + 3] / 255; return { a, w: c.width, h: c.height, U }; }

function build(mask, fly = true) {
  const s = .055 + .13 * (+$('bloom').value / 100) ** 1.3, T = buildShape(mask, s);
  if (!T) { toast('That one has nothing to outline. Try something chunkier.'); return false; }
  S = T; maskNow = mask; anchor = dive = null; setDive(false); if (gl) shapeToGPU();
  setHome(); goHome(false); morph = 1; morphing = 0; Object.assign(V, DONE); forming = fly && !still ? 1e-6 : 0; if (tour < 0) Music.go(forming ? 'form' : 'home', forming ? 1 : 0); return true;
}
function setHome() {                                // frame the word in whatever space the panels leave free
  const [x0, y0, x1, y1] = S.box, W = innerWidth, H = innerHeight, side = H <= 460 && !$('tour').hidden, both = !side && !$('tour').hidden && !$('dock').hidden, top = side ? 76 : both ? $('tour').getBoundingClientRect().bottom + 10 : 86;
  const right = side ? $('tour').offsetWidth + 16 : 0, dock = side ? ($('dock').hidden ? 12 : $('dock').offsetHeight + 20) : ($('dock').offsetHeight || $('tour').offsetHeight || 150) + 16;
  const m = S.s * 1.2, sc = Math.max(((y1 - y0) / 2 + m) / Math.max(.16, (H - dock - top) / H) * 1.06, ((x1 - x0) / 2 + m) / ((W - right) / H) * 1.05);
  home = { x: (x0 + x1) / 2 + sc * right / H, y: (y0 + y1) / 2 - sc * (dock - top) / H, s: sc, mx: (x0 + x1) / 2, my: (y0 + y1) / 2, k: 1.15 / Math.max((y1 - y0) / 2, (x1 - x0) / 4), right, lift: (dock - top) / H };
}
let flyHome = 0;
function goHome(smooth) { setDive(false); if (smooth && !still && scale < home.s * .9) flyHome = 1; else { cx = toFix(home.x); cy = toFix(home.y); scale = want = home.s; } dirty(); }
function setWord(w, fly) { w = w.trim().slice(0, 24); if (!w) return; if (build(textMask(w), fly)) { label = w; try { if (/^[A-Z0-9-]{1,24}$/i.test(w)) location.replace('#' + w.toUpperCase()); else if (location.hash) location.replace('#'); } catch {} } }

// ---------- anchors: the high-precision reference for deep views ----------
const corner = () => Math.hypot(1, cv.width / cv.height);
const need = () => Math.ceil(-Math.log2(scale)) + 70;
function makeAnchor() {
  const R = corner(), P = Math.min(FP, Math.ceil((need() + 30) / 64) * 64); let ax = cx, ay = cy, K, O, on = null, PP = P;
  if (dive && dive.S === S) { const ox = toNum(cx - dive.cx) / scale, oy = toNum(cy - dive.cy) / scale; if (Math.hypot(ox, oy) < 6) on = dive.refine(need() + 20); }
  let max = 6000, seen = [];
  if (on) { ax = on.cx; ay = on.cy; PP = FP + 64; O = on.O ??= new Orbit(on.K, PP); K = on.K; }
  else { K = fbig(S, ax, ay, P); O = new Orbit(K, P); }
  let T, off, span = 1;
  for (let pass = 0; ; pass++) {
    T = taylor(S, toNum(ax), toNum(ay), 24); off = [toNum(cx - ax) / scale, toNum(cy - ay) / scale]; O.extend(max);
    const J = 6, best = { n: O.done ? O.re.length : max, u: 0, v: 0 }, m = 12, asp = cv.width / cv.height, bx = pass ? span : asp, by = pass ? span : 1; if (!pass) seen = [];
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const u = ((i + .5) / m * 2 - 1) * bx, v = ((j + .5) / m * 2 - 1) * by, x = (u + (pass ? 0 : off[0])) * scale, y = (v + (pass ? 0 : off[1])) * scale; let a = 0, b = 0;
      for (let q = J; q >= 1; q--) { const t = a * x - b * y + T.hr[q]; b = a * y + b * x + T.hi[q]; a = t; } const t = a * x - b * y; b = a * y + b * x; a = t;
      const n = follow(O, a, b, max); if (!pass) seen.push(n);
      if (n > best.n) { best.n = n; best.u = x; best.v = y; best.a = a; best.b = b; }
    }
    if (on || pass >= 3 || best.a === undefined) break;                 // otherwise hop to the longest-lived point found
    ax += toFix(best.u); ay += toFix(best.v); K = [K[0] + toFix(best.a, P), K[1] + toFix(best.b, P)]; O = new Orbit(K, P); span = pass ? span * .3 : .25;
  }
  const s = seen.sort((a, b) => a - b), out = s.filter(n => n < max), hi = out[Math.floor(out.length * .95)] || 300;
  max = Math.min(6000, Math.max(400, Math.round(hi * 1.5 + 250))); O.extend(max + 2);
  anchor = { ax, ay, T, O, scale, max, mu: out[0] || 0, P: PP, on, cx, cy, S };
  const n = Math.min(O.re.length, max + 2), d = new Float32Array(1024 * Math.ceil(n / 1024) * 2); for (let i = 0; i < n; i++) { d[2 * i] = O.re[i]; d[2 * i + 1] = O.im[i]; }
  anchor.len = n; if (gl) upload('uOrb', 1024, d, true);
}
let mode = 'wide', muNow = 0;
function prepare(rest) {
  const x = toNum(cx), y = toNum(cy); let md = 1e9; for (let i = 0; i < S.n; i++) { const a = S.X[i] - x, b = S.Y[i] - y, r = a * a + b * b; if (r < md) md = r; }
  md = Math.sqrt(md);
  SET('uField', V.field); SET('uFrac', V.frac); SET('uBail', V.iter < 300 ? 16 : 1e8);
  const deep = scale * corner() * 1.05 < .3 * md && morph >= 1 && V.iter >= 300;
  SET('uMorph', morph); SETV('uFit', home.mx, home.my, home.k);
  if (!deep) {
    mode = 'wide'; anchor = null; SET('uDeep', 0); SETV('uC', x, y); SET('uScale', scale); SET('uMax', V.iter < 300 ? Math.round(V.iter) : scale < home.s * .1 ? 700 : 320); SET('uMu', 3.12); muNow = 3.12; return;
  }
  let A = anchor; const far = () => Math.max(Math.abs(toNum(cx - A.ax)), Math.abs(toNum(cy - A.ay))) / scale;
  if (!A || A.S !== S || (dive && !A.on && far() > 1) || far() > 8 || A.P < need() || scale < A.scale / (A.on ? 6 : 24) || scale > A.scale * 12 || (scale * (corner() + far()) > .4 * A.T.dist) || (rest && (A.cx !== cx || A.cy !== cy || A.scale !== scale))) { makeAnchor(); A = anchor; }
  mode = 'deep';
  const T = A.T, l1 = Math.log2(Math.hypot(T.hr[1], T.hi[1]) || 1e-300) + Math.log2(scale), e0 = Math.floor(l1), H = new Float32Array(50);
  let f = 2 ** (Math.log2(scale) - e0);
  for (let j = 1; j <= 24; j++) { H[2 * j] = T.hr[j] * f; H[2 * j + 1] = T.hi[j] * f; f *= scale; }
  SET('uDeep', 1); SET('uH', H); SET('uE0', e0); SET('uMax', A.max); SET('uLen', A.len);
  SETV('uOff', toNum(cx - A.ax) / scale, toNum(cy - A.ay) / scale);
  const goal = 3.12 + Math.max(0, A.mu - 12) * .85; muNow = rest || still ? goal : muNow + (goal - muNow) * .06; SET('uMu', muNow);
}

// ---------- drawing: quick soft frames while moving, sharp tiles when still ----------
let need1 = true, q = .5, tiles = null, moved = 0, tileMs = 12;
const dirty = () => { need1 = true; tiles = null; };
const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
function drawDots() {
  if (mode !== 'wide' || V.trace + V.zero + V.pole <= 0) return; const px = S.s / scale * cv.height / 2, dpr = cv.width / innerWidth;
  [[traceDots, V.trace, 6 * dpr * V.line], [dots[0], V.zero, Math.min(60, px * .5)], [dots[1], V.pole, Math.min(60, px * .5)]].forEach(([o, t, z]) => { const u = o.material.uniforms; o.visible = t > 0 && z > .5; u.uT.value = t >= 1 ? 2 : t; u.uSize.value = z; u.uRes.value = [cv.width, cv.height]; }); rd.render(dotScene, cam);
}
function frameFast() {
  const w = Math.max(64, Math.round(cv.width * q)), h = Math.max(64, Math.round(cv.height * q)), t = performance.now();
  if (low.width !== w || low.height !== h) low.setSize(w, h);
  SETV('uRes', w, h); SET('uAA', 1); rd.setRenderTarget(low); rd.render(scene, cam); sync(); rd.setRenderTarget(null); shown = low;
  const ms = performance.now() - t, k = Math.sqrt(Math.max(6, 15 - spaceMs) / Math.max(ms, 1)); q = Math.min(1, Math.max(.14, q * (k < .85 || k > 1.25 ? Math.min(1.15, Math.max(.6, k)) : 1)));
}
// ---------- deep space over the stored fractal ----------
let clock = 40, spaceMs = 4, drawn = 0, frames = 0, vel = 0, beat = 0, panX = 0, panY = 0, was = null;
const space = () => PALS[pal].dark ? +$('space').value : 0;
function drift(dt) {                                // how fast we are flying, which way, and how loud the music is
  const z = Math.log2(home.s / scale);
  if (was && was.S === S) { const f = 2 / scale; panX += Math.max(-1, Math.min(1, toNum(cx - was.x) * f)) * .5; panY += Math.max(-1, Math.min(1, toNum(cy - was.y) * f)) * .5; panX %= 64; panY %= 64; vel += (Math.min(1, Math.abs(z - was.z) / dt / 2.6) - vel) * (1 - Math.exp(-dt * 3)); }
  was = { x: cx, y: cy, z, S }; X.uZoom.value = z; if (still) { vel = beat = 0; return; }
  clock += dt; beat += (Music.level() - beat) * (1 - Math.exp(-dt * 5));
}
function present() {
  const t = performance.now(), on = space() > 0, W = cv.width, H = cv.height, time = frames++ % 24 === 0;
  if (on && (frames % 2 || !drawn)) {
    const w = Math.max(48, Math.round(W / H * 150)), h = 150; if (neb.width !== w || neb.height !== h) neb.setSize(w, h);
    X.uRes.value = [w, h]; X.uTime.value = clock; X.t.value = null; rd.setRenderTarget(neb); rd.render(nebScene, cam); rd.setRenderTarget(null);
  }
  X.t.value = shown.texture; X.uRes.value = [W, H]; X.uTime.value = clock; X.uVel.value = vel; X.uBeat.value = beat; X.uAmt.value = space(); X.uDpr.value = W / innerWidth; X.uPan.value = [panX, panY];
  rd.render(compScene, cam); drawDots(); drawn = t; if (time) { sync(); spaceMs = performance.now() - t; }
}
function startTiles() { prepare(true); tiles = []; const n = 96; for (const aa of [1, devicePixelRatio > 1.4 ? 2 : 3]) { const L = []; for (let y = 0; y < cv.height; y += n) for (let x = 0; x < cv.width; x += n) L.push([x, y, n, aa, Math.hypot(x + n / 2 - cv.width / 2, y + n / 2 - cv.height / 2)]); tiles.push(...L.sort((a, b) => a[4] - b[4])); } tiles.i = 0;
  if (hi.width !== cv.width || hi.height !== cv.height) hi.setSize(cv.width, cv.height);
  hi.scissorTest = false; copyScene.children[0].material.uniforms.t.value = low.texture; copyScene.children[0].material.uniforms.r.value = [cv.width, cv.height]; rd.setRenderTarget(hi); rd.render(copyScene, cam); rd.setRenderTarget(null); hi.scissorTest = true; shown = hi; }
function frameTiles() {
  const t = performance.now(), room = Math.max(8, 14 - spaceMs / 2); SETV('uRes', cv.width, cv.height);
  while (tiles.i < tiles.length && performance.now() - t < room) { const [x, y, n, aa] = tiles[tiles.i++]; hi.scissor.set(x, y, n, n); rd.setRenderTarget(hi); SET('uAA', aa); rd.render(scene, cam); sync(); }
  rd.setRenderTarget(null);
}

// ---------- the loop ----------
let last = 0, pivot = null, hud = '';
const LIMIT = 1e-280;
function zoomAt(k, px, py) {                       // keep the point under (px,py) fixed
  const s = Math.min(home.s * 1.6, Math.max(LIMIT, scale * k)), d = scale - s, u = (2 * px - innerWidth) / innerHeight, v = (innerHeight - 2 * py) / innerHeight;
  cx += toFix(u * d); cy += toFix(v * d); scale = s; clampView(); need1 = true; tiles = null;
}
// Which way, and how far (in view units), is the fractal's edge from a screen point? Null when it never escapes.
function toEdge(px, py) {
  const u = (2 * px - innerWidth) / innerHeight * scale, v = (innerHeight - 2 * py) / innerHeight * scale, use = mode === 'deep' && anchor && anchor.S === S; let kr = 0, ki = 0, dr, di, O = null;
  if (use) {
    const x = u + toNum(cx - anchor.ax), y = v + toNum(cy - anchor.ay), T = anchor.T; let a = 0, b = 0; dr = di = 0;
    for (let j = 16; j >= 0; j--) { let t = dr * x - di * y + a; di = dr * y + di * x + b; dr = t; if (j) { t = a * x - b * y + T.hr[j]; b = a * y + b * x + T.hi[j]; a = t; } else { t = a * x - b * y; b = a * y + b * x; a = t; } }
    kr = a; ki = b; O = anchor.O;
  } else { const F = fval(S, toNum(cx) + u, toNum(cy) + v); kr = F.re; ki = F.im; dr = kr * F.pr[1] - ki * F.pi[1]; di = kr * F.pi[1] + ki * F.pr[1]; }
  dr *= scale; di *= scale; const Zr = O ? O.re : [0, 0], Zi = O ? O.im : [0, 0], L = O ? O.re.length : 1, N = O ? anchor.max : 700; let x = 0, y = 0, m = 0, zr = 0, zi = 0, p = 0, q = 0;
  for (let n = 0; n < N; n++) {
    let t = 2 * (zr * p - zi * q) + dr; q = 2 * (zr * q + zi * p) + di; p = t; const a = 2 * Zr[m] + x, b = 2 * Zi[m] + y; t = a * x - b * y + kr; y = a * y + b * x + ki; x = t; if (O) m++;
    zr = Zr[m] + x; zi = Zi[m] + y; const r = zr * zr + zi * zi;
    if (r > 1e8) { const l = .5 * Math.log(r), w = p * p + q * q || 1e-300; return [-(zr * p + zi * q) / w * l, -(zi * p - zr * q) / w * l]; }
    if (O && (m >= L - 1 || r < x * x + y * y)) { x = zr; y = zi; m = 0; }
  }
  return null;
}
let told = 0, lure = null;
function magnet(px, py) {                          // hand zooming leans gently towards the edge, so there is always something to see
  if (scale > home.s * .5) return; const e = toEdge(px, py);
  if (!e) {                                       // inside the set there is no slope to follow, so lean to a known edge point
    const u = (2 * px - innerWidth) / innerHeight * scale, v = (innerHeight - 2 * py) / innerHeight * scale, x = toNum(cx) + u, y = toNum(cy) + v;
    if (scale > 1e-7 && (!lure || lure.S !== S || Math.hypot(lure.x - x, lure.y - y) > S.s * 1.5)) {
      const o = S.outline.reduce((a, c) => Math.hypot(c[0] - x, c[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? c : a); let best = null;
      for (let i = 0; i < SPOTS.length * 2; i++) { const t = findTarget(S, o[0], o[1], i >> 1, i & 1), d = t && Math.hypot(t.x - x, t.y - y); if (t && (!best || d < best.d)) best = Object.assign(t, { d }); }
      lure = best;
    }
    if (lure && lure.S === S) {
      lure.refine(need() + 30); const a = toNum(lure.cx - cx) - u, b = toNum(lure.cy - cy) - v, d = Math.hypot(a, b) / scale;
      if (d < 1e6) { const g = d > .25 ? (d - .25) / d * .4 : 0; cx += toFix(a * g); cy += toFix(b * g); return; }
    }
    if (performance.now() - told > 9000) { told = performance.now(); toast('You’re inside the set, where it’s solid all the way down. Press Dive to steer back to the edge.', 5000); }
    return;
  }
  const r = Math.hypot(...e), g = r > .3 ? Math.min(.6, r - .3) / r * .35 : 0; if (g) { cx += toFix(e[0] * g * scale); cy += toFix(e[1] * g * scale); }
}
function clampView() { const [x0, y0, x1, y1] = S.box, x = toNum(cx), y = toNum(cy); if (x < x0 - 1) cx = toFix(x0 - 1); if (x > x1 + 1) cx = toFix(x1 + 1); if (y < y0 - 2) cy = toFix(y0 - 2); if (y > y1 + 2) cy = toFix(y1 + 2); }
function tick(t) {
  requestAnimationFrame(tick); const dt = Math.min(.06, (t - last) / 1000 || .016); last = t;
  if (!gl || !S || gl.isContextLost()) return;
  if (forming) {                                   // quick version of the tour, played for every new word
    const p = forming = Math.min(1, forming + dt / 4.2), r = (a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
    V.trace = r(0, .3); V.zero = r(.18, .42); V.pole = r(.26, .5); V.line = 1 - r(.85, 1); V.frac = r(.46, .62); V.iter = 1 + 60 * r(.5, .97) ** 3;
    if (p >= 1) { forming = 0; Object.assign(V, DONE); if (tour < 0) Music.go('home'); } dirty();
  }
  if (tour >= 0) stepTour(dt);
  if (tw) { const k = tw.t = Math.min(1, tw.t + dt / tw.d), e = k * k * (3 - 2 * k); scale = want = Math.exp(Math.log(tw.a[2]) * (1 - e) + Math.log(tw.b[2]) * e); const f = tw.a[2] === tw.b[2] ? e : (tw.a[2] - scale) / (tw.a[2] - tw.b[2]); cx = toFix(tw.a[0] + (tw.b[0] - tw.a[0]) * f); cy = toFix(tw.a[1] + (tw.b[1] - tw.a[1]) * f); if (k >= 1) tw = null; dirty(); }
  if (morphing) { morph = Math.min(1, morph + dt / 5); if (morph >= 1) { morphing = 0; if (tour < 0) Music.go('home'); } dirty(); }
  if (flyHome) {
    const f = Math.log(home.s / scale), k = Math.min(1, dt * Math.max(2.2, Math.min(40, 8 / f * 1.2)) * .8); scale = Math.exp(Math.log(scale) + f * k); want = scale;
    const g = Math.min(1, (scale / home.s) ** 1.2 * k * 2.2); cx += (toFix(home.x) - cx) * B(Math.round(g * 1e6)) / 1000000n; cy += (toFix(home.y) - cy) * B(Math.round(g * 1e6)) / 1000000n;
    if (f < .003) { flyHome = 0; cx = toFix(home.x); cy = toFix(home.y); scale = want = home.s; } dirty();
  } else if (dive) {
    dive.refine(need() + 30); const ox = toNum(dive.cx - cx) / scale, oy = toNum(dive.cy - cy) / scale, r = Math.hypot(ox, oy), v = +$('speed').value * .55;
    if (r > 1.6 && scale < home.s) scale *= Math.exp(dt * 2.4); else { const g = 1 - Math.exp(-dt * 2.2); if (r > 1e-9) { cx += toFix(ox * scale * g); cy += toFix(oy * scale * g); } if (r < .8) scale *= Math.exp(-v * dt * Math.min(1, 1.2 - r)); }
    want = scale; Music.depth(Math.log10(home.s / scale)); if (scale <= LIMIT) { scale = want = LIMIT; setDive(false); toast('10²⁸⁰. This page stops here; the fractal keeps going.'); } dirty();
  } else if (Math.abs(Math.log(want / scale)) > .002 && pivot) { const f = (want / scale) ** (1 - Math.exp(-dt * 11)); zoomAt(f, ...pivot); if (f < 1) magnet(...pivot); }
  let show = need1 || !shown; drift(dt);
  if (need1) { need1 = false; moved = t; tiles = null; prepare(false); frameFast(); readout(); if (tour < 0) lens(); }
  else if (!tiles && t - moved > 140) { startTiles(); show = true; }
  else if (tiles && tiles.i < tiles.length) { frameTiles(); show = true; }
  // at rest, animate at up to 30 frames a second, or fewer on slow machines, to spare the battery
  if (show || (!still && space() > 0 && performance.now() - drawn > Math.max(30, Math.min(250, spaceMs * 2.2)))) present();
}

// ---------- readout ----------
const SIZES = [[1.27e7, 'the Earth'], [1.2e6, 'Texas'], [5e4, 'a big city'], [8848, 'Mount Everest'], [330, 'the Eiffel Tower'], [25, 'a blue whale'], [1.7, 'a person'], [.2, 'a banana'], [.02, 'a coin'], [3e-3, 'an ant'], [5e-4, 'a grain of sand'], [7e-5, 'a human hair'], [7e-6, 'a red blood cell'], [1e-7, 'a virus'], [2e-9, 'a strand of DNA'], [1e-10, 'an atom'], [1.7e-15, 'a proton']];
function readout() {
  const z = home.s / scale, m = $('mag'), e = Math.floor(Math.log10(z)); m.textContent = '';
  if (z < 1000) m.textContent = (z < 10 ? z.toFixed(1).replace('.0', '') : Math.round(z)) + '×'; else if (e < 6) m.textContent = (+z.toPrecision(2)).toLocaleString('en') + '×'; else { m.append((z / 10 ** e).toFixed(1) + ' × 10', Object.assign(document.createElement('sup'), { textContent: e })); }
  const w = 1.27e7 / z; let f = heard ? 'Type a word, then dive in' : 'Type a word and press Go';
  if (z > 1.5) { if (w > 8e-16) { const b = SIZES.reduce((a, c) => Math.abs(Math.log(c[0] / w)) < Math.abs(Math.log(a[0] / w)) ? c : a); f = `If the word were as wide as Earth, this view is about the size of ${b[1]}`; } else if (w > 1.6e-35) f = 'If the word were as wide as Earth, you’d be inside a proton'; else { const n = Math.max(1, Math.round(Math.log10(1.6e-35 / w))); f = `${n} ${n === 1 ? 'zero' : 'zeros'} smaller than the Planck length, and still going`; }; }
  if (innerWidth < 560) f = f.replace('If the word were as wide as Earth, this view is about the size of', 'On an Earth-sized word, you’d see').replace('If the word were as wide as Earth, you’d be', 'On an Earth-sized word, you’re').replace(', and still going', '');
  if (f !== hud) $('fact').textContent = hud = f;
}

// ---------- Julia lens ----------
let ptr = null, jd; const jx = $('jul').getContext('2d'); jd = jx.createImageData(132, 132);
function kAt(px, py) {
  const u = (2 * px - innerWidth) / innerHeight * scale, v = (innerHeight - 2 * py) / innerHeight * scale;
  if (mode === 'deep' && anchor) { const x = u + toNum(cx - anchor.ax), y = v + toNum(cy - anchor.ay), T = anchor.T; let a = 0, b = 0; for (let j = 8; j >= 0; j--) { const t = a * x - b * y + T.hr[j]; b = a * y + b * x + T.hi[j]; a = t; } return [a, b]; }
  const x = toNum(cx) + u, y = toNum(cy) + v, F = fval(S, x, y), w = morph ** 3; if (w >= 1) return [F.re, F.im];
  const a = (x - home.mx) * home.k - .55, b = (y - home.my) * home.k; return w ? [a + (F.re - a) * w, b + (F.im - b) * w] : [a, b];
}
function lens(k) {
  if (!julia) return; const N = jd.width, m = N / 2, u = N / 3.22, [a, b] = k || kAt(...(ptr || [innerWidth / 2, innerHeight / 2])), C = PALS[pal].c.map(h => rgb(h).map(v => v * 255)), I = rgb(PALS[pal].fill || PALS[pal].ink).map(v => v * 255), d = jd.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = (i - m) / u, y = (m - j) / u, n = 0, r = 0; for (; n < 90; n++) { const t = x * x - y * y + a; y = 2 * x * y + b; x = t; r = x * x + y * y; if (r > 400) break; }
    const o = 4 * (j * N + i); let c = I; if (n < 90) { const t = Math.log(1 + Math.max(0, n + 1.6 - Math.log2(Math.log(r)))) * 1.7 % 6, q = Math.floor(t), f = t - q; c = C[q].map((v, z) => v + (C[(q + 1) % 6][z] - v) * f); }
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  } jx.putImageData(jd, 0, 0);
}

// ---------- dive ----------
function setDive(on) { if (!on) dive = null; $('dive').setAttribute('aria-pressed', !!on); const s = $('dive').querySelector('span'); s.textContent = on ? 'Stop' : 'Dive'; $('dive').setAttribute('aria-label', on ? 'Stop diving' : 'Dive'); }
function startDive(quietly) {
  flyHome = 0; morphing = 0; morph = 1; forming = 0; tw = null; Object.assign(V, DONE); const x = toNum(cx), y = toNum(cy), asp = innerWidth / innerHeight, wide = scale > home.s * .3; let T = null;
  const pts = S.outline.map(p => [p[0], p[1], Math.max(Math.abs(p[0] - x) / asp, Math.abs(p[1] - y))]);
  const pool = wide ? pts.filter(p => p[2] < scale * .8) : pts.sort((a, b) => a[2] - b[2]).slice(0, 3), src = pool.length ? pool : pts;
  for (let i = 0; i < 40 && !T; i++) { const p = src[Math.floor(Math.random() * src.length)]; T = findTarget(S, p[0], p[1], Math.floor(Math.random() * SPOTS.length), Math.random() < .5); }
  if (T) { dive = T; anchor = null; setDive(true); if (!quietly) Music.go('dive', -1); dirty(); }
}

// ---------- the story: narrated history, then how the word forms, then what each button does ----------
// story.js has the words, cues.js the caption times, voice/ the recordings. SCENES says what each chapter shows:
// v: view settings, classic: the plain Mandelbrot set in place of the word, at: things to do as caption 0, 1, 2... starts
const SEA = [-.7445, .1215, .013];                  // Seahorse Valley: a point of the plain set, and how much of it to show
const SCENES = {
  hello: { v: {}, m: 'home' },
  julia: { v: { frac: 0, line: 0 }, m: 'julia', big: 1 },
  mandel: { v: {}, m: 'form', classic: 1, at: { 1: () => { board(asciiSet()); goal = { ...goal, frac: 0 }; }, 2: () => { board(); goal = { ...goal, frac: 1 }; } } },
  rule: { v: {}, m: 'zeros', classic: 1, at: { 1: () => board(line('z → z² + k')), 2: () => board(line('z → z² + k'), orbit('k = 1', ['0', '1', '2', '5', '26', '677', '458330'])), 3: () => board(line('z → z² + k'), orbit('k = −1', ['0', '−1', '0', '−1', '0', '−1', '0'])), 4: () => board() } },
  plane: { v: { frac: 0, line: 0 }, m: 'poles', classic: 1, at: { 1: () => plane(), 2: () => turn(2), 3: () => turn(3), 4: () => { turn(4); goal = { ...goal, frac: 1 }; } } },
  sea: { v: {}, m: 'field', classic: 1, at: { 0: () => { const c = home, k = c.k; glide([c.mx + (SEA[0] + .55) / k, c.my + SEA[1] / k, SEA[2] / k], 15); } } },
  trace: { v: { frac: 0, line: 1 }, m: 'trace', at: { 1: () => board(line('z → z² + <b>k</b>')), 2: () => board(line('z → z² + <b>f(c)</b>')), 3: () => { board(); goal = { ...goal, trace: 1 }; } } },
  zeros: { v: { frac: 0, trace: 1, line: 1, zero: 1 }, m: 'zeros' },
  poles: { v: { frac: 0, trace: 1, line: 1, zero: 1, pole: 1 }, m: 'poles' },
  field: { v: { frac: 0, zero: 1, pole: 1, line: 0, field: 1 }, m: 'field' },
  formula: { v: { frac: 0, zero: 1, pole: 1, line: 0, field: 1 }, m: 'bump', at: { 0: () => board(formula()) } },
  ask: { v: { field: 1, frac: 1, iter: 60 }, m: 'rounds', rounds: 1 },
  bump: { v: { zero: 1, line: 0 }, m: 'bump', near: 1 },
  move: { v: {}, m: 'home' },
  dive: { v: {}, m: 'dive', at: { 0: () => startDive(true) } },
  morph: { v: {}, m: 'morph', at: { 0: () => startMorph() } },
  lens: { v: {}, m: 'julia', roam: 1 },
  make: { v: {}, m: 'form' },
  look: { v: {}, m: 'home' },
  bye: { v: {}, m: 'field' },
};
const RATE = { trace: .3, zero: .4, pole: .4, line: 1.5, field: .8, frac: .9 };
let goal = DONE, storyT = 0, cue = -1, held = false, waiting = 0, heard = false, plain = false, lensT = 0;

const board = (...el) => $('board').replaceChildren(...el);
function line(html) { const d = document.createElement('div'); d.className = 'ln'; d.innerHTML = html; return d; }
function orbit(k, list) { return line(`<b>${k}</b>&ensp;` + list.map((v, i) => `<span style="animation-delay:${.6 + i * .75}s">${i ? '&nbsp;→&nbsp;' : ''}${v}</span>`).join('')); }
function asciiSet() {                               // the set as a 1978 line printer would have drawn it
  let t = ''; for (let j = 0; j < 25; j++) { for (let i = 0; i < 60; i++) { const a = -2.1 + i * 2.75 / 59, b = (12 - j) * .1; let x = 0, y = 0, n = 0; for (; n < 60 && x * x + y * y < 4; n++) { const u = x * x - y * y + a; y = 2 * x * y + b; x = u; } t += n === 60 ? '*' : ' '; } t += '\n'; }
  return Object.assign(document.createElement('pre'), { textContent: t.split('\n').filter(l => l.trim()).join('\n') });
}
function plane() {
  board(line('')); $('board').innerHTML = `<svg viewBox="-60 -60 120 120"><path d="M-52 0H52M0 52V-52" opacity=".5"/>${[-2, -1, 1, 2].map(n => `<path d="M${n * 20} -2v4M-2 ${n * 20}h4" opacity=".5"/>`).join('')}<text x="43" y="14">2</text><text x="12" y="-38">2i</text><text x="-42" y="14">−2</text><text x="14" y="46">−2i</text><g class="arm"><path d="M0 0H40"/><circle cx="40" r="3"/></g></svg>`;
}
const turn = n => { if (!$('board').querySelector('.arm')) plane(); const a = $('board').querySelector('.arm'); a.getBoundingClientRect(); a.style.transform = `rotate(${-90 * (n - 1)}deg)`; };
function formula() {
  const f = (a, b) => `<mfrac><mrow><mi>c</mi><mo>−</mo>${a}</mrow><mrow><mi>c</mi><mo>−</mo>${b}</mrow></mfrac>`, sub = x => `<msub><mi>${x}</mi><mi>j</mi></msub>`, d = document.createElement('div'); d.className = 'fm';
  d.innerHTML = `<math display="block"><mi>z</mi><mo>→</mo><msup><mi>z</mi><mn>2</mn></msup><mo>+</mo><mn>${Math.exp(S.C).toFixed(2)}</mn><mo>·</mo><munderover><mo>∏</mo><mrow><mi>j</mi><mo>=</mo><mn>1</mn></mrow><mn>${S.n / 2}</mn></munderover>${f(sub('z'), sub('p'))}</math>`; return d;
}
// The whole of f as one line of Python, zeros on top and poles underneath
function formulaText(max = S.n / 2) {
  const c = i => `(${S.X[i].toFixed(5)}${S.Y[i] < 0 ? '-' : '+'}${Math.abs(S.Y[i]).toFixed(5)}j)`, L = [];
  for (let i = 0; i < Math.min(max, S.n / 2); i++) L.push(`(c-${c(2 * i)})/(c-${c(2 * i + 1)})`);
  return `${Math.exp(S.C)}*` + L.join('*');
}

function glide(to, time) {                          // move the camera to [x, y, scale]
  const at = [toNum(cx), toNum(cy), scale]; if (at.every((v, j) => Math.abs(v - to[j]) < 1e-6)) return;
  if (still || scale < 1e-5) { tw = null; cx = toFix(to[0]); cy = toFix(to[1]); scale = want = to[2]; } else tw = { a: at, b: to, t: 0, d: time }; dirty();
}
function aim(time) {
  if (SCENES[STORY[tour].id].roam && innerWidth < 1000) { const pad = $('lens').offsetWidth + 20, H = innerHeight, R = innerWidth - home.right, k = R / (R - pad); return glide([home.mx + home.s * k * (home.right + pad) / H, home.my - home.s * k * home.lift, home.s * k], time); }   // room for the lens beside the word
  if (!SCENES[STORY[tour].id].near) return glide([home.x, home.y, home.s], time);
  const [x0, , x1, y1] = S.box, tx = (x0 + x1) / 2, b = S.outline.reduce((a, c) => Math.abs(c[0] - tx) + (y1 - c[1]) * 3 < Math.abs(a[0] - tx) + (y1 - a[1]) * 3 ? c : a), z = S.s * 1.7; glide([b[0] + z * home.right / innerHeight, b[1] - S.s * .5, z], time);
}
function goTour(i) {
  const fresh = tour < 0, ch = STORY[i], q = SCENES[ch.id]; tour = i; forming = 0; morphing = 0; if (dive) setDive(false); flyHome = 0; $('tune').hidden = true; $('tuneb').setAttribute('aria-expanded', false);
  if (fresh) { Object.assign(V, DONE); morph = 1; }
  goal = { ...DONE, ...q.v }; rounds = 0; V.iter = goal.iter; if (q.rounds) { V.iter = 1; V.frac = Math.min(V.frac, .001); }
  plain = !!q.classic; if (!q.at?.[0] || ch.id !== 'formula') board(); storyT = 0; cue = -1; waiting = 0; lensT = 0; ptr = null;
  const tools = ch.tools; document.body.classList.toggle('guide', !!tools); document.body.classList.add('tale'); document.body.classList.remove('typing'); document.querySelectorAll('.hot').forEach(e => e.classList.remove('hot')); tools?.forEach(t => $(t).classList.add('hot'));
  $('dock').hidden = !tools; $('tour').hidden = false; $('tt').textContent = ch.t.replace('{n}', (S.n / 2).toLocaleString('en')); $('tp').textContent = said(0);
  if (fresh) $('dots').innerHTML = STORY.map(() => '<i><b></b></i>').join(''); [...$('dots').children].forEach((d, j) => d.firstChild.style.width = j < i ? '100%' : 0);
  $('back').disabled = !i; setLens(!!q.big || !!q.roam, !!q.big); setHome(); aim(2.4); Music.go(q.m, 1); Voice.play(ch.id, () => storyT); if (STORY[i + 1]) Voice.load(STORY[i + 1].id); dirty();
}
const said = j => STORY[tour].say[j].split('|')[0];
function setLens(on, big) {
  julia = on; $('julia').setAttribute('aria-pressed', on); $('lens').hidden = !on; $('lens').classList.toggle('big', !!big); $('pin').hidden = true; const n = big ? 240 : 132; if ($('jul').width !== n) { $('jul').width = $('jul').height = n; jd = jx.createImageData(n, n); }
  $('lens').style.top = tour >= 0 && !big ? ((innerHeight > 460 ? $('tour').getBoundingClientRect().bottom : 66) + $('dock').getBoundingClientRect().top - $('lens').offsetWidth) / 2 + 'px' : ''; if (on) lens();
}
function stepTour(dt) {
  let ch = false; const id = STORY[tour].id, q = SCENES[id], end = CUES[id];
  if (V.frac <= 0 || still) { const m = plain ? 0 : 1; if (morph !== m) { morph = m; ch = true; } }
  const g = plain !== (morph < 1) && !morphing ? { ...goal, frac: 0 } : goal;                         // swap the word and the plain set while neither shows
  for (const k in RATE) if (V[k] !== g[k]) { const d = still ? 9 : RATE[k] * dt; V[k] += Math.max(-d * 1.6, Math.min(d, g[k] - V[k])); ch = true; }
  if (q.rounds && V.iter < goal.iter) { V.iter = still ? goal.iter : Math.min(goal.iter, V.iter + dt * (.7 + V.iter * .32)); ch = true; const n = Math.round(V.iter); if (n !== rounds) { rounds = n; $('tt').textContent = `Ask the Mandelbrot question: ${n} ${n === 1 ? 'round' : 'rounds'}`; } }
  if (ch) dirty();
  if (julia && !held) {
    lensT += dt; const a = lensT * .33 + 1.1;
    if (q.big) lens([1.03 * (Math.cos(a) / 2 - Math.cos(2 * a) / 4), 1.03 * (Math.sin(a) / 2 - Math.sin(2 * a) / 4)]);
    else if (q.roam) { const o = S.outline[Math.floor(lensT * 5) % S.outline.length], n = S.outline[(Math.floor(lensT * 5) + 1) % S.outline.length], f = lensT * 5 % 1, w = Math.hypot(n[0] - o[0], n[1] - o[1]) < S.s * 3 ? f : 0; ptr = [innerWidth / 2 + (o[0] + (n[0] - o[0]) * w - toNum(cx)) / scale * innerHeight / 2, innerHeight / 2 - (o[1] + (n[1] - o[1]) * w - toNum(cy)) / scale * innerHeight / 2]; $('pin').hidden = false; $('pin').style.left = ptr[0] + 'px'; $('pin').style.top = ptr[1] + 'px'; lens(); }
  }
  // the clock follows the voice; with no sound, or no recording, it runs by itself and the captions carry the story
  Music.under(Voice.live && !held); if (held) return; const v = Voice.at;
  if (v !== null) { if (v > storyT) storyT = v; else if (storyT - v > 1.5) storyT += dt; } else if (waiting < 2 && storyT < .1) waiting += dt; else storyT += dt;
  while (cue + 1 < end.length - 1 && storyT >= end[cue + 1]) { cue++; $('tp').textContent = said(cue); q.at?.[cue]?.(); }
  $('dots').children[tour].firstChild.style.width = Math.min(100, storyT / end.at(-1) * 100) + '%';
  if (storyT > end.at(-1) + .7) tour < STORY.length - 1 ? goTour(tour + 1) : endTour(true);
}
function hold(on) { held = on; $('hold').classList.toggle('on', on); $('hold').setAttribute('aria-label', on ? 'Play' : 'Pause'); if (!on) Voice.unlock(); Voice.pause(on); }
function endTour(diving) {
  if (tour < 0) return; tour = -1; tw = null; plain = false; morph = 1; morphing = 0; hold(false); Voice.stop(); Music.under(false); board(); setLens(false); Object.assign(V, DONE); $('tour').hidden = true; $('dock').hidden = false; document.body.classList.remove('guide', 'tale'); document.querySelectorAll('.hot').forEach(e => e.classList.remove('hot')); setHome(); hud = '';
  if (diving) { if (!dive) startDive(); } else { goHome(true); Music.go('home'); } dirty();
}
// the first word, shape or drawing of a visit starts the story; Skip leaves it at one tap
function made() { document.body.classList.remove('typing'); if (heard || tour >= 0) return; heard = true; Voice.unlock(); goTour(0); }
$('how').onclick = () => { heard = true; hold(false); goTour(0); $('hold').focus(); }; $('next').onclick = () => { hold(false); tour < STORY.length - 1 ? goTour(tour + 1) : endTour(true); }; $('back').onclick = () => { hold(false); goTour(Math.max(0, tour - 1)); }; $('skip').onclick = () => endTour(false); $('hold').onclick = () => hold(!held);
// trying a button while it is being explained is fine: the story waits
$('dock').addEventListener('click', e => { if (tour >= 0 && e.isTrusted && e.target.closest('button') && !e.target.closest('#how')) hold(true); }, true);

// ---------- controls ----------
const ps = new Map(); let pinch = 0;
const stopAuto = () => { flyHome = 0; tw = null; if (forming) { forming = 0; Object.assign(V, DONE); } if (dive) setDive(false); want = scale; if (morphing) { morphing = 0; morph = 1; } };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ps.set(e.pointerId, [e.clientX, e.clientY]); stopAuto(); pinch = 0; dirty(); });
cv.addEventListener('pointermove', e => {
  ptr = [e.clientX, e.clientY]; const p = ps.get(e.pointerId); if (!p) { if (julia) lens(); return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1], n = ps.size; ps.set(e.pointerId, ptr);
  cx -= toFix(2 * dx / innerHeight * scale / n); cy += toFix(2 * dy / innerHeight * scale / n); clampView();
  if (n === 2) { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && d > 10) { const X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2; zoomAt(pinch / d, X, Y); if (d > pinch) magnet(X, Y); want = scale; } pinch = d; } dirty();
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { ps.delete(e.pointerId); pinch = 0; });
const push = (k, x = innerWidth / 2, y = innerHeight / 2) => { if (dive || flyHome) stopAuto(); pivot = [x, y]; want = Math.min(home.s * 1.6, Math.max(LIMIT, want * k)); };
cv.addEventListener('wheel', e => { e.preventDefault(); push(Math.exp(Math.max(-90, Math.min(90, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .012 : .0034)), e.clientX, e.clientY); }, { passive: false });
// fingers zoom by pinching or with the buttons; a double click zooms only with a mouse
let byMouse = false; addEventListener('pointerdown', e => byMouse = e.pointerType === 'mouse', true); cv.addEventListener('dblclick', e => { if (byMouse) push(.2, e.clientX, e.clientY); });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });       // iPhone page pinch
document.addEventListener('dblclick', e => { if (!byMouse) e.preventDefault(); }, { passive: false }); document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (e.target.matches('input') || document.querySelector('dialog[open]')) return; const s = .16, k = e.key;
  if (k === '+' || k === '=') push(.6); else if (k === '-') push(1.7); else if (k === '0' || k === 'Home') goHome(true);
  else if (e.target === cv && k.startsWith('Arrow')) { stopAuto(); const d = toFix(scale * s); if (k === 'ArrowLeft') cx -= d; if (k === 'ArrowRight') cx += d; if (k === 'ArrowUp') cy += d; if (k === 'ArrowDown') cy -= d; clampView(); dirty(); e.preventDefault(); }
});
let tm; $('word').addEventListener('input', () => { document.body.classList.add('typing'); clearTimeout(tm); tm = setTimeout(() => setWord($('word').value, false), 260); });
$('f').addEventListener('submit', e => { e.preventDefault(); clearTimeout(tm); const v = $('word').value; setWord(v, heard); $('word').blur(); if (v.trim()) made(); });
$('dive').onclick = () => dive ? stopAuto() : startDive();
$('home').onclick = () => { goHome(true); Music.go('home', -1); }; $('zin').onclick = () => push(.4); $('zout').onclick = () => push(2.5);
const startMorph = () => { goHome(false); Object.assign(V, DONE); forming = 0; if (tour < 0) Music.go('morph', 1); morph = 0; morphing = 1; }; $('morph').onclick = startMorph;
$('julia').onclick = () => { setLens(!julia); if (!dive) Music.go(julia ? 'julia' : 'home', julia ? 1 : 0); };
$('surprise').onclick = () => { let w; do w = WORDS[Math.floor(Math.random() * WORDS.length)]; while (w === label); let p; do p = Math.floor(Math.random() * PALS.length); while (p === pal || !PALS[p].dark !== !PALS[pal].dark); setPal(p, true); $('word').value = w; setWord(w, heard); made(); };
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-shape]'); if (b) { $('word').value = ''; label = ''; build(shapeMask(b.dataset.shape), heard); made(); } });
$('bloom').addEventListener('change', () => maskNow && build(maskNow, false));
PALS.forEach((p, i) => { const b = document.createElement('button'); b.className = 'sw'; b.setAttribute('aria-label', p.name + ' colours'); b.title = p.name; const d = document.createElement('i'); d.style.background = `linear-gradient(135deg,${p.dark ? `${p.c[0]} 0 36%,${p.pop} 36% 66%,${p.c[4]} 66%` : `${p.c[0]} 0 45%,${p.c[3]} 45% 65%,${p.ink} 65%`})`; b.append(d); b.onclick = () => setPal(i, true); $(p.dark ? 'swd' : 'swb').append(b); });
$('tuneb').onclick = () => { const h = $('tune').hidden = !$('tune').hidden; $('tuneb').setAttribute('aria-expanded', !h); $('tune').style.bottom = (innerHeight <= 460 ? 10 : $('dock').offsetHeight + 28) + 'px'; };
cv.addEventListener('pointerdown', () => { $('tune').hidden = true; $('tuneb').setAttribute('aria-expanded', false); });
let quiet = false; try { quiet = localStorage.getItem('wordbrot-mute') === '1'; } catch {} Voice.mute(quiet);
const showSnd = () => $('snd').setAttribute('aria-pressed', Music.live); showSnd(); Music.onchange = showSnd;   // lit only while sound is really playing
$('snd').onclick = () => { quiet = Music.live; Voice.mute(quiet); if (!quiet) Voice.unlock(); quiet ? Music.stop() : Music.start(); try { localStorage.setItem('wordbrot-mute', quiet ? '1' : '0'); } catch {} };
const wake = e => { if (tour >= 0 && !held) Voice.unlock(); if (!quiet && !Music.live && !e.target.closest?.('#snd')) try { Music.start(); } catch {} }; for (const n of ['click', 'keydown', 'pointerup', 'touchend']) addEventListener(n, wake, true);
try { $('space').value = localStorage.getItem('wordbrot-space') ?? 1; } catch {} $('space').oninput = () => { dirty(); try { localStorage.setItem('wordbrot-space', $('space').value); } catch {} };
$('vol').oninput = () => Music.volume(+$('vol').value); document.addEventListener('visibilitychange', () => { Music.sleep(document.hidden); if (tour >= 0) Voice.pause(document.hidden || held); });
$('formula').onclick = () => {
  $('fm').replaceChildren(formula()); const n = S.n / 2; $('fx').textContent = formulaText(3) + (n > 3 ? `\n… and ${n - 3} more fractions` : ''); $('fcopy').textContent = 'Copy the whole formula';
  $('ft').textContent = `This is the only formula behind ${label ? `“${label}”` : 'your shape'}. c is a point on the screen. z starts at 0, and where it never escapes, the picture is dark. Each fraction holds one zero and one pole, and these are the first three:`; $('fd').showModal(); $('fd').scrollTop = 0;
};
$('fclose').onclick = () => $('fd').close();
$('fcopy').onclick = async () => { try { await navigator.clipboard.writeText(formulaText()); $('fcopy').textContent = 'Copied'; } catch { $('fx').textContent = formulaText(); getSelection().selectAllChildren($('fx')); $('fcopy').textContent = 'Selected, now copy it'; } };
const pc = $('pad').getContext('2d', { willReadFrequently: true }); let pen = null;
$('draw').onclick = () => $('dd').showModal(); $('cancel').onclick = () => $('dd').close(); $('clr').onclick = () => pc.clearRect(0, 0, 800, 500);
const padAt = e => { const r = $('pad').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 800, (e.clientY - r.top) / r.height * 500]; };
const stroke = (a, b) => { pc.lineWidth = 54; pc.lineCap = 'round'; pc.strokeStyle = PALS[pal].dark ? PALS[pal].pop : '#1c1022'; pc.beginPath(); pc.moveTo(...a); pc.lineTo(b[0] + .01, b[1]); pc.stroke(); };
$('pad').addEventListener('pointerdown', e => { $('pad').setPointerCapture(e.pointerId); pen = padAt(e); stroke(pen, pen); });
$('pad').addEventListener('pointermove', e => { if (pen) { const p = padAt(e); stroke(pen, p); pen = p; } }); $('pad').addEventListener('pointerup', () => pen = null);
$('use').onclick = () => { const c = document.createElement('canvas'); c.width = 860; c.height = 560; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage($('pad'), 30, 30); if (build(grab(x, c, 230), heard)) { $('word').value = ''; label = ''; $('dd').close(); made(); } };
function toast(m, ms = 3500) { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, ms); }
function resize() { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width === w && cv.height === h) return; const at = home && (Math.abs(scale / home.s - 1) < .01); if (rd) rd.setSize(w, h, false); if (S) { setHome(); if (tour >= 0) { tw = null; if (!dive) { aim(.01); } setLens(julia, $('lens').classList.contains('big')); } else if (at) goHome(false); } dirty(); }
addEventListener('resize', resize);
cv.addEventListener('webglcontextrestored', () => { anchor = null; dirty(); });
addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h && h.toUpperCase() !== label.toUpperCase()) { $('word').value = h.toUpperCase(); setWord(h.toUpperCase(), true); } });

async function start(d) {
  if (gl) initGL(); resize(); let look = ''; try { look = localStorage.getItem('wordbrot-look'); } catch {} setPal(d.pal ?? Math.max(0, PALS.findIndex(p => p.name === look)));
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch {}
  await Promise.race([document.fonts.load("100px 'Titan One'"), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  const w = d.word || h.toUpperCase() || 'HELLO'; if (d.bloom) $('bloom').value = d.bloom; $('word').value = w; setWord(w, false); document.body.classList.add('typing'); Voice.load(STORY[0].id); if (!still) forming = 1e-6; requestAnimationFrame(tick);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ word: label, pal, bloom: $('bloom').value }));
if (hot?.ready) hot.ready(d => start(d || {})); else start(hot?.data ?? {});
window.wordbrot = { goTour, endTour, formulaText, get story() { return { tour, id: STORY[tour]?.id, t: storyT, cue, held, voice: Voice.at, live: Voice.live }; }, skipTo(t) { storyT = t; }, V, setWord,  get s() { return { vel, beat, spaceMs, clock, scale, mode, q, tiles: tiles && [tiles.i, tiles.length], max: anchor?.max, len: anchor?.len, on: !!anchor?.on, mu: anchor?.mu, morph, dive: !!dive, n: S?.n }; }, startDive, findTarget, aim(t, sc) { dive = t.refine(FP); cx = t.cx; cy = t.cy; scale = want = sc; dive = null; anchor = null; dirty(); }, get S() { return S; }, setPal, move(x, y, sc) { cx = toFix(x); cy = toFix(y); scale = want = sc; dirty(); }, nudge(u, v) { cx += toFix(u * scale); cy += toFix(v * scale); dirty(); } };
}
