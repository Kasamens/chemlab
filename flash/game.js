/* The steps of the game: pick two, combine, try, spark, dive, pull back out. */
{
const $ = id => document.getElementById(id), set = $('set'), vid = $('burn'), FPS = 24, END = FLAME.at.length - 1, S = Atoms.smooth, DIVE = 2.5, tray = $('tray');
let W, H, side = 0, room = 0, step = 'pick', held = [], fly = null, burn = null, atoms = null, dive = null, charge = 0, charging = false, sparked = false, last = 0, clock = 0, base = { x: 0, y: 0, k: 1 }, crackle = 0, seen = false, done = null;

/* ---------- words ---------- */
const HOT = [['Two separate things', 'Magnesium atoms sit packed in a neat grid. Oxygen drifts past in pairs.'],
  ['The spark shakes everything loose', 'Heat frees the magnesium atoms and breaks the oxygen pairs apart.'],
  ['Each magnesium gives away two electrons', 'Oxygen takes them. Watch the sizes: magnesium shrinks and oxygen swells.'],
  ['Now they pull together', 'Magnesium has become positive (+) and oxygen negative (−). Opposites attract, and that pull gives off the heat and light you saw.'],
  ['Same atoms, new substance', 'Still 32 magnesium and 32 oxygen atoms. Only their neighbours changed, and that makes it magnesium oxide.']];
const COLD = [['The oxygen bounces off', 'The two atoms in each pair hold each other tightly. When they hit the metal, they stay together.'], ['Still pairs, still metal', 'A spark is strong enough to split the first few pairs. The heat they give off then splits the next ones.']];
const NOTE = { hot: 'Real atoms have no colour or letters, and electrons are not little dots. The sizes are roughly to scale. In a real flame, trillions upon trillions of atoms do this at once, in a hot and messy cloud, and not one step at a time.', cold: 'Real atoms have no colour or letters. The metal does react a little: its surface grows a skin of oxide far too thin to see, and that skin keeps the rest of the oxygen out.' };
const talk = (a, b = '') => { if ($('say').textContent !== a) $('say').textContent = a; if ($('more').textContent !== b) $('more').textContent = b; };
const acts = (...list) => { $('acts').replaceChildren(...list.map(([name, go, hot]) => { const b = document.createElement('button'); b.textContent = name; if (hot) b.className = 'hot'; b.onclick = () => { Sound.start(); go(); }; return b; })); fit(); };

/* ---------- the scene: one square picture that always covers the screen ---------- */
function fit() { side = W >= 900 && W >= H ? 400 : 0; room = side ? 1 : 1 - Math.min(.5, $('panel').offsetHeight / H); View.room = room; View.side = side; const k = Math.max(W, H * 1.02), mid = side ? H * .5 : H * (.5 + room * .5) * .5 + H * .02; base = { k, x: (W - k) / 2, y: Math.max(H - k, Math.min(0, mid - .5 * k)) }; set.style.width = set.style.height = k + 'px'; }
function size() { W = innerWidth; H = innerHeight; View.size(); Fx.size(); fit(); }
const show = (id, cut) => ['empty', 'ready', 'burn', 'powder'].forEach(q => { $(q).classList.toggle('cut', !!cut); $(q).classList.toggle('on', q === id); });
const spot = t => { const f = Math.max(0, Math.min(END, t * FPS)), i = Math.floor(f), a = FLAME.at[i], b = FLAME.at[Math.min(END, i + 1)], q = f - i; return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, power: FLAME.power[i] }; };

/* ---------- picking and combining ---------- */
function pick(t) { Sound.start(); wake(); if (step !== 'pick') return; if (held.includes(t)) { held = held.filter(q => q !== t); return drawHeld(); }
  if (t === 'spark') { Sound.crackle(); const o = held[0]; return talk(o === 'magnesium' ? 'The jar needs a gas too' : o === 'oxygen' ? 'Oxygen on its own does not burn' : 'Nothing to light yet', o === 'magnesium' ? 'Magnesium burns by joining with oxygen.' : o === 'oxygen' ? 'It helps other things burn. Give it a partner.' : 'Pick up the metal and the gas first.'); }
  Sound.pick(t); held.push(t); drawHeld(); if (held.length === 2) combine(); }
function drawHeld() { tray.querySelectorAll('button').forEach(b => { b.classList.toggle('held', held.includes(b.dataset.t)); b.setAttribute('aria-pressed', held.includes(b.dataset.t)); });
  $('flying').replaceChildren(...held.map(t => { const i = new Image(); i.src = `assets/${t}.png`; i.dataset.t = t; return i; })); if (held.length === 1) talk(held[0] === 'magnesium' ? 'Magnesium, ready' : 'Oxygen, ready', 'Now pick something to go with it.'); if (!held.length) talk('Put two things in the jar', 'Tap a substance to pick it up.'); fly = { t: 0, from: clock }; }
