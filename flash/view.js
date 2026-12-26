/* Draws the atoms: Blender-made balls, sorted from back to front. */
const View = (() => {
  const cv = document.getElementById('atoms'), c = cv.getContext('2d'); let W, H, dpr, yaw = .5, pitch = .28, vx = 0, vy = 0, drag = null, touched = false, follow = null, room = .6, side = 0, balls = {}, drawn = [];
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  /* each ball in five depths of shade, so that far atoms sink into the dark */
  const ready = Promise.all(['mg', 'o'].map(async k => { const im = await load(`assets/atom-${k}.png`); balls[k] = [...Array(6)].map((_, s) => { const q = document.createElement('canvas'), n = q.width = q.height = 256, x = q.getContext('2d');
    if (im) x.drawImage(im, 0, 0, n, n); else { x.fillStyle = k === 'mg' ? '#6fc3a2' : '#d9553c'; x.beginPath(); x.arc(128, 128, 125, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-atop'; const g = x.createRadialGradient(100, 84, 40, 118, 112, 150); g.addColorStop(0, '#04181900'); g.addColorStop(.6, '#04181930'); g.addColorStop(1, '#041819c8'); x.fillStyle = g; x.fillRect(0, 0, n, n); x.fillStyle = `rgba(7,28,29,${s * .115})`; x.fillRect(0, 0, n, n); return q; }); }));
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
  function turn(p) { const a = Math.cos(yaw), b = Math.sin(yaw), x = p[0] * a - p[2] * b, z = p[0] * b + p[2] * a, d = Math.cos(pitch), e = Math.sin(pitch); return [x, p[1] * d - z * e, p[1] * e + z * d]; } // z towards the viewer
  function draw(s, u, cold, dt) {
    if (!drag) { yaw += vx + (touched ? 0 : dt * .16); pitch += vy; vx *= .93; vy *= .93; } pitch = Math.max(-1.35, Math.min(1.35, pitch));
    const S = Atoms.smooth, free = H * room, wide = cold ? 17 : 18 - 7.2 * S(.62, .9, u), k = Math.min((W - side) / wide, free / (wide * (side ? cold ? 1.08 : 1.24 : cold ? .92 : 1.06))), cx = (W + side) / 2, cy = free * .5 + (side ? 0 : 8), far = 30, lift = cold ? .2 : -.9 * S(.3, .6, u) + .9;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0a2728'; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .62); g.addColorStop(0, '#2b6a62'); g.addColorStop(1, '#0a272800'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (s.heat > .01) { c.globalAlpha = s.heat; const h = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .7); h.addColorStop(0, '#e8a14a'); h.addColorStop(.35, '#a8541f'); h.addColorStop(1, '#2b1511'); c.fillStyle = h; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    const list = []; for (const kind of ['mg', 'o']) s[kind].forEach((a, i) => list.push({ kind, i, a, v: turn([a.p[0], a.p[1] - lift + .9, a.p[2]]) })); s.e.forEach(a => list.push({ kind: 'e', a, v: turn([a.p[0], a.p[1] - lift + .9, a.p[2]]) })); s.hits.forEach(a => list.push({ kind: 'hit', a, v: turn([a.p[0], a.p[1] - lift + .9, a.p[2]]) }));
    list.sort((a, b) => a.v[2] - b.v[2]); drawn = [];
    for (const { kind, i, a, v } of list) { const z = far / (far - v[2]), x = cx + v[0] * k * z, y = cy - v[1] * k * z;
      if (kind === 'e') { const r = Math.max(2.2, .2 * k * z); c.globalAlpha = a.a * .35; c.fillStyle = '#fff2b8'; c.beginPath(); c.arc(x, y, r * 2.2, 0, 7); c.fill(); c.globalAlpha = a.a; c.fillStyle = '#fffbe2'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; continue; }
      if (kind === 'hit') { c.globalAlpha = a.a; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, (1.6 - a.a) * 1.7 * k, 0, 7); c.stroke(); c.globalAlpha = 1; continue; }
      const r = a.r * k * z, sh = Math.max(0, Math.min(5, Math.round(2.2 - v[2] * .42))); c.drawImage(balls[kind][sh], x - r, y - r, r * 2, r * 2); drawn.push({ kind, i, x, y, r });
      if (r > 9) { c.fillStyle = kind === 'mg' ? '#06302a' : '#3d0a04'; c.globalAlpha = 1 - sh * .13; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${Math.min(r * .95, 26)}px Gabarito, sans-serif`; const n = kind === 'mg' ? 'Mg' : 'O'; if (a.q > .5 && r > 13) { c.fillText(n, x - r * .1, y + 1); c.font = `800 ${Math.min(r * .62, 18)}px Gabarito, sans-serif`; c.fillText(kind === 'mg' ? '+' : '−', x + r * (kind === 'mg' ? .72 : .5), y - r * .42); } else c.fillText(n, x, y + 1); c.globalAlpha = 1; } }
    if (follow) { const f = drawn.find(q => q.kind === follow.kind && q.i === follow.i); if (f) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, f.r + 5, 0, 7); c.stroke(); } } }
  let onFollow = () => {};
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, far: 0 }; touched = true; vx = vy = 0; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const x = e.clientX - drag.x, y = e.clientY - drag.y; drag.far += Math.abs(x) + Math.abs(y); vx = x * .008; vy = y * .008; yaw += vx; pitch += vy; drag.x = e.clientX; drag.y = e.clientY; });
  const up = e => { if (!drag) return; if (drag.far < 8 && e.type === 'pointerup') { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, hit = [...drawn].reverse().find(q => Math.hypot(q.x - x, q.y - y) < Math.max(q.r, 14)); follow = hit && !(follow && follow.kind === hit.kind && follow.i === hit.i) ? { kind: hit.kind, i: hit.i } : null; vx = vy = 0; onFollow(follow); } drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key]; if (m) { touched = true; vx = m[0]; vy = m[1]; e.preventDefault(); } });
  return { ready, size, draw, set room(v) { room = v; }, set side(v) { side = v; }, set onFollow(f) { onFollow = f; }, reset() { yaw = .5; pitch = .28; vx = vy = 0; touched = false; follow = null; }, get follow() { return follow; } };
})();
