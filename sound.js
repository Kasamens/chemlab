/* Plays recordings only (assets/sound, sources in SOUNDS.txt). Nothing is generated: code only sets when, how loud and how fast each one plays. */
const Sound = (() => {
  const NAMES = ['pour', 'bubbles', 'fizz', 'slow', 'drop', 'open', 'close', 'cork', 'powder', 'shells', 'shake', 'put', 'knock', 'crickets', 'metal', 'ring', 'glass', 'whoosh', 'snap'], buf = {}, beds = {}; let ac, out, on = true;
  const files = Object.fromEntries(NAMES.map(n => [n, fetch(`assets/sound/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]));
  function start() { const A = window.AudioContext || window.webkitAudioContext; if (!ac) { if (!A) return; ac = new A(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); out.gain.value = on ? 1 : 0;
      for (const n of NAMES) files[n].then(b => b && ac.decodeAudioData(b, q => { buf[n] = q; if (n === 'crickets') bed('crickets', .1); }, () => {})); } if (ac.state !== 'running') ac.resume(); }
  function play(n, vol = 1, rate = 1, wait = 0) { if (!ac || !buf[n]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); s.start(ac.currentTime + wait); return { s, g }; }
  /* a recording that repeats for as long as its loudness is above nothing */
  function bed(n, vol, rate = 1) { if (!ac || !buf[n]) return; let b = beds[n]; if (vol < .01) { if (b) { b.g.gain.setTargetAtTime(0, ac.currentTime, .25); b.s.stop(ac.currentTime + 1.5); delete beds[n]; } return; }
    if (!b) { b = beds[n] = play(n, 0, rate); b.s.loop = true; b.s.loopStart = .05; b.s.loopEnd = b.s.buffer.duration - .06; } b.g.gain.setTargetAtTime(vol, ac.currentTime, .15); b.s.playbackRate.setTargetAtTime(rate, ac.currentTime, .15); }
  const POUR = { cork: ['vinegar', 'peroxide', 'iodine', 'milk'], shake: ['bakingsoda', 'washingsoda', 'epsom', 'cornstarch', 'yeast'] };
  return { start, bed, play, sleep(h) { if (ac) h ? ac.suspend() : ac.resume(); }, toggle() { on = !on; if (out) out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .03); return on; },
    take(k) { play(POUR.shake.includes(k) ? 'shake' : k === 'eggshell' ? 'shells' : 'put', .8, 1); }, pour(k, wet) { if (POUR.cork.includes(k)) play('cork', .7); if (wet) play('pour', .9, 1.1, .15); else play(k === 'eggshell' ? 'shells' : 'powder', .9, 1, .1); },
    found() { play('ring', .5, .8); play('glass', .4, .6); play('glass', .35, 1.2, .1); }, note() { play('glass', .4, .9); }, get ready() { return Object.keys(buf).length; } };
})();