function combine() { step = 'combine'; talk('Combining…'); Sound.circle(); fly = { t: 0, go: true }; }
function moveHeld(dt) { if (!fly) return; fly.t += dt; const im = [...$('flying').children], c = { x: W / 2, y: base.y + base.k * .5 }, L = Fx.calm ? .5 : 1.25, q = fly.go ? Math.min(1, fly.t / L) : 0, r = Math.min(W * .27, 150) * (1 - q * q), turn = clock * 1.1 + q * q * 9;
  im.forEach((el, i) => { const a = turn + i * Math.PI, pop = Math.min(1, .5 + fly.t * 4), one = im.length === 1, x = c.x + (one ? 0 : Math.cos(a) * r), y = c.y + (one ? Math.sin(clock * 2) * 6 : Math.sin(a) * r * .45), s = (one ? pop : 1) * (1 + .12 * Math.sin(a) + q * .25) * (q > .9 ? 1 - (q - .9) * 8 : 1); el.style.transform = `translate(${x}px,${y}px) scale(${Math.max(0, s)})`; el.style.zIndex = Math.sin(a) > 0 ? 2 : 1; });
  if (q >= 1) { fly = null; $('flying').replaceChildren(); Sound.melt(); Fx.burst(c.x, c.y, 46, 420, '#bfeee0'); Fx.flash(.55, 2.2); Fx.shake(9); show('ready', true); step = 'cold'; setTimeout(cold, 900); } }
function cold() { if (step !== 'cold') return; burn = null; show('ready'); $('time').hidden = $('notes').hidden = true; tray.hidden = false; tray.classList.add('lit'); $('spark').querySelector('span').textContent = 'Press and hold'; talk('Nothing happens', seen ? 'The pairs need a push. Hold the spark to the metal.' : 'They share a jar, but nothing changes. Go and see why, or give them a push.'); acts([seen ? 'Look at the atoms again' : 'See why, up close', () => zoom(true)]); }

/* ---------- the spark ---------- */
const FULL = .85;
function press() { Sound.start(); wake(); if (step === 'pick') return pick('spark'); if (step !== 'cold') return; charging = true; }
function release() { if (!charging) return; charging = false; if (charge < FULL && step === 'cold') { Sound.fizzle(); talk('Too weak', 'A few sparks are not enough to split the oxygen pairs. Hold on for longer.'); } }
function ignite() { charging = false; charge = 0; $('spark').style.setProperty('--c', 0); step = 'burn'; tray.hidden = true; $('acts').replaceChildren(); $('panel').style.visibility = 'hidden'; dive = null; done = null;
  burn = { t: 4 / FPS, rate: 1, stop: .09, live: false }; vid.playbackRate = 1; try { vid.currentTime = burn.t; } catch {} play(); Sound.boom(); if (navigator.vibrate) navigator.vibrate([60, 30, 160]); Fx.flash(1.15, 1.9); Fx.shake(26); const p = place(spot(burn.t)); Fx.burst(p.x, p.y, 70, base.k * .75); }
function wake() { if (wake.on) return; wake.on = true; const p = vid.play(); if (p) p.then(() => { if (!burn) vid.pause(); }).catch(() => { wake.on = false; }); }
function play() { const p = vid.play(); show('burn', true); if (p) p.then(() => { if (burn) burn.live = true; }).catch(() => { if (burn) { burn.live = false; show('ready', true); } }); }
const place = p => ({ x: base.x + p.x * base.k, y: base.y + p.y * base.k });
function runBurn(dt) { if (burn.stop > 0) { burn.stop -= dt; if (burn.stop <= 0 && burn.live) vid.currentTime = burn.t; } else { burn.t += dt * burn.rate; if (burn.live && !vid.paused && Math.abs(vid.currentTime - burn.t) < .25) burn.t = vid.currentTime; }
  if (!burn.live && burn.t > 2) show('powder'); // the film could not play: go straight to its last picture
  if (step === 'burn' && !dive && burn.t > 2.15) { dive = { t: 0, dir: 1 }; burn.rate = .3; vid.playbackRate = .3; Sound.dive(); }
  if (step === 'out' && burn.t >= END / FPS - .06) { burn = null; vid.pause(); show('powder', true); name(); } }

