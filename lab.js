/* The bowl up close. Blender rendered each layer once white and once black, so any colour is black + colour * (white - black).
   A mix is a move from look A to look B, and the new look spreads through the liquid like ink. */
const Lab = (() => {
  const cv = document.getElementById('lab'), T = LAYOUT.table, gl = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false }), N = T.frames, LAYERS = ['wide', 'water', 'liquid_w', 'liquid_b', 'powder_w', 'powder_b', 'shells_w', 'shells_b', 'curds_w', 'curds_b'];
  const BLANK = { wet: 0, col: [1, 1, 1], op: 0, curd: 0, shell: 0, pile: 0, a: [1, 1, 1], b: [1, 1, 1] }; let W, H, box = { x: 0, y: 0, k: 1 }, A = BLANK, B = BLANK, t = 1, speed = 1, ripple = 0, clock = 0, tex = {}, prog, loc = {}, foam = 0, foamCol = [1, 1, 1], ok = false;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;uniform vec2 res;uniform vec3 box;uniform vec4 crop;uniform vec4 liq;uniform float t,time,ripple,fmix,fon;uniform vec3 fcol;
uniform sampler2D empty,water,lw,lb,pw,pb,sw,sb,cw,cb,f0w,f0b,f1w,f1b;
uniform vec4 A0,A1,B0,B1;uniform vec3 Ap,Aq,Bp,Bq; /* 0: colour, opacity; 1: wet, curds, shell, pile; p, q: powder colours */
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
float lum(vec3 c){return dot(c,vec3(.34));}
vec3 tint(sampler2D b,sampler2D w,vec2 q,vec3 c){vec3 k=texture2D(b,q).rgb;return k+c*max(texture2D(w,q).rgb-k,0.);}
float mask(sampler2D b,sampler2D w,vec2 q){return smoothstep(.10,.34,lum(texture2D(w,q).rgb-texture2D(b,q).rgb));}
vec3 look(vec3 base,vec2 q,vec2 r,vec4 L0,vec4 L1,vec3 p,vec3 p2,vec2 s){vec3 c=base;
 vec3 egg=tint(sb,sw,q,vec3(.86,.66,.50));float em=mask(sb,sw,q);
 if(L1.w>0.){vec3 d=mix(p,p2,smoothstep(.40,.60,fbm(s*2.6+4.)));c=mix(c,tint(pb,pw,q,d),L1.w);}
 c=mix(c,mix(c,egg,em),L1.z);
 if(L1.x>0.){float m=mask(lb,lw,r);vec3 wat=texture2D(water,r).rgb;wat=mix(wat,egg,em*L1.z*.8);vec3 clear=wat*mix(vec3(1.),L0.rgb*1.08,m*.92);vec3 lk=texture2D(lb,r).rgb*mix(1.,.34,m);vec3 o=lk+L0.rgb*max(texture2D(lw,r).rgb-lk,0.);
  o=mix(o,mix(o,egg*L0.rgb,.35),em*L1.z*(1.-L0.a*.6));vec3 w=mix(clear,o,L0.a);w=mix(w,tint(cb,cw,q,vec3(.99,.96,.86)),mask(cb,cw,q)*L1.y);c=mix(c,w,L1.x);}
 return c;}
