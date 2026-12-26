/* What gets tried in here, so that the game can be made better: one anonymous summary per visit, and what players choose to tell us.
   Nothing about the player: no name, no address, nothing that would recognise them the next time. The page "What is counted" explains it and has the off switch.
   Only the public website sends anything. The other end is src/chemlab.js in the schreinwacht-net repository (page: /stats/chemlab). It takes any id that is a short lower case word, so new things need no change there. */
const Log = (() => {
  const VER = '20261226b', live = location.hostname === 'kasamens.github.io' && !navigator.webdriver, server = self.CHEMLAB_SERVER ?? (live ? 'https://schreinwacht-net.kam247.workers.dev/chemlab' : ''), WORDS = 500, ASK = 5, PAUSE = 60000;
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; }, newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => (b % 36).toString(36)).join('');
  const isOn = () => { const own = keep('chemlab-log'); return own ? own === 'on' : !navigator.globalPrivacyControl; };
  let v = null, sent = '', where = () => 'room', count = () => 0, last = 0, draw = null, touch = matchMedia('(pointer:coarse)').matches ? 1 : 0;
  const blank = () => ({ id: newId(), fresh: 1, had: 0, ms: 0, last: 'look', taken: [], mixes: new Map(), found: [], els: [], zooms: new Map(), flash: 0 });
  const secs = () => Math.min(36000, Math.round(v.ms / 1000)), cap = n => Math.min(999, n);
  /* time counts while someone is doing something: a pause of more than a minute counts as a minute */
  function awake() { const now = performance.now(); if (v) v.busy = true; if (v && last) v.ms += Math.min(PAUSE, now - last); last = now; }
  for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, awake, { capture: true, passive: true });
  addEventListener('pointerdown', e => { touch = e.pointerType === 'mouse' ? 0 : 1; }, { capture: true, passive: true });
  function did(what) { if (!v) return; awake(); v.last = what; }
  function begin(now) { v = blank(); sent = ''; last = performance.now(); draw = { last: 0, time: 0, n: 0, secTime: 0, secN: 0, secs: 0, slow: 0 }; v.had = count(); v.fresh = now ? 1 : 0; }
  const zoomOf = id => { let z = v.zooms.get(id); if (!z) v.zooms.set(id, z = [0, 0, 0, 0]); return z; };
  function send() { if (!v || !v.busy || !server || !isOn()) return; const seen = draw.secs >= 3;
    const m = { id: v.id, ver: VER, secs: secs(), touch, fresh: v.fresh, had: v.had, have: count(), left: where(), last: v.last, flash: Math.min(99, v.flash), fps: seen ? Math.min(250, Math.round(draw.n * 1000 / draw.time)) : null, slow: seen ? Math.round(1000 * draw.slow / draw.secs) : null,
      taken: v.taken.slice(0, 60), mixes: [...v.mixes].slice(0, 80).map(([k, [n, did]]) => [k.split(','), cap(n), did]), found: v.found.slice(0, 60), els: v.els.slice(0, 60), zooms: [...v.zooms].slice(0, 60).map(([k, z]) => [k, ...z.map(cap)]) };
    const text = JSON.stringify(m); if (text === sent) return; try { if (navigator.sendBeacon(server + '/visit', text)) sent = text; } catch {} }
  /* leaving: the time since the last touch counts too, but leaving alone is not doing something */
  function stop() { const now = performance.now(); if (v && last) v.ms += Math.min(PAUSE, now - last); last = 0; send(); }
  addEventListener('pagehide', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else last = performance.now(); });

  /* ---------- the pages in the paper dialog, and the small strip that asks ---------- */
  const $ = id => document.getElementById(id), strip = () => $('ask'); let thumb = null, noteId = '', put = () => {};
  const thumbs = now => `<span role="group" aria-label="How is the game?">${[[1, 'Good'], [0, 'Not so good']].map(([k, n]) => `<button data-thumb="${k}" aria-pressed="${k === now}">${n}</button>`).join('')}</span>`;
  const links = () => '<p class="foot"><button data-page="feedback">Tell us what you think</button><button data-page="privacy">What is counted</button></p>';
  const test = '<p>This is the private copy of the game, so nothing is sent from here.</p>';
  function privacy() { return `<h2>What is counted</h2>
    <p>When you leave, the game sends a short summary of your visit, so that it can be made better.</p>
    <p><b>Sent:</b> what you took and mixed, which surprises, elements and zooms you found and after how long, what you did in a zoom, the last thing you did, how long you played, whether you had played before, whether you play by touch, and how smoothly it ran.</p>
    <p><b>Never sent:</b> your name, or anything that would recognise you or this device the next time. The summaries are kept at Cloudflare. Your internet address reaches Cloudflare, as it does any website you open, but it is not saved with them.</p>
    <p>Feedback is separate. It is only sent when you press Send.</p>${server ? '' : test}
    <p class="foot"><button data-log="on" aria-pressed="${isOn()}">Counting on</button><button data-log="off" aria-pressed="${!isOn()}">Counting off</button></p><p>Your choice is remembered on this device.</p>`; }
  function feedback() { return `<h2>How is the game?</h2><div class="foot" id="fbThumbs">${thumbs(thumb)}</div>
    <label for="fbText">Want to say more? What was fun, confusing or broken?</label><textarea id="fbText" rows="4" maxlength="${WORDS}" autocomplete="off"></textarea>
    <p class="foot"><button id="fbSend" class="go2">Send</button><span id="fbNote" role="status"></span></p>
    <p class="fine">Please leave out names, phone numbers and other personal details. The maker of the game reads this on a private page. It is sent with the game version and whether you play by touch, and kept at Cloudflare until the maker deletes it. Your internet address is only used for a moment to stop spam and is not saved, so the maker cannot see who wrote it.</p>`; }
  function wire(root) {
    root.querySelectorAll('[data-page]').forEach(b => b.onclick = () => put(b.dataset.page));
    root.querySelectorAll('[data-log]').forEach(b => b.onclick = () => { const on = b.dataset.log === 'on', was = isOn(); keep('chemlab-log', b.dataset.log); if (on !== was) begin(!count()); if (!on) v = null; root.querySelectorAll('[data-log]').forEach(q => q.setAttribute('aria-pressed', q === b)); });
    const text = root.querySelector('#fbText'); if (!text) return; const go = root.querySelector('#fbSend'), note = root.querySelector('#fbNote'), can = () => { go.disabled = thumb === null && !text.value.trim(); };
    const mark = () => root.querySelectorAll('[data-thumb]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.thumb === thumb); b.onclick = () => { thumb = thumb === +b.dataset.thumb ? null : +b.dataset.thumb; both(); }; }), both = () => { mark(); can(); }; both(); text.oninput = can;
    go.onclick = async () => { go.disabled = true; note.textContent = 'Sending…'; noteId ||= newId(); let code = 0; // the same id when trying again, so nothing arrives twice
      if (!server) code = 204; else try { code = (await fetch(server + '/feedback', { method: 'POST', body: JSON.stringify({ id: noteId, thumb, text: text.value.trim(), ver: VER, touch }), signal: AbortSignal.timeout?.(10000) })).status; } catch {}
      if (code !== 204) { note.textContent = code === 429 ? 'Too much feedback is coming in right now. Please try again later.' : 'That did not get through. Check your connection and try again.'; can(); return; }
      thumb = null; noteId = ''; keep('chemlab-ask', 'done'); root.innerHTML = `<h2>Thank you!</h2><p>That helps to make the game better.</p>${server ? '' : test}`; }; }
  function show(html, wired) { const s = strip(); s.innerHTML = html + '<button class="x" aria-label="Close">×</button>'; s.hidden = false; s.querySelector('.x').onclick = () => { s.hidden = true; }; wired(s); }
  /* the first visit says once that things are counted; later, after a few surprises, the game asks once how it is */
  function tell() { if (keep('chemlab-told') || !isOn()) return; show('<span>This game counts what gets mixed, without names.</span><button data-page="privacy">What is counted</button>', s => { wire(s); }); keep('chemlab-told', 'yes'); }
  function maybeAsk() { if (keep('chemlab-ask') || count() < ASK) return; keep('chemlab-ask', 'asked'); show(`<b>How is the game?</b>${thumbs(null)}`, s => s.querySelectorAll('[data-thumb]').forEach(b => b.onclick = () => { thumb = +b.dataset.thumb; s.hidden = true; put('feedback'); })); }
  const hush = () => { strip().hidden = true; };

  return { links, wire, maybeAsk, hush, did, pages: { privacy, feedback },
    start(o) { ({ where, count, put } = o); if (isOn()) begin(o.fresh); tell(); },
    take(k) { did('take ' + k); v && v.taken.push(k); },
    /* l: everything in the bowl. nothing: no reaction came of it */
    mix(l, nothing) { did('mix'); if (!v || l.length < 2) return; const k = [...l].sort().join(), m = v.mixes.get(k) || [0, nothing ? 0 : 1]; m[0]++; v.mixes.set(k, m); },
    found(id) { v && !v.found.some(f => f[0] === id) && v.found.push([id, secs()]); },
    element(s) { v && !v.els.some(f => f[0] === s) && v.els.push([s, secs()]); },
    zoom(id) { did('zoom ' + id); if (v) zoomOf(id)[0]++; },
    /* the key step of a zoom: moved by hand, or by "Show me" */
    hand(id, shown) { did(shown ? 'show' : 'hand'); if (v) zoomOf(id)[shown ? 2 : 1]++; },
    ended(id) { if (v) zoomOf(id)[3]++; },
    flash() { did('flash'); if (v) v.flash++; },
    /* pictures per second in the zoom, and seconds with fewer than 50. Gaps of a second and more are a covered page */
    drawn(at, zooming) { const d = draw; if (!d) return; const gap = at - d.last; d.last = at; if (!zooming || gap <= 0 || gap >= 1000) return; d.time += gap; d.n++; d.secTime += gap; d.secN++; if (d.secTime >= 1000) { d.secs++; if (d.secN * 1000 / d.secTime < 50) d.slow++; d.secTime = d.secN = 0; } },
    send, get now() { return v; } }; // for tests
})();