/* ---------- diving in and out ---------- */
function runDive(dt) { dive.t += dt; const q = Math.min(1, dive.t / 1.15); dive.z = dive.dir > 0 ? q * q * q : (1 - q) ** 3; if (dive.dir > 0 && q > .55) Fx.hold(Math.min(1, (q - .55) / .4));
  if (q >= 1) { if (dive.dir > 0) { vid.pause(); zoom(false); Fx.flash(1, 1.1); } else dive = null; } }

/* ---------- the atoms ---------- */
function zoom(isCold) { step = 'atoms'; dive = null; atoms = { cold: isCold, u: 0, go: true, len: isCold ? 11 : 24, ended: false }; View.reset(); $('atoms').classList.add('on'); $('panel').style.visibility = ''; tray.hidden = true; $('time').hidden = false; $('stages').hidden = isCold; $('notes').hidden = false; $('notes').open = false; $('notes').querySelector('p').textContent = isCold ? NOTE.cold : NOTE.hot; if (isCold) { Fx.flash(.7, 1.6); Sound.dive(); }
  acts(isCold ? ['Back to the jar', back, 1] : ['Pull back out', back, 1]); words(); }
function back() { const c = atoms.cold; $('atoms').classList.remove('on'); $('time').hidden = $('notes').hidden = true; Sound.rise();
  if (c) { seen = true; atoms = null; step = 'cold'; Fx.flash(.5, 1.6); return cold(); }
  atoms = null; if (done) { step = 'end'; Fx.flash(.8, 1.4); return ending(); }
  step = 'out'; $('acts').replaceChildren(); $('panel').style.visibility = 'hidden'; Fx.flash(1, 1); burn = burn || { t: DIVE }; Object.assign(burn, { rate: 1, stop: 0 }); vid.playbackRate = 1; play(); setTimeout(Sound.powder, 700); dive = { t: 0, dir: -1 }; }
function words() { const a = atoms, i = Atoms.STAGE.findLastIndex(s => a.u >= s - .001); if (a.stage !== i) { a.stage = i; [...$('stages').children].forEach((b, k) => { b.classList.toggle('on', k === i); }); }
  const f = View.follow, w = a.cold ? COLD[a.u > .9 ? 1 : 0] : HOT[i]; if (f && !a.cold) { const mg = f.kind === 'mg'; talk(mg ? 'Following one magnesium atom' : 'Following one oxygen atom', mg ? ['It sits in the metal, among its own kind.', 'The heat shakes it out of the grid.', 'It gives two electrons away and shrinks.', 'Now positive, it is pulled to the oxygens.', 'The same atom, now with oxygen all around it.'][i] : ['It holds on tightly to its twin.', 'The heat splits it from its twin.', 'It takes two electrons and swells.', 'Now negative, it is pulled to the magnesiums.', 'The same atom, now with magnesium all around it.'][i]); } else talk(...w);
  $('scrub').value = Math.round(a.u * 1000); $('scrub').setAttribute('aria-valuetext', w[0]); const n = a.go ? 'Pause' : a.u >= 1 ? 'Replay' : 'Play'; if ($('play').textContent !== n) { $('play').textContent = n; $('play').setAttribute('aria-label', n); } }
function runAtoms(dt) { const a = atoms, was = a.u; if (a.go) { a.u = Math.min(1, a.u + dt / a.len); if (a.u >= 1) a.go = false; }
  const crossed = l => l.some(k => was < k && a.u >= k); if (a.u > was && a.u - was < .08) { if (a.cold) { if (crossed(Atoms.hitTimes)) Sound.bump(); } else { const k = Atoms.locks.findIndex(q => was < q && a.u >= q); if (k >= 0) Sound.tick((Atoms.locks[k] - .66) / .17); if (crossed(Atoms.gives)) Sound.hand(); } if (!a.cold && was < .88 && a.u >= .88) { Sound.name(); Fx.flash(.3, 1.2); } }
  words(); View.draw(Atoms.at(a.u, a.cold, clock), a.u, a.cold, dt); }

/* ---------- the result ---------- */
function name() { step = 'end'; done = true; $('panel').style.visibility = ''; ending(); $('reveal').classList.add('slam'); Sound.name(); Fx.shake(12); const p = place({ x: .5, y: .69 }); Fx.burst(p.x, p.y, 40, 340, '#fff', 160); }
function ending() { $('game').classList.add('end'); show('powder'); $('reveal').classList.remove('slam'); void $('reveal').offsetWidth; $('reveal').hidden = false; $('reveal').querySelector('h1').textContent = 'Magnesium oxide'; $('reveal').querySelector('p').textContent = '2 magnesium atoms + 1 oxygen pair';
  talk('A shiny metal and a clear gas became a white powder', 'It is so hard to melt that furnaces are lined with it. Never try this at home: the light can damage your eyes.'); acts(['Combine again', restart, 1], ['Back to the atoms', () => { $('reveal').hidden = true; $('game').classList.remove('end'); Sound.dive(); Fx.flash(1, 1.3); zoom(false); }]); }
