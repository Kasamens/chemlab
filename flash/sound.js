/* Plays recordings only (assets/sound, sources in SOUNDS.txt). Nothing is generated: code only sets when, how loud and how fast each one plays. */
const Sound = (() => {
  const NAMES = ['metal', 'gas', 'jar', 'whoosh', 'crackle', 'snap', 'ignite', 'bang', 'thump', 'fire', 'fuse', 'glass', 'knock', 'powder', 'ring'], buf = {}; let ac, out, on = true, beds = null, hissing = null;
  const files = Object.fromEntries(NAMES.map(n => [n, fetch(`assets/sound/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]));
  function start() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); out.gain.value = on ? 1 : 0;
      for (const n of NAMES) files[n].then(b => b && ac.decodeAudioData(b, q => { buf[n] = q; }, () => {})); } if (ac.state !== 'running') ac.resume(); }
  function play(n, vol = 1, rate = 1, wait = 0) { if (!ac) return; if (!buf[n]) { if (!play.late) files[n].then(() => setTimeout(() => { play.late = true; if (buf[n]) play(n, vol, rate, wait); play.late = false; }, 60)); return; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); s.start(ac.currentTime + wait); return { s, g }; }
  /* a recording that repeats until its loudness goes back to nothing; the ends are skipped, because MP3 pads them with silence */
  function bed(n) { const b = play(n, 0); if (b) { b.s.loop = true; b.s.loopStart = .05; b.s.loopEnd = b.s.buffer.duration - .06; } return b; }
  const ease = (p, v, s = .05) => p.setTargetAtTime(v, ac.currentTime, s);
  /* the burning itself: a fireplace and a burning fuse (twice, at two speeds, so that no repeat is heard). speed below 1 slows time down */
  function burn(level, speed = 1) { if (!ac) return; if (level < .01) { if (beds) { const old = beds; beds = null; old.forEach(([b]) => { ease(b.g.gain, 0, .12); b.s.stop(ac.currentTime + .8); }); } return; }
    if (!beds) { if (!buf.fire || !buf.fuse) return; beds = [[bed('fire'), .8, 1.15], [bed('fuse'), .5, .62], [bed('fuse'), .4, .47]]; } for (const [b, v, r] of beds) { ease(b.g.gain, v * level); ease(b.s.playbackRate, r * speed, .12); } }
  function sparking(k) { if (!ac) return; if (k <= 0) { if (hissing) { hissing.s.stop(ac.currentTime + .3); ease(hissing.g.gain, 0, .03); hissing = null; } return; } hissing = hissing || (buf.crackle ? bed('crackle') : null); if (hissing) { ease(hissing.g.gain, .25 + .6 * k); ease(hissing.s.playbackRate, .75 + .6 * k); } }
  const SCALE = [0, 2, 4, 7, 9], note = k => { const s = Math.floor(k * 11); return 2 ** ((SCALE[s % 5] + 12 * Math.floor(s / 5)) / 12); };
  return { start, burn, sleep(h) { if (ac) h ? ac.suspend() : ac.resume(); }, sparking, toggle() { on = !on; if (out) ease(out.gain, on ? 1 : 0, .02); return on; },
    pick(t) { if (t === 'oxygen') play('gas', .8); else play('metal', .45, .9); }, circle() { play('whoosh', .5, 1.15); }, melt() { play('jar', .9); play('glass', .35, .75, .04); },
    fizzle() { play('snap', .7, .7); }, crackle() { play('snap', .5, .9 + Math.random() * .3); },
    boom() { play('ignite', .8); play('bang', .7, .8); play('thump', .8); }, dive() { play('whoosh', .8, .5); }, rise() { play('whoosh', .7, .9); },
    tick(k) { play('glass', .35, .6 * note(k)); }, hand() { play('snap', .12, 1.7); }, bump() { play('knock', .55, 1.25); }, powder() { play('powder', .8); }, name() { play('ring', .55, .8); play('glass', .4, .6); play('glass', .35, 1.2, .09); },
    get level() { return ac && { ac, out, buf }; } };
})();
