/* The end of the kitchen, once every surprise is found: the elements leave the fridge door, gather around the lamp and are too much for it. In the dark you search by lighter for what fell out: the key to the garage.
   Places are fractions of the room picture. The pictures are assets/dark.jpg (the same room without light) and assets/key-*.webp, from blender/pack_end.py. */
const End = (() => {
  const S = Atoms.S, LAMP = [.5, .165], KEY = [.617, .7465], calm = matchMedia('(prefers-reduced-motion:reduce)').matches, mix = (a, b, u) => a + (b - a) * u;
  const KEYBOX = [.56, .70, .69, .80]; let g, on = false, phase = '', t = 0, el = null, tiles = [], pop = 0, light, want, near = 0, touched = false, said = 0, loaded = false, heard = 0;
  const add = (parent, tag, id) => { const e = document.createElement(tag); e.id = id; e.setAttribute('aria-hidden', true); parent.append(e); return e; };
  function pic(parent, src, box) { const i = new Image(); i.src = src; i.alt = ''; parent.append(i); g.place(i, box); return i; }
  /* fetched early, so that the dark is there when the lamp gives up */
  function prepare() { if (el) return; el = { lit: pic(g.floor, 'assets/key-lit.webp', KEYBOX), night: add(g.floor, 'div', 'night') }; el.lit.id = 'keylit'; const d = pic(el.night, 'assets/dark.jpg', [0, 0, 1, 1]); el.keydark = pic(el.night, 'assets/key-dark.webp', KEYBOX);
    el.glare = add(g.floor, 'div', 'glare'); el.motes = add(g.floor, 'div', 'motes'); el.flame = add(g.floor, 'div', 'flame'); el.flame.innerHTML = '<i></i>'; el.big = add(g.stage, 'img', 'bigkey'); el.big.src = 'assets/things/key.webp'; el.big.alt = '';
    Promise.all([d, el.keydark, el.lit, el.big].map(i => i.decode().catch(() => 0))).then(() => { loaded = true; }); }
  function start(hooks) { g = hooks; prepare(); on = true; phase = 'rise'; t = -.8; near = said = heard = 0; touched = false; light = { x: .36, y: .60 }; want = { ...light }; g.game.classList.add('ending'); el.lit.hidden = el.keydark.hidden = false; el.big.className = ''; el.night.style.opacity = 0; el.motes.replaceChildren();
    const els = g.elements(), [c, r] = [LAYOUT.hot.cell[2] - LAYOUT.hot.cell[0], LAYOUT.hot.cell[3] - LAYOUT.hot.cell[1]];
    tiles = els.map((s, i) => { const [x, y] = Book.cell(s), b = document.createElement('b'); b.textContent = s; b.style.setProperty('--c', Book.EL[s][1]); el.motes.append(b); return { b, at: 1.1 + i * .45, x: LAYOUT.hot.cell[0] + (x - .5) * c, y: LAYOUT.hot.cell[1] + (y - .5) * r, a: i / els.length * 6.283 }; });
    pop = calm ? .4 : 1.1 + tiles.length * .45 + 3.4; g.talk('You found every surprise', tiles.length ? 'Look at the fridge door.' : 'Look at the lamp.'); g.acts(); }

  function rise(dt) { const last = pop - 1.2, in_ = S(last, pop, t), arrived = tiles.filter(q => t > q.at + 1.2).length / Math.max(1, tiles.length), pan = S(.6, pop - 1.6, t); g.look(mix(tiles.length ? .1 : .5, .53, pan));
    tiles.forEach((q, i) => { const u = S(q.at, q.at + 1.3, t), a = q.a + t * (1.7 + in_ * 5), r = 1 - in_, ox = LAMP[0] + Math.cos(a) * .125 * r, oy = LAMP[1] + (.075 + Math.sin(a) * .075) * r, x = mix(q.x, ox, u), y = mix(q.y, oy, u) - Math.sin(u * 3.14) * .12; if (t > q.at && heard === i) { heard++; Sound.play('glass', .4, .7 + i * .1); }
      q.b.style.left = x * 100 + '%'; q.b.style.top = y * 100 + '%'; q.b.style.transform = `translate(-50%,-50%) scale(${mix(.25, 1 + .16 * Math.sin(a), u) * (1 - .75 * in_)})`; q.b.style.opacity = S(q.at - .3, q.at, t); });
    el.glare.style.opacity = Math.min(1, arrived * .4 + in_ * .8 + (t > pop - 2.4 ? .1 * Math.sin(t * 9) : 0)); el.glare.style.transform = `translate(-50%,-50%) scale(${1 + in_ * 2.2})`; if (heard <= tiles.length && t > last) { heard = tiles.length + 1; Sound.play('whoosh', .5, .7); }
    if (t >= pop) { if (!loaded) { t = pop; return; } blackout(); } }
  function blackout() { phase = 'dark'; t = 0; el.motes.replaceChildren(); el.glare.style.opacity = 0; el.night.style.opacity = 1; shine(0); g.talk(''); Sound.play('snap', 1, .7); Sound.play('knock', .6, .6); if (!calm) { g.game.classList.add('popped'); setTimeout(() => g.game.classList.remove('popped'), 700); } }
  function dark() { g.look(.53); for (const [i, at, vol, rate] of [[1, 1.3, .7, 1.3], [2, 1.62, .4, 1.6], [3, 1.8, .22, 1.9]]) if (t > at && said < i) { said = i; Sound.play('metal', vol, rate); }
    if (t > 2.9) { phase = 'seek'; t = 0; said = 0; Sound.play('snap', .35, 1.2); g.talk('Something fell out of the lamp', 'You have a lighter. Move it around in the dark to find what fell.'); } }
  /* the lit room shows through a hole in the dark, where the flame is */
  const reach = () => Math.max(64, Math.min(150, g.stage.clientHeight * .2));
  function shine(k) { const w = g.floor.clientWidth, h = g.floor.clientHeight, R = reach() * k * (1 + (calm ? 0 : .03 * Math.sin(t * 11) + .025 * Math.sin(t * 17.3))), m = k > .01 ? `radial-gradient(circle ${R.toFixed(1)}px at ${(light.x * w).toFixed(1)}px ${(light.y * h).toFixed(1)}px,#0000 15%,#0009 65%,#000)` : 'none';
    el.night.style.webkitMaskImage = el.night.style.maskImage = m; el.flame.style.opacity = k; el.flame.style.left = light.x * 100 + '%'; el.flame.style.top = light.y * 100 + '%'; }
  function seek(dt) { if (!touched && !calm) { want.x = .36 + .07 * Math.sin(t * .9); want.y = .60 + .05 * Math.sin(t * 1.7); }
    const k = 1 - Math.exp(-dt * 9); light.x += (want.x - light.x) * k; light.y += (want.y - light.y) * k; shine(S(0, .5, t));
    const d = Math.hypot((light.x - KEY[0]) * g.floor.clientWidth, (light.y - KEY[1]) * g.floor.clientHeight); near = d < reach() * .5 ? near + dt : 0; if (near > .3) return found();
    if (t > 9 && !said) { said = 1; g.talk('It landed on something wooden', 'Try the table, near the lemons.'); g.acts(['Show me', () => { touched = true; want = { x: KEY[0], y: KEY[1] }; }]); } }
  function found() { phase = 'found'; t = 0; want = { x: KEY[0], y: KEY[1] }; el.lit.hidden = el.keydark.hidden = true; el.big.className = 'up'; Sound.found(); g.talk('A key, with a label', 'It says GARAGE. That is where you go next.'); g.acts(['Take the key', take, 1]); }
  function take() { if (phase !== 'found') return; phase = 'light'; t = 0; Sound.play('ring', .6, 1); el.big.className = 'up gone'; g.acts(); g.talk('The light is coming back'); g.took(); }
  /* two blinks, and the lamp is on again */
  function relight() { const k = calm ? S(.5, 1.5, t) : t < .7 ? 0 : t < .85 ? .7 : t < 1.35 ? 0 : S(1.35, 2, t); if (t > .7 && said < 5) { said = 5; Sound.play('snap', .3, .9); } shine(1 - S(0, .5, t)); el.night.style.opacity = 1 - k; if (t > 2.6) finish(); }
  function finish() { on = false; phase = ''; el.night.style.opacity = 0; el.flame.style.opacity = 0; el.big.className = ''; el.lit.hidden = true; g.game.classList.remove('ending'); g.done(); }

  function tick(dt) { if (!on) return; t += dt; if (phase === 'rise') rise(dt); else if (phase === 'dark') dark(); else if (phase === 'seek') seek(dt); else if (phase === 'found') { light.x += (want.x - light.x) * .1; light.y += (want.y - light.y) * .1; shine(1); } else if (phase === 'light') relight(); }
  /* a finger hides what is under it, so by touch the flame sits a little above */
  function move(e) { if (phase !== 'seek') return; const r = g.floor.getBoundingClientRect(); touched = true; want = { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top - (e.pointerType === 'mouse' ? 0 : 46)) / r.height)) }; }
  function key(e) { if (phase !== 'seek') return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); touched = true; want.x = Math.max(0, Math.min(1, want.x + d[0] * .03)); want.y = Math.max(0, Math.min(1, want.y + d[1] * .05)); }
  addEventListener('keydown', key); document.getElementById('stage').addEventListener('pointerdown', move); document.getElementById('stage').addEventListener('pointermove', move);

  const page = (els, all) => `<h2>The kitchen is finished</h2><p>You found all ${all} surprises${els.length ? ` and ${els.length} element${els.length > 1 ? 's' : ''}` : ''} in an ordinary kitchen.</p><div class="ends">${Object.keys(Book.EL).map(s => els.includes(s) ? `<b style="background:${Book.EL[s][1]}" title="${Book.EL[s][0]}">${s}</b>` : '<b class="no">?</b>').join('')}</div>${els.length < Object.keys(Book.EL).length ? '<p>Some elements are still hiding. Zoom in on your surprises in the notebook to find them.</p>' : ''}
    <div class="keycard"><img src="assets/things/key.webp" alt="A brass key with a label that says garage"><p><strong>Next: the garage</strong>It is still being built, so the door stays shut for now. Your key is in the notebook.</p></div><p class="foot"><button id="stay" class="go2">Keep mixing</button></p>`;
  const line = () => '<div class="keycard"><img src="assets/things/key.webp" alt=""><p><strong>The garage key</strong>It fell out of the lamp. The garage is still being built.<button id="again">See the ending again</button></p></div>';
  return { start, tick, page, line, get on() { return on; }, get phase() { return phase; }, get light() { return light; }, KEY, get t() { return t; } };
})();