function restart() { $('game').classList.remove('end'); $('reveal').hidden = true; held = []; done = null; burn = null; step = 'pick'; tray.hidden = false; tray.classList.remove('lit'); $('spark').querySelector('span').textContent = 'A burst of heat'; $('acts').replaceChildren(); show('empty'); drawHeld(); fit(); }

/* ---------- controls ---------- */
tray.querySelectorAll('button:not(#spark)').forEach(b => b.onclick = () => pick(b.dataset.t));
const sp = $('spark'); sp.addEventListener('pointerdown', e => { sp.setPointerCapture(e.pointerId); press(); }); for (const k of ['pointerup', 'pointercancel']) sp.addEventListener(k, release);
sp.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) press(); } }); sp.addEventListener('keyup', release); sp.addEventListener('blur', release); sp.addEventListener('contextmenu', e => e.preventDefault());
sp.addEventListener('click', e => { if (e.detail === 0 && !charging && step === 'cold') ignite(); }); // screen readers press without holding
$('stages').replaceChildren(...['Apart', 'Spark', 'Swap', 'Join', 'New'].map((n, i) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { atoms.u = Atoms.STAGE[i]; atoms.go = true; }; return b; }));
$('play').onclick = () => { if (atoms.u >= 1) { atoms.u = 0; atoms.go = true; } else atoms.go = !atoms.go; words(); };
$('scrub').oninput = e => { atoms.go = false; const was = atoms.u; atoms.u = e.target.value / 1000; const k = Atoms.locks.findIndex(q => (was < q) !== (atoms.u < q)); if (!atoms.cold && k >= 0) Sound.tick((Atoms.locks[k] - .66) / .17); words(); };
$('sound').onclick = () => { Sound.start(); const on = Sound.toggle(); $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); };

function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tickAll(dt); requestAnimationFrame(frame); }
function tickAll(dt) { clock += dt; moveHeld(dt);
  if (charging) { charge = Math.min(FULL, charge + dt); if ((crackle -= dt) < 0) { crackle = .05; if (Math.random() < .4) Sound.crackle(); const p = place(spot(0)); Fx.burst(p.x, p.y, 2 + charge * 9, base.k * (.12 + charge * .28), Math.random() < .5 ? '#ffd28a' : '#fff'); } Fx.shake(charge * 7); if (charge >= FULL) ignite(); } else if (charge > 0) charge = Math.max(0, charge - dt * 2.5); sp.style.setProperty('--c', charge / FULL); Sound.sparking(charging ? charge / FULL : 0);
  if (burn && step !== 'atoms') runBurn(dt); if (dive) runDive(dt); if (atoms) runAtoms(dt);
  if (atoms) Sound.burn(atoms.cold ? 0 : Atoms.smooth(.18, .32, atoms.u) * (1 - Atoms.smooth(.72, .95, atoms.u)) * (atoms.go ? .7 : .25), .3); else Sound.burn(burn ? spot(burn.t).power : 0, burn && burn.rate < 1 ? .4 : 1); // in slow motion the fire sounds slow too
  const f = burn ? spot(burn.t) : spot(0), z = dive ? 1 + dive.z * 9 : 1, [sx, sy] = Fx.off(), p = place(f), k = dive ? dive.z : 0, tx = p.x + (W / 2 - p.x) * k, ty = p.y + (H * .5 - p.y) * k; // the flame moves to the middle as the camera closes in
  set.style.transform = `translate(${tx + sx - f.x * base.k * z}px,${ty + sy - f.y * base.k * z}px) scale(${z})`;
  Fx.draw(dt, burn && !atoms ? { x: tx + sx, y: ty + sy, power: Math.max(0, f.power), k: Math.min(base.k, 1100) * Math.min(3, z) } : null); }
addEventListener('resize', size); document.addEventListener('visibilitychange', () => Sound.sleep(document.hidden)); new ResizeObserver(fit).observe($('panel')); size(); show('empty', true); drawHeld(); View.ready.then(() => requestAnimationFrame(frame));
self.game = { tick: tickAll, get step() { return step; }, get atoms() { return atoms; } }; // for tests
}
