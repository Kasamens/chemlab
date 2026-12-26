/* The chemistry, with no pictures: what is in the bowl decides what it looks like, and adding one thing decides what happens. Tested by `node test.js`. */
const Chem = (() => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const THINGS = {
    vinegar: { name: 'Vinegar', wet: 1, acid: 2, pour: '#efe3b8' }, lemon: { name: 'Lemon juice', wet: 1, acid: 2, pour: '#f2e08a', haze: ['#f0e6ae', .28] },
    cabbage: { name: 'Red cabbage juice', wet: 1, pour: '#5a2078' }, milk: { name: 'Milk', wet: 1, pour: '#fbf6ea' }, peroxide: { name: 'Hydrogen peroxide', wet: 1, pour: '#e6f2f4' }, iodine: { name: 'Iodine', wet: 1, pour: '#7a3208' }, water: { name: 'Water', wet: 1, pour: '#d8eef5' },
    bakingsoda: { name: 'Baking soda', acid: -2, dust: '#ffffff', melts: 1 }, washingsoda: { name: 'Washing soda', acid: -3, dust: '#f2f6f8', melts: 1 }, epsom: { name: 'Epsom salt', dust: '#e9f0f2', melts: 1 },
    cornstarch: { name: 'Cornstarch', dust: '#fffaf0', haze: ['#f8f5ee', .82] }, yeast: { name: 'Yeast', dust: '#c49a62', haze: ['#cdb082', .5] }, eggshell: { name: 'Eggshell', chips: 1 } };
  const DYE = { acid: rgb('#e8265f'), none: rgb('#6a3192'), mild: rgb('#2f62c4'), strong: rgb('#2f9a68') };

  /* everything there is to know about a bowl. list = names, in any order */
  function state(list) {
    const h = Object.fromEntries(list.map(k => [k, true])), wet = list.some(k => THINGS[k].wet), sum = list.reduce((s, k) => s + (THINGS[k].acid || 0), 0);
    const sour = 2 * (!!h.vinegar + !!h.lemon), soda = 2 * !!h.bakingsoda + 3 * !!h.washingsoda, ph = !wet ? 'none' : sum >= 1 ? 'acid' : sum <= -3 ? 'strong' : sum <= -1 ? 'mild' : 'none';
    const s = { list, wet, sum, ph, used: Math.min(sour, soda), // how much acid and soda have cancelled each other
      foam: !!(h.peroxide && h.yeast), shell: !!(h.eggshell && ph === 'acid'), curds: !!(h.milk && ph === 'acid'), cloud: !!(wet && h.epsom && h.washingsoda && sum <= -2) };
    const fresh = h.peroxide && !h.yeast; // yeast uses the peroxide up
    s.iodine = !h.iodine ? null : ph === 'strong' ? 'faded' : h.lemon ? (fresh && ph === 'acid' ? 'back' : 'erased') : 'brown';
    s.ink = !!(h.cornstarch && (s.iodine === 'brown' || s.iodine === 'back')); s.slow = !!(fresh && (h.iodine || soda)); s.look = look(s, h); return s; }

  function look(s, h) { const L = { wet: s.wet ? 1 : 0, col: [1, 1, 1], op: 0, curd: s.curds ? 1 : 0, shell: h.eggshell ? 1 : 0, pile: 0, a: [1, 1, 1], b: [1, 1, 1] };
    if (!s.wet) { const p = s.list.filter(k => THINGS[k].dust).map(k => rgb(THINGS[k].dust)); if (p.length) { L.pile = 1; L.a = p[0]; L.b = p[p.length - 1]; } return L; }
    const haze = s.list.filter(k => THINGS[k].haze).map(k => [rgb(THINGS[k].haze[0]), THINGS[k].haze[1]]); if (h.milk) haze.push(s.curds ? [rgb('#dfe0b4'), .5] : [rgb('#fbf6ea'), .98]); if (s.cloud) haze.push([[1, 1, 1], .86]);
    let clear = 1, sum = 0, c = [0, 0, 0]; for (const [q, w] of haze) { clear *= 1 - w; sum += w; c = c.map((v, i) => v + q[i] * w); } if (sum) L.col = c.map(v => v / sum); L.op = 1 - clear;
    const dye = (d, w) => { const pale = Math.min(.62, L.op * .7), q = d.map(v => v + (1 - v) * pale); L.col = L.col.map((v, i) => v * q[i]); L.op = Math.max(L.op, w); };
    if (h.cabbage) dye(DYE[s.ph], .74); if (s.ink) { L.col = rgb('#141433'); L.op = .97; } else if (s.iodine === 'brown' || s.iodine === 'back') dye(rgb('#a4500e'), .5);
    return L; }

  /* the things worth finding. el = the element the zoom shows */
  const FOUND = {
    fizz: { name: 'Fast fizz', el: 'C', hint: 'Something sour, and a white soda' }, foam: { name: 'Foam tower', el: 'O', hint: 'Something from the medicine cabinet, and something bakers use' },
    pink: { name: 'Purple turns pink', el: 'H', hint: 'Cabbage juice changes colour. Try something sour' }, blue: { name: 'Purple turns blue', hint: 'Cabbage juice, and something from the baking shelf' }, green: { name: 'Purple turns green', hint: 'Cabbage juice, and a stronger soda' },
    curds: { name: 'Milk in pieces', el: 'N', hint: 'Milk does not like sour things' }, cloud: { name: 'A solid from two clear liquids', el: 'Mg', hint: 'Epsom salt, another powder, and water so that they can meet' }, clear: { name: 'The cloud disappears', hint: got => got.cloud ? 'Make the white cloud again: Epsom salt, washing soda and water. Then pour in vinegar or lemon juice' : 'Find the white cloud first. Then you can make it vanish with something sour' },
    shell: { name: 'The vanishing shell', el: 'Ca', hint: 'Breakfast leftovers, and something sour' }, ink: { name: 'Instant ink', el: 'I', hint: 'A brown liquid, and a powder that thickens sauces' }, erase: { name: 'The colour eraser', hint: 'Iodine is brown. A fruit can change that' },
    fade: { name: 'Iodine in hiding', hint: 'Iodine, and the strongest soda in the house' }, clock: { name: 'The ink comes back', hint: 'Make ink, erase it with a fruit, then open the medicine cabinet again' },
    back: { name: 'Purple comes back', hint: 'Turn cabbage juice pink with vinegar, then cancel the vinegar with the soda from the cupboard' },
    unclump: { name: 'The lumps let go', hint: 'Split some milk with vinegar, then add the soda from the cupboard' } };

  /* what happens when x goes into the bowl. The first event is the one to talk about */
  function add(list, x) {
    const a = state(list), b = state([...list, x]), had = k => list.includes(k), h = k => b.list.includes(k), ev = [], out = { before: a, after: b, ev, foam: 0, foamCol: null, bubbles: 0, wait: 0 }, N = THINGS[x].name; const say = (id, title, text, zoom) => ev.push({ id, title, text, zoom: zoom || id });
    if (b.ink && !a.ink && b.iodine === 'back') { say('clock', 'The ink comes back', 'The vitamin C in the lemon ran out. After that, nothing could hold the colour back.'); out.wait = 4; }
    else if (b.iodine === 'back' && a.iodine !== 'back') { say(null, 'The brown comes back', 'Peroxide turns the hidden iodine brown again. With cornstarch in the bowl this would be more dramatic.', 'clock'); out.wait = 3; }
    if (b.foam && !a.foam) { say('foam', 'It foams right up', 'Yeast breaks hydrogen peroxide apart. The bubbles are full of oxygen.'); out.foam = 1; }
    if (a.cloud && !b.cloud) { say('clear', 'The cloud disappears', 'The acid breaks the white solid apart again, and it fizzes as it goes.'); out.foam = .3; }
    if (b.used > a.used) { if (!ev.length) say('fizz', 'It fizzes', 'The sour liquid and the soda react at once. The bubbles are carbon dioxide, the gas you breathe out.'); out.foam = Math.max(out.foam, .28 + .09 * (b.used - a.used)); }
    if (b.ink && !a.ink && b.iodine !== 'back') a.iodine === 'faded' ? say('ink', 'The ink is back', 'The soda was hiding the iodine. With the soda cancelled out, it colours the starch again.') : say('ink', 'Blue-black, like ink', 'Iodine slips inside the coiled starch, and together they look almost black.');
    if (b.iodine === 'erased' && a.iodine !== 'erased' && !(a.iodine === 'faded')) say('erase', a.ink ? 'The ink is gone' : 'The brown is gone', 'Vitamin C in the lemon changes iodine into a form that has no colour.');
    if (b.iodine === 'faded' && a.iodine !== 'faded') say('fade', a.ink ? 'The ink fades' : 'The brown fades', 'Washing soda splits the iodine into colourless pieces. It is still in there. Something sour could bring it back.');
    if (b.iodine === 'brown' && a.iodine === 'faded' && !b.ink) say(null, 'The brown is back', 'The sour liquid cancelled the soda, and the iodine pieces joined up again.', 'fade');
    if (b.cloud && !a.cloud) say('cloud', 'A solid appears', 'Both powders had dissolved. When they met, they made a new white solid that cannot dissolve.');
    if (b.curds && !a.curds) say('curds', 'The milk splits', 'The acid makes tiny bits of protein in the milk clump together. This is how cheese starts.');
    if (a.curds && !b.curds) { say('unclump', 'The lumps let go', 'With the acid cancelled out, the milk protein spreads out again.'); if (ev[0].id === 'fizz') ev[0].zoom = 'unclump'; }
    if (b.shell && !a.shell) { say('shell', 'The shell is dissolving', 'Tiny bubbles grow on the eggshell. Leave a whole egg in vinegar for a day and the shell is gone.'); out.bubbles = Math.max(out.bubbles, .5); }
    if (h('cabbage') && b.ph !== (had('cabbage') ? a.ph : 'none')) { const c = b.ph;
      if (c === 'acid') say('pink', 'It turns pink', 'Red cabbage juice shows how sour something is. Pink means acid.'); else if (c === 'mild') say('blue', 'It turns blue', 'Blue means the opposite of sour. Chemists call that a base.'); else if (c === 'strong') say('green', 'It turns green', 'Green means a stronger base than blue. Washing soda is much stronger than baking soda.');
      else say('back', 'Back to purple', 'The acid and the soda have cancelled each other out.');
      if (had('cabbage') && b.used > a.used) { out.mix = [a.ph, b.ph]; if (ev[0].id === 'fizz') ev[0].zoom = 'back'; } }
    if (!ev.length && b.slow && !a.slow) { say(null, 'A few tiny bubbles', 'The peroxide is falling apart, but slowly. Something in the cupboard would speed it up.', 'foam'); out.bubbles = .35; }
    if (!list.length) return say(null, N, THINGS[x].wet ? 'Now add something to it.' : 'Now add something to it. A liquid helps things meet.', null), ev[0].zoom = null, out;
    if (!ev.length) {
      if (h('peroxide') && (h('vinegar') || h('lemon')) && (x === 'peroxide' || THINGS[x].acid > 0)) say(null, 'Nothing you can see', 'But do not mix these two for real. They slowly make an acid that burns your eyes and lungs.', 'nothing');
      else if (!b.wet) say(null, 'Nothing happens', 'Dry grains just lie next to each other. Add a liquid so that they can meet.', 'nothing');
      else if (x === 'cornstarch') say(null, 'It turns cloudy', 'Cornstarch does not dissolve in cold liquid. The grains just float around.', 'nothing');
      else if (THINGS[x].melts || (!a.wet && list.some(k => THINGS[k].melts))) say(null, h('milk') ? 'Nothing you can see' : 'It dissolves', 'The powder is still there, in pieces far too small to see.', 'dissolve');
      else if (['cabbage', 'milk', 'iodine'].includes(x) || (h('cabbage') && THINGS[x].haze)) say(null, 'Only the colours blend', 'It looks different, but nothing new was made.', 'nothing');
      else say(null, 'Nothing happens', x === 'water' ? 'Water only thins it out.' : 'They mix, but neither one changes the other.', 'nothing'); }
    return out; }
  return { THINGS, FOUND, state, add, rgb };
})();
if (typeof module !== 'undefined') module.exports = Chem;
