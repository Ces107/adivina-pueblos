/* Adivina los pueblos: the map of a province (write the names, or touch the place) and the town of the day. No library, nothing leaves the phone but a count. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), FONT = 'Rotulo, "Arial Narrow", Arial, sans-serif';
  let INK = '#14150f', PAPER = '#e7eae4', LAND = '#fcfdfb', RED = '#c9301c';   // a newspaper's page brings its own (D.paper, tools/press.py)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k, or) { try { return JSON.parse(localStorage.getItem('adivina:' + k)) || or; } catch (e) { return or; } }, set(k, v) { try { localStorage.setItem('adivina:' + k, JSON.stringify(v)); } catch (e) { /* a closed store: the game goes on without memory */ } } };
  // the words of the maps; a page in another language brings its own (WORDS in build.py)
  const X = { copied: 'Texto copiado', both: 'Texto copiado e imagen guardada', nosend: 'No se ha podido enviar', already: '{t} ya está en el mapa', many: 'Hay {n} que empiezan así', none: 'No hay ninguno con ese nombre {at}', of: 'de {N}', restart: 'Empezar de nuevo', others: 'Buscar otros {n}', sure: '¿Borrar los {n}? Toca otra vez',
    all: 'Has puesto los {N} {u} {d}', some: 'Has puesto {n} de los {N} {u} {d}', iall: 'He puesto los {N} {u} {d}', isome: 'He puesto {n} de los {N} {u} {d}', right: 'Has encontrado {n} de {N} a la primera.', far: 'Llevas {n} de los {N}.', found: 'Has encontrado los {N} {u} {d}.', iright: 'He encontrado {n} de {N} {u} {d} en el mapa, a la primera', ifar: 'He encontrado {n} de los {N} {u} {d} en el mapa', you: '¿Cuántos sabes tú?',
    where: '¿Dónde está {t}?', touched: 'Has tocado {t}', beside: 'Has tocado {t}. Es el de al lado', here: 'Estaba aquí. Has tocado {t}', pic: 'de {N} {u}' };
  const said = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  let page = 0;   // which page is counted: 0 the front page, the others in build.py
  const ours = new URLSearchParams(location.search).get('nosotros'); if (ours !== null) { store.set('nosotros', ours === '0' ? 0 : 1); }   // our own phones and computers open ?nosotros=1 once and are not counted any more
  const SRC = (() => {   // where the visitor comes from: one word, never the address
    const de = new URLSearchParams(location.search).get('de'); if (['wa', 'fb', 'tt', 'ig', 'yt', 'g', 'press', 'link'].includes(de)) { return de; } let h = ''; try { h = new URL(document.referrer).hostname; } catch (e) { return 'direct'; }
    const w = [['fb', /(^|\.)(facebook\.com|fb\.me)$/], ['wa', /(^|\.)(whatsapp\.com|wa\.me)$/], ['tt', /(^|\.)tiktok\.com$/], ['ig', /(^|\.)instagram\.com$/], ['yt', /(^|\.)(youtube\.com|youtu\.be)$/], ['g', /(^|\.)google\.[a-z.]+$/]].find((x) => x[1].test(h)); return w ? w[0] : 'link';
  })();
  function tell(ev, how) { if (location.hostname !== 'cesio.es' || store.get('nosotros', 0)) { return; } try { navigator.sendBeacon('https://gamekit-api.onrender.com/v1/city/web', new Blob([JSON.stringify({ ev, how, city: 'adivina', block: page, src: SRC })], { type: 'text/plain' })); } catch (e) { /* not counted */ } }
  const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const tight = (s) => s.replace(/ /g, '');
  const bare = (s) => { const r = s.replace(/^(el|la|los|las|l|els|les|lo|es|sa|ses|s|a|o|as|os|en) /, ''); return r.length > 1 ? r : s; };

  // the part of the screen that is left over the keyboard
  function room() {
    const v = window.visualViewport, h = v ? v.height : innerHeight, el = document.documentElement, typing = document.activeElement && document.activeElement.tagName === 'INPUT' && innerWidth < 900 && h < 600;
    el.style.setProperty('--vh', Math.round(h) + 'px'); el.classList.toggle('typing', !!typing);
    if (typing) { scrollTo(0, 0); }
  }
  if (window.visualViewport) { visualViewport.addEventListener('resize', room); }
  addEventListener('resize', room); document.addEventListener('focusin', () => setTimeout(room, 60)); document.addEventListener('focusout', () => setTimeout(room, 60)); room();

  // ---------------- sending ----------------
  let noteT = 0;
  function note(text) { const n = $('note'); n.textContent = text; n.hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { n.hidden = true; }, 2600); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) { throw e; } }
  }
  async function send(text, canvas) {
    tell('share');
    const phone = matchMedia('(pointer: coarse)').matches;
    try {
      const blob = canvas && await new Promise((ok) => canvas.toBlob(ok, 'image/png')), file = blob && new File([blob], 'mi-mapa.png', { type: 'image/png' });
      if (phone && navigator.share) { await navigator.share(file && navigator.canShare && navigator.canShare({ files: [file] }) ? { text, files: [file] } : { text }); return; }
      await copy(text); note(blob ? X.both : X.copied);
      if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mi-mapa.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    } catch (e) { if (!e || e.name !== 'AbortError') { note(X.nosend); } }
  }
  function book(slug) {   // slug: the town of the day
    every(slug);
    if ($('light')) { $('light').hidden = false; }
    const B = window.BOOK, el = $('book');
    if (!el || !B || !B.url) { return; }
    el.href = B.url; el.hidden = false; el.addEventListener('click', () => tell('book', 'enigmas'), { once: true });
  }
  // the book «Todos los pueblos de España», above the other one: after the town of the day, its own page; on a map, one line. /pueblos/book-page.js has its address and shows nothing while it is empty
  const EVERY = { es: 'Todos los pueblos de España, nuestro libro con el plano de los 8.132 municipios, en Amazon', gl: 'Todos los pueblos de España, o noso libro co plano dos 8.132 municipios (en castelán), en Amazon', ca: 'Todos los pueblos de España, el nostre llibre amb el plànol dels 8.132 municipis (en castellà), en Amazon' };
  let asked = false; async function every(slug) {
    const el = $('book'); if (!el || asked) { return; } asked = true;
    try {
      await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/pueblos/book-page.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
      const B = window.BookPage, u = B.href(); if (!u) { return; } let a = null;
      if (slug) { a = await B.town(slug).then((t) => B.card(t, { tell })).catch(() => null); }
      if (!a) { a = document.createElement('a'); a.className = 'book'; a.href = u; a.target = '_blank'; a.rel = 'noopener'; const s = document.createElement('span'); s.textContent = EVERY[document.documentElement.lang.slice(0, 2)] || EVERY.es; a.append(s); a.addEventListener('click', () => tell('book', 'todos')); B.seen(a, tell); }
      const p = document.createElement('p'); p.id = 'every'; p.append(a); el.before(p); setTimeout(room, 80);
    } catch (e) { asked = false; /* without it the page is as it was */ }
  }

  // ================================================================ a province ================================================================
  function province(D) {
    Object.assign(X, D.words || {}); const N = D.T.length, me = { N, u: D.u || 'pueblos', d: D.d, at: D.at }, tx = (k, o) => said(X[k], { ...me, ...o }), BASQUE = /^(01|20|31|48)/;
    const A = D.A.map((a) => { const o = new Float64Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o[i] = x; o[i + 1] = y; } return o; });
    const side = A.map(() => []);
    const shape = (refs, who) => {
      const p = new Path2D();
      for (const poly of refs) { for (const ring of poly) { let first = true; for (const r of ring) {
        const a = A[r < 0 ? ~r : r], n = a.length; if (who >= 0) { side[r < 0 ? ~r : r].push(who); }
        for (let i = 0; i < n; i += 2) { const j = r < 0 ? n - 2 - i : i; if (first) { p.moveTo(a[j], a[j + 1]); first = false; } else if (i) { p.lineTo(a[j], a[j + 1]); } }
      } p.closePath(); } }
      return p;
    };
    const T = D.T.map((t, i) => ({ i, id: t[0], name: t[1], more: t[2] ? t[2].split('|') : [], x: t[3], y: t[4], r: t[5], path: shape(t[6], i), slug: t[7], pop: t[8] || 0, say: D.first ? t[1].split('/')[0] : t[1].split('/').pop() }));
    const rest = D.X.map((x) => shape(x, -1)), lines = A.map((a) => { const p = new Path2D(); for (let i = 0; i < a.length; i += 2) { if (i) { p.lineTo(a[i], a[i + 1]); } else { p.moveTo(a[0], a[1]); } } return p; });
    const next = T.map(() => new Set()); for (const s of side) { if (s.length > 1 && s[0] !== s[1]) { next[s[0]].add(s[1]); next[s[1]].add(s[0]); } }

    // ---------------- names ----------------
    const K1 = new Map(), K2 = new Map(), words = [], put = (m, k, i) => { if (k.length > 1) { const l = m.get(k) || []; if (!l.includes(i)) { l.push(i); } m.set(k, l); } };
    const sound = (k) => k.replace(/^sant(?=[bcdfgjlmnpqrv])/, 'san').replace(/tx|ch/g, '%').replace(/tz/g, 's').replace(/h/g, '').replace(/ll/g, 'y').replace(/[vw]/g, 'b').replace(/qu(?=[ei])|k|c(?![ei])/g, 'k').replace(/[zc]/g, 's').replace(/gu(?=[ei])/g, 'g').replace(/g(?=[ei])/g, 'j').replace(/n(?=[pb])/g, 'm').replace(/y$/, 'i').replace(/(.)\1/g, '$1');
    const S1 = new Map(), S2 = new Map(), only = (l) => (l && l.length === 1 ? l : null);   // S1, S2: by their sound, the names and the other names
    for (const t of T) {
      const v = t.name.replace(/\(.*?\)/g, ' ').split('/'); if (BASQUE.test(t.id)) { for (const x of [...v]) { if (x.includes('-')) { v.push(...x.split('-')); } } } v.push(...t.name.split('/').map((x) => x.replace(/[()]/g, ' ')), t.name.replace(/[()]/g, ' '));
      for (const x of v) { const p = plain(x), b = bare(p); for (const k of [p, b]) { put(K1, tight(k), t.i); put(S1, sound(tight(k)), t.i); words.push([k, t.i]); } }
      for (const x of t.more) { for (const y of x.split('/')) { const p = plain(y); for (const k of [p, bare(p)]) { put(K2, tight(k), t.i); put(S2, sound(tight(k)), t.i); } } }
    }
    const keys = [...K1.keys()];
    const look = (m, q) => [...new Set([...(m.get(tight(q)) || []), ...(bare(q) === q ? [] : m.get(tight(bare(q))) || [])])];
    function far(a, b, max) {   // how many letters are different, a swap counts one
      if (Math.abs(a.length - b.length) > max) { return 9; }
      let p2 = [], p1 = Array.from({ length: b.length + 1 }, (_, i) => i);
      for (let i = 1; i <= a.length; i++) { const c = [i]; let low = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(p1[j] + 1, c[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) { v = Math.min(v, p2[j - 2] + 1); } c[j] = v; low = Math.min(low, v); } if (low > max) { return 9; } p2 = p1; p1 = c; }
      return p1[b.length];
    }
    // -> { take: [towns], keep: a longer name may follow, many: how many begin so, none }
    function read(q, done) {
      const k = tight(q), longer = keys.some((x) => x.length > k.length && x.startsWith(k) && K1.get(x).some((i) => !found.has(i))), l1 = look(K1, q);
      if (l1.length && (l1.some((i) => !found.has(i)) || !longer || done)) { return { take: l1, keep: longer }; }
      const l2 = look(K2, q);   // another name that two towns share says nothing
      if (l2.length === 1 && (done || !longer)) { return { take: l2 }; }
      if (!done || k.length < 3) { return {}; }
      const s = S1.get(sound(k)) || S1.get(sound(tight(bare(q)))) || only(S2.get(sound(k))) || only(S2.get(sound(tight(bare(q))))); if (s) { return { take: s }; }
      const m = q.split(' ').length, h = sound(k), w = [...new Set(words.filter(([x]) => { const p = x.split(' '); return p.length > m && sound(p.slice(0, m).join('')) === h; }).map((x) => x[1]))];
      if (w.length === 1 && k.length > 3) { return { take: w }; }
      if (w.length > 1) { return { many: w.length }; }
      if (longer && done !== 'enter') { return {}; }
      const max = k.length > 9 ? 2 : k.length > 4 ? 1 : 0; let best = max + 1, who = [];
      if (max) { for (const x of keys) { const d = far(k, x, max); if (d < best) { best = d; who = [...K1.get(x)]; } else if (d === best && d <= max) { who.push(...K1.get(x)); } } }
      who = [...new Set(who)];
      return who.length === 1 ? { take: who } : { none: true };
    }

    // ---------------- the map ----------------
    const cv = $('map'), g = cv.getContext('2d'), found = new Map(), view = { k: 1, x: 0, y: 0 };   // found: town -> 1 black, 2 grey lines, 3 red
    let W = 0, H = 0, dpr = 1, fit = 1, tag = null, spread = null, frame = 0, mode = 'write', shown = false, lamp = -1;
    const edge = 9, asked = () => { if (!frame) { frame = requestAnimationFrame(() => { frame = 0; draw(g, W, H, dpr, view, true); if (spread) { asked(); } }); } };
    const base = (w, h) => Math.min((w - 2 * edge - 14) / D.w, (h - 2 * edge - 14) / D.h);
    function size() {
      const b = cv.parentNode.getBoundingClientRect(); if (!b.width || !b.height) { return; }
      dpr = Math.min(2.5, devicePixelRatio || 1); W = b.width; H = b.height; const was = [W, H].join(); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (was !== corner.of) { corner.of = was; corner(); } hold(); asked();
    }
    // the two buttons of the map go where there is no land under them; if every corner has some, the map leaves them a strip
    let pr = 0, pb = 0;
    function corner() {
      const lens = $('in').parentNode, off = innerWidth >= 900 ? 26 : 16, gap = 5, free = (x, y, w, h) => {
        const P = place(W, H, fit, { k: 1, x: 0, y: 0 }, true), l = (x - gap - P.x) / P.s, t = (y - gap - P.y) / P.s, z = (x + w + gap - P.x) / P.s, b = (y + h + gap - P.y) / P.s;
        for (const s of T) { for (const poly of D.T[s.i][6]) { for (const q of poly[0]) { const a = A[q < 0 ? ~q : q]; for (let i = 0; i < a.length; i += 2) { const j = Math.min(i + 2, a.length - 2); if (Math.max(a[i], a[j]) > l && Math.min(a[i], a[j]) < z && Math.max(a[i + 1], a[j + 1]) > t && Math.min(a[i + 1], a[j + 1]) < b) { return false; } } } } }
        g.setTransform(1, 0, 0, 1, 0, 0); return !T.some((s) => g.isPointInPath(s.path, (l + z) / 2, (t + b) / 2));
      };
      const set = (right, low, flat) => { lens.style.cssText = (right ? 'right:' : 'left:') + off + 'px;' + (right ? 'left' : 'right') + ':auto;' + (low ? 'bottom:' : 'top:') + (off + 2) + 'px;' + (low ? 'top' : 'bottom') + ':auto;grid-auto-flow:' + (flat ? 'column' : 'row'); };
      pr = pb = 0; fit = base(W, H);
      for (const [right, low] of [[1, 1], [0, 1], [1, 0], [0, 0]]) { for (const flat of [0, 1]) { const w = flat ? 90 : 42, h = flat ? 42 : 90; if (free(right ? W - off - w : off, low ? H - off - 2 - h : off + 2, w, h)) { set(right, low, flat); return; } } }
      const strip = 42 + off - edge, side = base(W - strip, H), under = base(W, H - strip); if (side > under) { pr = strip; fit = side; } else { pb = strip; fit = under; } set(1, 1, side <= under);
    }
    function hold() { const k = view.k, mx = Math.max(0, (D.w * fit * k - W) / 2 + 120), my = Math.max(0, (D.h * fit * k - H) / 2 + 120); view.x = k > 1.01 ? Math.max(-mx, Math.min(mx, view.x)) : 0; view.y = k > 1.01 ? Math.max(-my, Math.min(my, view.y)) : 0; cv.style.touchAction = k > 1.01 ? 'none' : 'pan-y'; $('out').disabled = k <= 1.01; }
    const place = (w, h, f, v, live) => ({ s: f * v.k, x: (w - (live ? pr : 0)) / 2 + v.x - D.w * f * v.k / 2, y: (h - (live ? pb : 0)) / 2 + v.y - D.h * f * v.k / 2 });
    const hatches = {};
    function hatch(c, colour, d) {   // pencil strokes
      const key = colour + d; if (hatches[key]) { return hatches[key]; }
      const n = Math.round(6 * d), t = document.createElement('canvas'); t.width = t.height = n; const q = t.getContext('2d'); q.strokeStyle = colour; q.lineWidth = 1.7 * d; q.lineCap = 'square';
      for (const o of [-n, 0, n]) { q.beginPath(); q.moveTo(o, n); q.lineTo(o + n, 0); q.stroke(); }
      return (hatches[key] = c.createPattern(t, 'repeat'));
    }
    function draw(c, w, h, d, v, live) {
      const P = place(w, h, live ? fit : base(w, h), v, live), to = () => c.setTransform(d * P.s, 0, 0, d * P.s, d * P.x, d * P.y), px = 1 / P.s;
      c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = PAPER; c.fillRect(0, 0, w, h); to(); c.lineJoin = 'round';
      c.fillStyle = LAND; for (const t of T) { c.fill(t.path); } for (const x of rest) { c.fill(x); }
      for (const [i, how] of found) {
        const t = T[i]; if (!live && how === 3) { continue; }   // the picture that is sent does not give the answers
        if (how === 1) {
          c.fillStyle = INK;
          if (live && spread && spread.i === i) { const q = Math.min(1, (performance.now() - spread.t) / 420), e = 1 - (1 - q) ** 3; c.save(); c.clip(t.path); c.beginPath(); c.arc(t.x, t.y, e * spread.far, 0, 7); c.fill(); c.restore(); if (q >= 1) { spread = null; } } else { c.fill(t.path); }
        } else { c.save(); c.clip(t.path); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = hatch(c, how === 3 ? RED : INK, d); c.fillRect(0, 0, w * d, h * d); c.restore(); }
      }
      const thin = Math.max(0.55, Math.min(1.1, 0.5 + v.k * 0.12)) * px, dark = (i) => found.get(i) === 1;
      for (let i = 0; i < lines.length; i++) {
        const s = side[i], both = s.length > 1 && dark(s[0]) && dark(s[1]), red = live && s.some((x) => found.get(x) === 3), out = s.length < 2 || (D.m && T[s[0]].id.slice(0, 2) !== T[s[1]].id.slice(0, 2));
        c.strokeStyle = both ? (out ? '#9a9c93' : '#5d5f56') : red ? RED : INK; c.lineWidth = out ? thin * 1.9 : thin; c.stroke(lines[i]);
      }
      if (live && lamp >= 0) { c.strokeStyle = RED; c.lineWidth = 3 * px; c.stroke(T[lamp].path); }
      c.setTransform(d, 0, 0, d, 0, 0); if (live) { names(c, P, w, h, live); } ruler(c, P, w, h);
      if (live && tag) { label(c, P, w, h); }
    }
    function names(c, P, w, h, live) {
      c.textAlign = 'center'; c.textBaseline = 'middle'; const f = live ? 13 : 19; c.font = f + 'px ' + FONT;
      for (const [i, how] of found) {
        const t = T[i], x = t.x * P.s + P.x, y = t.y * P.s + P.y, r = t.r * P.s;
        if (r < f * 0.62 || x < 0 || y < 0 || x > w || y > h || (tag && live && tag.i === i)) { continue; }
        const l = split(t.say), wide = Math.max(...l.map((s) => c.measureText(s).width)), tall = l.length * f; if (Math.hypot(wide, tall) > r * 2.5) { continue; }
        if (how !== 1) { c.lineWidth = 5; c.strokeStyle = LAND; l.forEach((s, j) => c.strokeText(s, x, y + (j - (l.length - 1) / 2) * f)); }
        c.fillStyle = how === 1 ? LAND : how === 3 ? RED : INK; l.forEach((s, j) => c.fillText(s, x, y + (j - (l.length - 1) / 2) * f));
      }
    }
    function split(s) { if (s.length < 9 || !s.includes(' ')) { return [s]; } const w = s.split(' '); let best = [s], low = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length); if (m < low) { low = m; best = [a, b]; } } return best; }
    function label(c, P, w, h) {   // the name just written, at its place
      const t = T[tag.i], x = t.x * P.s + P.x, y = t.y * P.s + P.y; c.font = '19px ' + FONT; c.textAlign = 'left'; const m = c.measureText(t.say).width + 16, r = Math.max(4, Math.min(16, t.r * P.s)), lx = Math.max(edge + 3, Math.min(w - m - edge - 3, x - m / 2)), up = y - r - 38 > edge, ly = up ? y - r - 38 : y + r + 10;
      c.fillStyle = tag.red ? RED : INK; c.strokeStyle = LAND; c.lineWidth = 3; c.beginPath(); c.moveTo(x, up ? y - 2 : y + 2); c.lineTo(Math.max(lx + 6, x - 5), up ? ly + 27 : ly + 1); c.lineTo(Math.min(lx + m - 6, x + 5), up ? ly + 27 : ly + 1); c.closePath(); c.stroke(); c.strokeRect(lx, ly, m, 28); c.fill(); c.fillRect(lx, ly, m, 28); c.fillStyle = LAND; c.fillText(t.say, lx + 8, ly + 15);
    }
    function ruler(c, P, w, h) {   // the frame of a printed map: each bar is the same number of minutes of longitude or latitude
      const mx = D.k[0] / 60 * P.s, my = D.k[1] / 60 * P.s, step = [1, 2, 5, 10, 15, 30, 60, 120].find((s) => s * mx > 34) || 240;
      c.fillStyle = LAND; c.fillRect(0, 0, w, edge); c.fillRect(0, h - edge, w, edge); c.fillRect(0, 0, edge, h); c.fillRect(w - edge, 0, edge, h); c.fillStyle = INK;
      const x0 = P.x - (D.o[0] * 60 % (2 * step) + 2 * step) % (2 * step) * mx, y0 = P.y - (2 * step - (D.o[1] * 60 % (2 * step) + 2 * step) % (2 * step)) * my, bx = step * mx, by = step * my;
      for (let x = x0 - Math.ceil((x0 + w) / (2 * bx)) * 2 * bx; x < w; x += 2 * bx) { const a = Math.max(edge, x), b = Math.min(w - edge, x + bx); if (b > a) { c.fillRect(a, 2, b - a, edge - 4); c.fillRect(a, h - edge + 2, b - a, edge - 4); } }
      for (let y = y0 - Math.ceil((y0 + h) / (2 * by)) * 2 * by; y < h; y += 2 * by) { const a = Math.max(edge, y), b = Math.min(h - edge, y + by); if (b > a) { c.fillRect(2, a, edge - 4, b - a); c.fillRect(w - edge + 2, a, edge - 4, b - a); } }
      c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(edge - 0.5, edge - 0.5, w - 2 * edge + 1, h - 2 * edge + 1); c.strokeRect(0.5, 0.5, w - 1, h - 1);
    }
    function zoom(k, x = W / 2, y = H / 2) { const n = Math.max(1, Math.min(14, k)), q = n / view.k, u = x - (W - pr) / 2, v = y - (H - pb) / 2; view.x = u - (u - view.x) * q; view.y = v - (v - view.y) * q; view.k = n; hold(); asked(); }
    const hit = (x, y) => { const P = place(W, H, fit, view, true); g.setTransform(P.s, 0, 0, P.s, P.x, P.y); for (const t of T) { if (g.isPointInPath(t.path, x, y)) { return t.i; } } return -1; };
    let tagT = 0;
    function mark(i, red, ms) { tag = { i, red }; clearTimeout(tagT); tagT = setTimeout(() => { tag = null; asked(); }, ms || 1700); asked(); }
    const fingers = new Map(); let moved = 0, pinch = 0;
    cv.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (fingers.size === 1) { moved = 0; } pinch = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } });
    cv.addEventListener('pointermove', (e) => {
      const f = fingers.get(e.pointerId); if (!f) { return; }
      const dx = e.offsetX - f[0], dy = e.offsetY - f[1]; moved += Math.abs(dx) + Math.abs(dy); fingers.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { zoom(view.k * d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } pinch = d; moved = 99; } else if (view.k > 1.01 && moved > 6) { view.x += dx; view.y += dy; hold(); asked(); }
    });
    const lift = (e) => { const was = fingers.size; fingers.delete(e.pointerId); if (e.type === 'pointerup' && was === 1 && moved < 9) { touch(e.offsetX, e.offsetY); } };
    cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
    cv.addEventListener('wheel', (e) => { if (e.ctrlKey || innerWidth >= 900) { e.preventDefault(); zoom(view.k * Math.exp(-e.deltaY * 0.0016), e.offsetX, e.offsetY); } }, { passive: false });
    $('in').addEventListener('click', () => zoom(view.k * 1.8)); $('out').addEventListener('click', () => zoom(view.k / 1.8));

    // ---------------- write the names ----------------
    const input = $('name'), kept = store.get(D.s, { f: [], s: 0 }), at = new Map(T.map((t) => [t.id, t.i])); let timer = 0, played = false, last = [-1, ''];
    const mine = new Map(); for (const id of kept.f || []) { if (at.has(id)) { mine.set(at.get(id), 1); } } shown = !!kept.s;
    const count = () => { let n = 0; for (const h of mine.values()) { if (h === 1) { n++; } } return n; };
    const save = () => store.set(D.s, { f: [...mine].filter((x) => x[1] === 1).map((x) => T[x[0]].id), s: shown ? 1 : 0, n: N });
    const say = (t) => { $('say').textContent = t; };
    function take(l, typed) {
      const fresh = l.filter((i) => !found.has(i)); clearTimeout(timer);
      if (!fresh.length) { mark(l[0]); say(tx('already', { t: T[l[0]].say })); return false; }
      if (!played) { played = true; tell('play'); }
      const q = typed ? tight(plain(typed)) : '';
      for (const i of fresh) { const t = T[i], v = t.name.split('/').find((x) => tight(plain(x)) === q || tight(bare(plain(x))) === q); if (v) { t.say = v; } mine.set(i, 1); found.set(i, 1); }
      const t = T[fresh[0]]; if (!still) { spread = { i: t.i, t: performance.now(), far: reach(t) }; }
      see(t); mark(t.i); say(''); save(); numbers(); if (count() === N) { finish(); } return true;
    }
    function reach(t) { let m = 0; for (const poly of D.T[t.i][6]) { for (const r of poly[0]) { const a = A[r < 0 ? ~r : r]; for (let i = 0; i < a.length; i += 2) { m = Math.max(m, Math.hypot(a[i] - t.x, a[i + 1] - t.y)); } } } return m; }
    function see(t) { if (view.k <= 1.01) { return; } const P = place(W, H, fit, view, true), x = t.x * P.s + P.x, y = t.y * P.s + P.y; if (x < 30 || y < 50 || x > W - 30 || y > H - 30) { view.x += W / 2 - x; view.y += H / 2 - y; hold(); } }
    function typed(done) {
      const text = input.value, q = plain(text); clearTimeout(timer); if (!q.startsWith(last[1])) { last = [-1, '']; } if (!q) { say(''); return; }
      const r = read(q, done), more = r.take && r.take.includes(last[0]) && q.length > last[1].length && q.startsWith(last[1]);   // «Sagunt» was taken and the hand goes on to «Sagunto»: right, not «already on the map»
      if (more) {
        const k = tight(q), on = keys.some((x) => x.length > k.length && x.startsWith(k) && K1.get(x).includes(last[0])), end = () => { input.value = ''; last = [-1, '']; };   // «Castelló», «Castellón», «Castellón de la Plana»
        say(''); if (on && !done) { timer = setTimeout(() => { if (input.value === text) { end(); } }, 1900); } else { end(); } return;
      }
      if (r.take) { const new1 = r.take.find((i) => !found.has(i)), was = take(r.take, text); last = was && r.keep && new1 !== undefined ? [new1, q] : [-1, '']; if (r.keep && !done) { timer = setTimeout(() => { if (input.value === text) { input.value = ''; say(''); } }, 1900); } else if (was || done) { input.value = ''; } else { timer = setTimeout(() => { if (input.value === text) { input.value = ''; say(''); } }, 1500); } return; }
      if (r.many) { say(tx('many', { n: r.many })); return; }
      if (r.none && done === 'enter') { say(tx('none')); input.classList.remove('no'); void input.offsetWidth; input.classList.add('no'); return; }
      if (!done) { say(''); timer = setTimeout(() => typed('wait'), 1100); }
    }
    input.addEventListener('input', () => typed()); $('write').addEventListener('submit', (e) => { e.preventDefault(); typed('enter'); });

    const past = () => well.size > round.right, whole = () => well.size === N;   // more than one round of «find it» played; every town found
    function numbers() {
      const n = mode === 'write' ? count() : round.right; $('n').textContent = n; $('of').textContent = said(X.of, { N: mode === 'write' ? N : round.l.length });
      const none = mode === 'write' && !n; $('send').hidden = mode === 'write' ? none : !round.over; $('give').hidden = mode !== 'write' || shown || none || n === N; $('fresh').hidden = mode === 'write' ? !(shown || n === N) : !round.over || !!D.paper; $('fresh').textContent = mode === 'write' || whole() ? X.restart : tx('others', { n: Math.min(20, N - well.size) });
      $('write').hidden = mode !== 'write' || shown || n === N; $('ask').hidden = mode === 'write' || round.over; const end = mode === 'write' ? shown || n === N : round.over; $('end').hidden = !end; $('count').hidden = end;
      if (end) { $('end').textContent = mode === 'write' ? sentence('') + '.' : whole() ? tx('found') : tx('right', { n: round.right, N: round.l.length }) + (D.paper ? ' Mañana, otros diez.' : past() ? ' ' + tx('far', { n: well.size }) : ''); }
      $('missing').hidden = !(mode === 'write' && shown && n < N);
      document.documentElement.classList.toggle('over', end);
    }
    const sentence = (who) => tx(who + (count() === N ? 'all' : 'some'), { n: count() });
    function finish() { tell('win'); input.blur(); book(); view.k = 1; hold(); numbers(); room(); setTimeout(size, 80); }
    function reveal() { for (const t of T) { if (mine.get(t.i) !== 1) { mine.set(t.i, 3); } } fill(); }
    function fill() {
      const ul = $('missing').querySelector('ul'); ul.replaceChildren(...T.filter((t) => mine.get(t.i) === 3).map((t) => { const li = document.createElement('li'), a = document.createElement(t.slug ? 'a' : 'span'); if (t.slug) { a.href = '/pueblos/' + t.slug + '/'; } a.textContent = t.name; li.append(a); return li; }));
    }
    $('give').addEventListener('click', () => { shown = true; reveal(); found.clear(); for (const x of mine) { found.set(...x); } save(); finish(); });
    let sure = 0;
    $('fresh').addEventListener('click', () => {
      if (mode !== 'write') { ask(true); return; }
      if (!sure) { sure = setTimeout(() => { sure = 0; numbers(); }, 3500); $('fresh').textContent = tx('sure', { n: count() }); return; }
      clearTimeout(sure); sure = 0; mine.clear(); found.clear(); shown = false; save(); numbers(); book(); setTimeout(size, 60);
    });
    $('send').addEventListener('click', () => send((mode === 'write' ? sentence('i') : past() ? tx('ifar', { n: well.size }) : tx('iright', { n: round.right, N: round.l.length })) + '. ' + X.you + '\n' + (D.paper ? D.paper.name : 'https://cesio.es/adivina-pueblos/' + (D.path || D.s) + '/'), picture()));
    function picture() {   // what arrives at the other phone: how many, of which land, and the question
      const w = 1080, h = 1350, c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), m = document.createElement('canvas'), mh = 900; m.width = w - 80; m.height = mh; draw(m.getContext('2d'), w - 80, mh, 1, { k: 1, x: 0, y: 0 }, false);
      const fit = (text, size, x, y) => { q.font = size + 'px ' + FONT; const wide = q.measureText(text).width; if (wide > w - 40 - x) { q.font = Math.floor(size * (w - 40 - x) / wide) + 'px ' + FONT; } q.fillText(text, x, y); };
      q.fillStyle = PAPER; q.fillRect(0, 0, w, h); q.fillStyle = INK; q.textBaseline = 'alphabetic'; q.textAlign = 'left'; const all = mode === 'write' || past(), n = String(mode === 'write' ? count() : past() ? well.size : round.right); q.font = '230px ' + FONT; q.fillText(n, 34, 214); const x = 34 + q.measureText(n).width + 28;
      fit(tx('pic', { N: all ? N : round.l.length }), 66, x, 126); fit(D.d, 66, x, 206); q.drawImage(m, 40, 254); fit(X.you, 84, 38, 1246); fit(D.paper ? D.paper.name : 'cesio.es/adivina-pueblos/' + (D.path || D.s), 42, 40, 1314); return c;
    }

    // ---------------- where is it ----------------
    const round = { l: [], at: 0, miss: 0, right: 0, over: false, wait: 0, map: new Map() }, well = new Set((store.get(D.s + ':map', [])).filter((id) => at.has(id)).map((id) => at.get(id)));   // well: found at the first touch, in this round or before; they are not asked again
    function ten() {   // D.paper: ten towns a day, the same for everybody; those of yesterday do not come back until the whole land has been asked
      const l = T.map((t) => t.i), day = today() - 1, per = Math.floor(N / 10); let s = Math.floor(day / per) * 7919 + 17;
      for (let i = l.length - 1; i > 0; i--) { s = (s * 48271) % 2147483647; const j = s % (i + 1); [l[i], l[j]] = [l[j], l[i]]; }
      Object.assign(round, { l: l.slice(day % per * 10, day % per * 10 + 10), at: 0, miss: 0, right: 0, over: false, wait: 0, map: new Map() }); well.clear();
    }
    function ask(fresh) {
      if (fresh && D.paper) { ten(); fresh = false; }
      if (fresh) { if (whole()) { well.clear(); } const rest = T.filter((t) => !well.has(t.i)).sort((a, b) => b.pop - a.pop), pool = rest.slice(0, Math.max(20, Math.ceil(rest.length * 0.7))), l = pool.map((t) => [Math.random() ** (1 / Math.sqrt(t.pop + 50)), t.i]).sort((a, b) => b[0] - a[0]).slice(0, 20).map((x) => x[1]); Object.assign(round, { l: l.sort(() => Math.random() - 0.5), at: 0, miss: 0, right: 0, over: false, wait: 0, map: new Map() }); view.k = 1; hold(); }
      found.clear(); for (const x of round.map) { found.set(...x); } lamp = -1;
      if (round.at >= round.l.length) { round.over = true; for (const i of well) { if (!found.has(i)) { found.set(i, 1); } } tell('win'); book(); view.k = 1; hold(); setTimeout(size, 60); } else { const b = document.createElement('b'), [a, z] = X.where.split('{t}'); b.textContent = T[round.l[round.at]].say + z; $('ask').replaceChildren(a, b); }
      numbers(); asked();
    }
    function near(i, x, y) { const t = T[i], P = place(W, H, fit, view, true); if (t.r * P.s > 13) { return false; } for (let a = 0; a < 12; a++) { for (const r of [6, 12]) { if (hit(x + r * Math.cos(a / 2), y + r * Math.sin(a / 2)) === i) { return true; } } } return false; }
    function go() { clearTimeout(round.wait); round.wait = 0; round.at++; round.miss = 0; tag = null; say(''); ask(); }
    function touch(x, y) {
      if (mode === 'write') { const i = hit(x, y); if (i >= 0 && found.has(i)) { mark(i, found.get(i) === 3, 2600); } input.blur(); return; }
      if (round.over) { const i = hit(x, y); if (i >= 0) { mark(i, found.get(i) === 3, 2600); } return; }
      if (round.wait) { go(); return; }
      const want = round.l[round.at], i = hit(x, y); if (i < 0) { return; }
      if (!played) { played = true; tell('play'); }
      if (i === want || near(want, x, y)) {
        const how = round.miss ? 2 : 1; round.map.set(want, how); found.set(want, how); if (how === 1) { round.right++; well.add(want); store.set(D.s + ':map', [...well].map((i) => T[i].id)); if (!still) { spread = { i: want, t: performance.now(), far: reach(T[want]) }; } }
        mark(want); say(''); numbers(); round.wait = setTimeout(go, 1000); return;
      }
      round.miss++; mark(i, false, 2200); const beside = next[want].has(i);
      if (round.miss < 3) { say(tx(beside ? 'beside' : 'touched', { t: T[i].say })); return; }
      round.map.set(want, 3); found.set(want, 3); lamp = want; see(T[want]); mark(want, true, 2600); say(tx('here', { t: T[i].say })); round.wait = setTimeout(go, 2700);
    }
    function turn(m) {
      mode = m; clearTimeout(round.wait); round.wait = 0; for (const b of document.querySelectorAll('[data-mode]')) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); }
      tag = null; lamp = -1; say(''); found.clear();
      if (m === 'write') { for (const x of mine) { found.set(...x); } view.k = 1; hold(); numbers(); asked(); } else { ask(!round.l.length || round.over); }
      setTimeout(size, 40);
    }
    for (const b of document.querySelectorAll('[data-mode]')) { b.addEventListener('click', () => turn(b.dataset.mode)); }

    if (D.paper) { mode = 'find'; ask(true); }
    if (shown) { reveal(); book(); }
    for (const x of mine) { found.set(...x); }
    numbers(); size(); new ResizeObserver(size).observe(cv.parentNode); if (document.fonts) { document.fonts.load('19px Rotulo').then(() => { hatches.x = 0; asked(); }, () => 0); }
    window.ADIVINA = { read: (s, done) => read(plain(s), done), T, found, state: () => ({ n: count(), N, mode, round }), point: (i) => { const P = place(W, H, fit, view, true); return [T[i].x * P.s + P.x, T[i].y * P.s + P.y]; } };
  }

  // ================================================================ the town of the day ================================================================
  function today() {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()).split('-').map(Number);
    return Math.max(1, Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(2026, 11, 28)) / 864e5) + 1);
  }
  function daily(D) {
    const last = today(), want = Number(new URLSearchParams(location.search).get('n')) || last, n = Math.min(last, Math.max(1, want)), code = D.days[(n - 1) % D.days.length];
    const raw = atob(code), J = JSON.parse(decodeURIComponent(Array.from(raw, (c, i) => '%' + ('0' + (c.charCodeAt(0) ^ (37 + i * 7 & 127)).toString(16)).slice(-2)).join('')));   // { i: town, s: its page, a: metres of the plan, b: of the wide one, c: community }
    const cv = $('plan'), g = cv.getContext('2d'), all = store.get('dia', {}), me = all[n] || (all[n] = { g: [], w: 0 }), input = $('name'), list = $('names'); let L = null, over = me.w || me.g.length > 5, pic = {}, zoomed = me.g.length > 1 ? 1 : 0, year = 9999, run = 0;
    const save = () => store.set('dia', all);
    const load = (k) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, im.width, im.height), v = new Uint8Array(im.width * im.height); for (let i = 0; i < v.length; i++) { v[i] = d.data[i * 4]; } pic[k] = { v, d, c, q, s: im.width }; print(k, 9999); ok(); }; im.onerror = no; im.src = 'dia/' + D.key[(n - 1) % D.days.length] + k + '.webp'; });
    function print(k, y) { const p = pic[k]; if (!p || p.y === y) { return; } p.y = y; const px = new Uint32Array(p.d.data.buffer); for (let i = 0; i < px.length; i++) { const v = p.v[i]; px[i] = v && 1890 + v <= y ? 0xff0f1514 : 0xfffbfdfc; } p.q.putImageData(p.d, 0, 0); }
    function draw() {
      const b = cv.getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1), s = Math.round(b.width * d); if (!s) { return; } if (cv.width !== s) { cv.width = cv.height = s; }
      g.fillStyle = LAND; g.fillRect(0, 0, s, s); const m = J.a * (J.b / J.a) ** zoomed; g.imageSmoothingQuality = 'high';   // metres across the paper
      if (pic.b) { const w = s * J.b / m; print('b', year); g.drawImage(pic.b.c, (s - w) / 2, (s - w) / 2, w, w); }
      if (pic.a && zoomed < 0.6) { const w = s * J.a / m; print('a', year); g.fillStyle = LAND; g.fillRect((s - w) / 2, (s - w) / 2, w, w); g.drawImage(pic.a.c, (s - w) / 2, (s - w) / 2, w, w); }
      const bar = [100, 200, 500, 1000, 2000].findLast((x) => x < m * 0.34) || 100, bw = bar / m * s; g.fillStyle = LAND; g.fillRect(0, s - 34 * d, bw + 26 * d, 34 * d); g.fillStyle = INK; g.fillRect(12 * d, s - 13 * d, bw, 3 * d); g.font = 15 * d + 'px ' + FONT; g.fillText(bar < 1000 ? bar + ' m' : bar / 1000 + ' km', 12 * d, s - 18 * d);
    }
    function wide() { if (still) { zoomed = 1; draw(); return; } const t0 = performance.now(), step = (t) => { const q = Math.min(1, (t - t0) / 1100); zoomed = q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2; draw(); if (q < 1) { requestAnimationFrame(step); } }; requestAnimationFrame(step); }
    function film() {   // the houses that stand today, each in its year
      if (still) { return; } clearInterval(run); let y = 1898; const el = $('year'); el.hidden = false; run = setInterval(() => { y += 1; year = y; el.textContent = Math.min(2026, y); draw(); if (y > 2026) { clearInterval(run); year = 9999; draw(); setTimeout(() => { el.hidden = true; }, 1500); } }, 45);
    }
    const RAD = Math.PI / 180;
    function way(i) { const a = L[i], b = L[J.i], x = (b.x - a.x) * RAD * Math.cos((a.y + b.y) / 2 * RAD), y = (b.y - a.y) * RAD; return { km: Math.max(i === J.i ? 0 : 1, Math.round(Math.hypot(x, y) * 6371)), deg: (Math.atan2(x, y) / RAD + 360) % 360 }; }
    const NS = 'http://www.w3.org/2000/svg', ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
    function row(i) {
      const li = document.createElement('li'), w = way(i), a = document.createElement('span'), k = document.createElement('b'); a.textContent = L[i].n; li.append(a);
      if (i === J.i) { li.className = 'yes'; k.textContent = 'Es este'; li.append(k); return li; }
      k.textContent = w.km + ' km'; const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '-12 -12 24 24'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Hacia ' + ['el norte', 'el nordeste', 'el este', 'el sudeste', 'el sur', 'el sudoeste', 'el oeste', 'el noroeste'][Math.round(w.deg / 45) % 8]); p.setAttribute('d', 'M0-10 6 8 0 4-6 8Z'); p.setAttribute('transform', 'rotate(' + Math.round(w.deg) + ')'); s.append(p); li.append(k, s); return li;
    }
    function streak() { let k = 0; for (let d = last; d > 0; d--) { const x = all[d]; if (x && (x.w || x.g.length > 5) && x.on === d) { k++; } else if (d < last) { break; } } return k; }
    function show() {
      $('tries').replaceChildren(...me.g.map(row)); const left = 6 - me.g.length; $('left').textContent = over ? '' : left === 6 ? 'Tienes 6 intentos' : left === 1 ? 'Te queda 1 intento' : 'Te quedan ' + left + ' intentos';
      $('hint').textContent = over || me.g.length < 4 ? '' : 'Está en ' + J.c + (me.g.length > 4 ? ' y empieza por ' + L[J.i].n[0].toUpperCase() : '');
      $('write').hidden = over; $('done').hidden = !over; document.documentElement.classList.toggle('over', !!over); if (!over) { return; }
      const t = L[J.i], k = streak(); $('answer').textContent = 'Es ' + t.n; $('where').textContent = t.p === t.n ? '' : t.p; $('how').textContent = me.w ? me.g.length === 1 ? 'Lo has acertado a la primera' : 'Lo has acertado en ' + me.g.length + ' intentos' : 'No lo has acertado en 6 intentos';
      $('row').textContent = k > 1 ? 'Has jugado ' + k + ' días seguidos' : ''; $('grow').href = '/pueblos/' + J.s + '/'; $('grow').textContent = 'Ver crecer ' + t.n + ' en 3D'; const pv = D.prov[t.q]; $('more').hidden = !pv; if (pv) { $('more').href = pv[0] + '/'; $('more').textContent = '¿Cuántos pueblos ' + pv[1] + ' sabes?'; }
      const old = Array.from({ length: last }, (_, i) => last - i).find((d) => d !== n && !(all[d] && (all[d].w || all[d].g.length > 5))); $('old').hidden = !old; if (old) { $('old').href = '?n=' + old; $('old').textContent = 'Jugar el pueblo del día ' + old; } $('tomorrow').hidden = n !== last; book(J.s);
    }
    function guess(i) {
      if (over || me.g.includes(i)) { if (!over) { note('Ese ya lo has dicho'); } input.value = ''; list.replaceChildren(); return; }
      if (!me.g.length) { tell('play'); } me.g.push(i); me.w = i === J.i ? 1 : 0; over = me.w || me.g.length > 5; if (over && n === last) { me.on = n; } save(); input.value = ''; list.replaceChildren(); show();
      if (over) { tell('win'); input.blur(); room(); setTimeout(() => { zoomed = 1; draw(); film(); $('done').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); }, 120); } else if (me.g.length === 2) { load('b').then(wide, wide); }
    }
    let pick = -1;
    function offer() {
      const q = plain(input.value); if (!L || q.length < 2) { list.replaceChildren(); return; } const k = tight(q), b = tight(bare(q)), a = [], c = [];
      for (let i = 0; i < L.length; i++) { const t = L[i]; if (t.k.some((x) => x.startsWith(k) || x.startsWith(b))) { a.push(i); } else if (t.k[0].includes(k)) { c.push(i); } } const rank = (i) => (L[i].k.some((x) => x === k || x === b) ? 0 : 1); a.sort((x, y) => rank(x) - rank(y) || L[y].z - L[x].z);
      pick = -1; const l = [...a, ...c].slice(0, innerHeight < 500 ? 3 : 4); list.replaceChildren(...l.map((i) => { const b2 = document.createElement('button'), s = document.createElement('small'); b2.type = 'button'; b2.textContent = L[i].n; s.textContent = L[i].p; b2.append(s); b2.dataset.i = i; b2.addEventListener('click', () => guess(i)); return b2; }));
      if (!l.length && q.length > 3) { const s = document.createElement('p'); s.textContent = 'No hay ningún pueblo con ese nombre'; list.append(s); }
    }
    input.addEventListener('input', offer); $('write').addEventListener('submit', (e) => { e.preventDefault(); const b = list.querySelectorAll('button'), exact = [...b].filter((x) => L[x.dataset.i].k.includes(tight(plain(input.value)))); const x = pick >= 0 ? b[pick] : exact.length === 1 || b.length === 1 ? exact[0] || b[0] : null; if (x) { x.click(); } });
    input.addEventListener('keydown', (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') { return; } e.preventDefault(); const b = [...list.querySelectorAll('button')]; if (!b.length) { return; } pick = (pick + (e.key === 'ArrowDown' ? 1 : b.length - 1) + (pick < 0 && e.key === 'ArrowUp' ? 1 : 0)) % b.length; b.forEach((x, i) => x.classList.toggle('on', i === pick)); });
    $('send').addEventListener('click', () => { const l = me.g.filter((i) => i !== J.i).map((i) => { const w = way(i); return w.km + ' km ' + ARROWS[Math.round(w.deg / 45) % 8]; }); send(['¿Qué pueblo es? Día ' + n + ': ' + (me.w ? 'acertado en ' + me.g.length + ' de 6' : 'no lo he acertado'), ...l, 'https://cesio.es/adivina-pueblos/' + (n === last ? '' : '?n=' + n)].join('\n')); });
    $('again').addEventListener('click', film);
    $('day').textContent = n === last ? 'El pueblo de hoy' : 'El pueblo del día ' + n; new ResizeObserver(draw).observe(cv);
    fetch('pueblos.json').then((r) => r.json()).then((j) => {
      L = j.t.map((t) => { const q = t[1], p = plain(t[0]), k = [tight(p), tight(bare(p)), ...t[0].split('/').flatMap((x) => [tight(plain(x)), tight(bare(plain(x)))]), ...(t[5] ? t[5].split('|').map((x) => tight(plain(x))) : [])]; return { n: t[0].split('/').pop(), k: [...new Set(k)], q, p: j.p[q], x: t[2] / 1e3, y: t[3] / 1e3, z: t[4] || 0 }; });
      show(); offer(); if (over) { setTimeout(film, 600); }
    }).catch(() => { $('left').textContent = 'No se ha podido cargar la lista de pueblos. Vuelve a abrir la página.'; });
    load('a').then(draw, () => { $('left').textContent = 'No se ha podido cargar el plano. Vuelve a abrir la página.'; }); load('b').then(draw, () => 0);
    for (const a of document.querySelectorAll('[data-p]')) { const k = store.get(a.dataset.p, null); if (k && k.f && k.f.length) { a.querySelector('small').textContent = k.f.length + ' de ' + a.querySelector('small').textContent; a.classList.add('begun'); } }
    if (document.fonts) { document.fonts.load('19px Rotulo').then(draw, () => 0); }
    window.ADIVINA = { J, guess: (i) => guess(i), list: () => L, state: () => ({ n, over, me, zoomed }) };
  }

  // ================================================================ the page for newspapers ================================================================
  function press(D) {
    const pick = $('which'), show = () => { const s = pick.value, u = 'https://cesio.es/adivina-pueblos/' + s + '/'; $('free').src = '../' + s + '/mapa.png'; $('free').alt = 'Mapa: ' + pick.selectedOptions[0].textContent; $('save').href = '../' + s + '/mapa.png'; $('save').download = 'pueblos-' + s + '.png'; $('go').href = '../' + s + '/'; $('link').dataset.u = u; };
    pick.addEventListener('change', show); show();
    $('link').addEventListener('click', async () => { await copy($('link').dataset.u); note('Enlace copiado'); });
    $('ask').addEventListener('click', () => tell('play'), { once: true });   // on HQ: page 93, open = press_see, play = press_write
    window.ADIVINA = { mail: D.mail };
  }

  const d = $('data'); if (d) { const D = JSON.parse(d.textContent); page = D.c || 0; tell('open'); if (ours !== null) { note(ours === '0' ? 'Las visitas de este aparato vuelven a contar' : 'Las visitas de este aparato ya no se cuentan'); } if (D.paper) { ({ ink: INK, paper: PAPER, land: LAND, red: RED } = D.paper); } if (D.days) { daily(D); } else if (D.press) { press(D); } else { province(D); } }
})();