void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 p=(px-box.xy)/box.z;vec3 c=texture2D(empty,vec2((p.x-.5)/1.9+.5,p.y)).rgb;vec2 q=(p-crop.xy)/(crop.zw-crop.xy);
 if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec2 s=(p-liq.xy)/liq.zw;float r=length(s);
  vec2 e=min(q,1.-q);float edge=smoothstep(0.,.03,min(e.x,e.y));vec3 base=c;
  vec2 wob=vec2(0.);if(r<.96)wob=ripple*.010*vec2(sin(r*22.-time*13.),cos(r*19.-time*12.))*(1.-r);
  float a=time*.5;vec2 fl=s+.35*vec2(fbm(s*1.7+a),fbm(s*1.7-a+9.));float nn=fbm(fl*2.2+vec2(a*.6,-a))*.62+min(r,1.3)*.30;
  float g=t>=1.?1.:t<=0.?0.:smoothstep(nn-.16,nn+.16,t*1.45-.22);
  vec3 la=t>=1.?vec3(0.):look(base,q,q+wob,A0,A1,Ap,Aq,s),lb_=look(base,q,q+wob,B0,B1,Bp,Bq,s);vec3 v=mix(la,lb_,g);
  if(fon>0.){vec3 x=mix(tint(f0b,f0w,q,fcol),tint(f1b,f1w,q,fcol),fmix);float m=mix(mask(f0b,f0w,q),mask(f1b,f1w,q),fmix);v=mix(v,x,m*fon);}
  c=mix(c,v,edge);}
 gl_FragColor=vec4(c,1.);}`;
  function shader(k, src) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  function upload(name, im) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); tex[name] = x; }
  async function load() { if (!gl) return false; prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const names = [...LAYERS]; for (let k = 0; k < N; k++) names.push(`foam${String(k).padStart(2, '0')}_w`, `foam${String(k).padStart(2, '0')}_b`); const got = await Promise.all(names.map(n => img(`assets/table/${n}.jpg`))); if (got.some(g => !g)) return false; got.forEach((g, i) => upload(names[i], g)); ok = true; return true; }
  const u = n => loc[n] ?? (loc[n] = gl.getUniformLocation(prog, n));
  function size(w, h) { W = w; H = h; const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; const cy = h * .585, k = Math.max(w / 1.9, cy / T.liquid.cy, (h - cy) / (1 - T.liquid.cy), Math.min(w, h * 1.45)); box = { x: w / 2 - k / 2, y: cy - k * T.liquid.cy, k, d }; }
  function set(name, L) { gl.uniform4f(u(name + '0'), ...L.col, L.op); gl.uniform4f(u(name + '1'), L.wet, L.curd, L.shell, L.pile); gl.uniform3f(u(name + 'p'), ...L.a); gl.uniform3f(u(name + 'q'), ...L.b); }
  function draw(dt) { if (!ok) return; clock += dt; t = Math.min(1, t + dt * speed); ripple = Math.max(0, ripple - dt * .7); const d = box.d; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u('res'), cv.width, cv.height); gl.uniform3f(u('box'), box.x * d, box.y * d, box.k * d); gl.uniform4f(u('crop'), ...T.crop); gl.uniform4f(u('liq'), T.liquid.cx, T.liquid.cy, T.liquid.rx, T.liquid.ry);
    gl.uniform1f(u('t'), t); gl.uniform1f(u('time'), clock); gl.uniform1f(u('ripple'), ripple); set('A', A); set('B', B); const f = Math.max(0, foam * N - 1), i = Math.min(N - 1, Math.floor(f)), j = Math.min(N - 1, i + 1), z = q => `foam${String(q).padStart(2, '0')}`; gl.uniform1f(u('fmix'), f - i); gl.uniform1f(u('fon'), Math.min(1, foam * N)); gl.uniform3f(u('fcol'), ...foamCol);
    ['empty', 'water', 'lw', 'lb', 'pw', 'pb', 'sw', 'sb', 'cw', 'cb'].forEach((n, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[LAYERS[k]]); gl.uniform1i(u(n), k); }); [[z(i) + '_w', 'f0w'], [z(i) + '_b', 'f0b'], [z(j) + '_w', 'f1w'], [z(j) + '_b', 'f1b']].forEach(([n, q], k) => { gl.activeTexture(gl.TEXTURE10 + k); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(u(q), 10 + k); });
    gl.drawArrays(gl.TRIANGLES, 0, 3); }
  return { load, size, draw, BLANK, go(look, s = .5) { A = B; B = look; t = 0; speed = s; if (!A.wet && B.wet) speed = Math.max(s, .9); }, now(look) { A = B = look; t = 1; }, splash(v = 1) { ripple = Math.min(1.4, ripple + v); }, set foam(v) { foam = v; }, get foam() { return foam; }, set foamCol(c) { foamCol = c; }, get look() { return B; }, get busy() { return t < 1; },
    /* places on the screen: the middle of the liquid, its half width and half height */
    get spot() { return { x: box.x + box.k * T.liquid.cx, y: box.y + box.k * T.liquid.cy, rx: box.k * T.liquid.rx, ry: box.k * T.liquid.ry, k: box.k, dry: box.y + box.k * T.bottom[1] }; } };
})();
