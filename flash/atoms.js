/* The atoms, with no screen code. Atoms.at(u, cold, t) gives every atom at moment u (0 to 1), so the reaction can be scrubbed both ways.
   Lengths are in ångströms (ten-billionths of a metre). */
const Atoms = (() => {
  const N = 32, D = 2.106, // half the edge of a magnesium oxide cell: the step from a magnesium to its oxygen neighbour
    SIZE = { mg: 1.6, mgIon: .72, o: .73, oIon: 1.4 }, BOND = 1.21;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  /* stages: what the timeline is divided into */
  const STAGE = [0, .18, .38, .62, .88];
  /* start: two packed layers of metal */
  const metal = []; for (let l = 0; l < 2; l++) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) metal.push([(i + ((j + l) % 2) / 2 - 1.75) * 3.2, -4.6 + l * 2.61, (j - 1.5) * 2.77 + (l - .5) * 1.85]);
  /* end: a 4 x 4 x 4 block, magnesium and oxygen taking turns. Partners sit side by side. */
  const mgEnd = [], oEnd = []; for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) for (let x = 0; x < 4; x += 2) { const p = [[x, y, z], [x + 1, y, z]]; if ((x + y + z) % 2) p.reverse(); mgEnd.push(p[0].map(v => (v - 1.5) * D)); oEnd.push(p[1].map(v => (v - 1.5) * D)); }
  const order = [...Array(N).keys()].sort((a, b) => Math.hypot(...mgEnd[a]) - Math.hypot(...mgEnd[b]) || a - b), rank = []; order.forEach((i, k) => rank[i] = k / (N - 1));
  /* oxygen pairs: spread out above the metal */
  const pairs = []; for (let tries = 0; pairs.length < N / 2 && tries < 9999; tries++) { const p = [R(-7, 7), R(1.2, 8.2), R(-6, 6)]; if (pairs.every(q => dist(p, q.c) > 3.1)) { const a = R(0, 6.3), h = R(-.8, .8), k = Math.sqrt(1 - h * h); pairs.push({ c: p, ax: [k * Math.cos(a), h, k * Math.sin(a)], v: [R(-1, 1), R(-.5, .5), R(-1, 1)], ph: R(0, 6.3) }); } }
  /* give every atom the nearest free place, so that paths cross as little as possible */
  function match(from, to) { const m = to.map((_, i) => i); for (let go = true; go;) { go = false; for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) if (dist(from[m[i]], to[i]) + dist(from[m[j]], to[j]) > dist(from[m[j]], to[i]) + dist(from[m[i]], to[j]) + 1e-6) { [m[i], m[j]] = [m[j], m[i]]; go = true; } } return m; }
  const mgFrom = match(metal, mgEnd), oStart = pairs.flatMap(p => [1, -1].map(s => p.c.map((v, i) => v + p.ax[i] * s * BOND / 2))), oFrom = match(oStart, oEnd);
  const jig = Array.from({ length: N * 2 }, () => [R(0, 6.3), R(0, 6.3), R(0, 6.3), R(.8, 1.3)]);
  const give = i => .41 + .15 * rank[i], lock = i => .66 + .17 * rank[i]; // when atom i hands its electrons over, and when it clicks into place

  function pairAt(k, u, cold, t) { const p = pairs[k], a = p.ph + t * .35; let c = p.c.map((v, i) => v + p.v[i] * u * 2 + Math.sin(t * .5 + p.ph + i * 2) * .22), ax = p.ax, hit = 9;
    if (cold) { hit = .1 + .8 * ((k * 7 % 16) / 15); const top = .4, gap = Math.abs(u - hit); c = [p.c[0] * .9 + (u - hit) * p.v[0] * 5, top + Math.min(p.c[1] + 1.6, gap * 26), p.c[2] * .9 + (u - hit) * p.v[2] * 5]; }
    else { const s = Math.sin(a) * .5; ax = [p.ax[0] * Math.cos(s) - p.ax[2] * Math.sin(s), p.ax[1], p.ax[0] * Math.sin(s) + p.ax[2] * Math.cos(s)]; }
    return { c, ax, hit }; }

  /* pairs keep clear of each other: they slide aside instead of passing through */
  function apart(P) { for (let n = 0; n < 12; n++) for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { const a = P[i].c, b = P[j].c, d = dist(a, b); if (d < 3) { const x = a[0] - b[0] || .01, z = a[2] - b[2], h = Math.hypot(x, z) || 1, m = (3 - d) * .3; a[0] += x / h * m; a[2] += z / h * m; b[0] -= x / h * m; b[2] -= z / h * m; } } return P; }
  function at(u, cold = false, t = 0) {
    const mg = [], o = [], e = [], hits = [], heat = cold ? 0 : smooth(.18, .32, u) * (1 - smooth(.72, .95, u)), P = apart(pairs.map((_, k) => pairAt(k, u, cold, t)));
    const shake = (n, amt) => jig[n].slice(0, 3).map((p, i) => Math.sin(t * (5 + i) * jig[n][3] + p) * amt);
    for (let i = 0; i < N; i++) { const s = metal[mgFrom[i]], F = mgEnd[i], G = oEnd[i], amt = .05 + heat * .2 * (1 - smooth(lock(i) - .06, lock(i), u) * .8);
      const k = mgFrom[i], os = P[oFrom[i] >> 1], sg = oFrom[i] % 2 ? -1 : 1, oS = os.c.map((v, q) => v + os.ax[q] * sg * BOND / 2);
      if (cold) { mg.push({ p: s.map((v, q) => v + shake(i, .05)[q]), r: SIZE.mg, q: 0 }); o.push({ p: oS, r: SIZE.o, q: 0 }); continue; }
      const L = F.map(v => v * 1.8), M = G.map(v => v * 1.8), near = smooth(give(i) - .08, give(i), u) * .22, a = smooth(.22 + .06 * rank[i], .42 + .05 * rank[i], u), b = smooth(lock(i) - .1, lock(i), u), sw = smooth(give(i), give(i) + .05, u);
      // the pair first pulls apart along its own line, then each atom heads for its partner
      const split = smooth(.24, .34, u), oGo = smooth(.29 + .05 * rank[i], .45 + .05 * rank[i], u), oA = os.c.map((v, q) => v + os.ax[q] * sg * (BOND / 2 + split * 1.5));
      const mgP = mix(mix(s, mix(L, M, near), a), F, b), oP = mix(mix(oA, mix(M, L, near), oGo), G, b), j1 = shake(i, amt), j2 = shake(i + N, amt);
      mg.push({ p: mgP.map((v, q) => v + j1[q]), r: SIZE.mg + (SIZE.mgIon - SIZE.mg) * sw, q: sw }); o.push({ p: oP.map((v, q) => v + j2[q]), r: SIZE.o + (SIZE.oIon - SIZE.o) * sw, q: sw });
      const show = smooth(.3, .38, u) * (1 - smooth(give(i) + .1, give(i) + .17, u));
      if (show > .01) for (const h of [0, 1]) { const w = smooth(give(i) - .035 + h * .02, give(i) + .035 + h * .02, u), z = t * 2.2 + i + h * Math.PI, orb = (c, r) => [c[0] + Math.cos(z) * r, c[1] + Math.sin(z * .9 + i) * r * .5, c[2] + Math.sin(z) * r], q = mix(orb(mg[i].p, mg[i].r + .35), orb(o[i].p, o[i].r + .3), w); q[1] += Math.sin(w * Math.PI) * 1.1; e.push({ p: q, a: show }); } }
    if (!cold) { const all = [...mg, ...o]; for (let n = 0; n < 5; n++) for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const a = all[i].p, b = all[j].p, need = (all[i].r + all[j].r) * .78, d = dist(a, b); if (d < need) for (let q = 0; q < 3; q++) { const m = (a[q] - b[q]) / (d || 1) * (need - d) * .5; a[q] += m; b[q] -= m; } } } // atoms push each other aside
    if (cold) P.forEach((p, k) => { const age = u - p.hit; if (age > 0 && age < .05) hits.push({ p: [p.c[0], -.3, p.c[2]], a: 1 - age / .05 }); });
    return { mg, o, e, hits, heat }; }
  const hitTimes = pairs.map((_, k) => .1 + .8 * ((k * 7 % 16) / 15)), locks = [...Array(N).keys()].map(lock), gives = [...Array(N).keys()].map(give);
  return { N, D, SIZE, BOND, STAGE, at, smooth, hitTimes, locks, gives };
})();
if (typeof module !== 'undefined') module.exports = Atoms;
