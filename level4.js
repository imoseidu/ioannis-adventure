// Level 4: the road through Ho Chi Minh City.
// Testing: level4.html?at=0.7 starts 70% down the road, level4.html?end=1 jumps to the ending.
(() => {
  // ===== things you may want to change =====
  const ROAD_LENGTH = 6200;                 // bigger = longer ride (6200 is about 50 seconds)
  const SPEED_START = 100, SPEED_END = 150; // how fast he rides
  const STEER = 95;                         // how fast he moves sideways
  const GAP_START = 165, GAP_END = 92;      // distance between obstacles: smaller = busier
  const SONG_FILE = 'work.mp3';             // put your song next to level4.html with this name
  const SONG_START = 0, SONG_VOLUME = 0.25;

  const $ = id => document.getElementById(id);
  const cv = $('game'), g = cv.getContext('2d');
  const { blank, poly, ellipse, part, dots, curls, tint, C } = Ioannis.tools;
  let W = 190, H = 360;

  // ---------- sound ----------
  let AC = null, music = false, volume = null, handedOver = false;
  function unlockAudio() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!AC) { AC = new A(); startMusic(); }
    AC.resume();
  }
  async function startMusic() {
    try {
      const r = await fetch(SONG_FILE); if (!r.ok) return;
      const data = await r.arrayBuffer();
      const buf = await new Promise((ok, no) => AC.decodeAudioData(data, ok, no));
      const src = AC.createBufferSource(), v = volume = AC.createGain();
      src.buffer = buf; src.loop = true; src.loopStart = Math.max(SONG_START, 0.37); src.loopEnd = buf.duration - 1.53;   // skips the silence when it repeats
      v.gain.value = SONG_VOLUME; src.connect(v).connect(AC.destination); src.start(0, SONG_START); music = true;
    } catch (e) { /* no song is fine */ }
  }
  function beep(freqs, len = 0.1, type = 'square', vol = 0.18) {
    if (!AC || AC.state !== 'running') return;
    freqs.forEach((f, i) => {
      const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime + i * len * 0.8;
      o.type = type; o.frequency.value = f; a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(a).connect(AC.destination); o.start(t); o.stop(t + len);
    });
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(n => addEventListener(n, unlockAudio, true));

  // ---------- drawing helpers ----------
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const E = (cx, cy, rx, ry, c) => {
    g.fillStyle = c;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      const d = 1 - ((y + 0.5 - cy) / ry) ** 2;
      if (d > 0) { const w = rx * Math.sqrt(d); g.fillRect(Math.round(cx - w), y, Math.round(2 * w), 1); }
    }
  };
  const O = (cx, cy, rx, ry, c) => { E(cx, cy, rx + 1, ry + 1, C.line); E(cx, cy, rx, ry, c); };
  const B = (x, y, w, h, c) => { R(x - 1, y - 1, w + 2, h + 2, C.line); R(x, y, w, h, c); };
  function words(s, x, y, size, col, edge = '#2a1a3f') {
    g.font = `bold ${size}px monospace`; g.textAlign = 'center';
    g.lineWidth = 3; g.strokeStyle = edge; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.textAlign = 'left';
  }
  const noise = (i, n) => (((i * 2654435761) >>> 9) % Math.max(1, Math.floor(n)));

  // ---------- portraits ----------
  const toCanvas = frame => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 96;
    const x = c.getContext('2d');
    frame.forEach((col, i) => { if (col) { x.fillStyle = col; x.fillRect(i % 64, Math.floor(i / 64), 1, 1); } });
    return c;
  };
  const apolloSprite = (() => {
    const f = blank(), skin = '#e8b48c', sh = '#c98f68', hair = '#e8b93c', gold = '#e0b64a', cloth = '#f4f1ea', fold = '#d9d2c4';
    part(f, b => curls(b, [[25,17,4],[39,17,4],[24,23,3.5],[40,23,3.5],[27,12,4],[32,10,5],[37,12,4]].map(a => a), 0, 0));
    for (let i = 0; i < f.length; i++) if (f[i] === C.hair || f[i] === C.hairHi || f[i] === C.hairMid || f[i] === C.hairSh)
      f[i] = f[i] === C.hairSh ? '#b8862a' : f[i] === C.hairHi ? '#ffe08a' : hair;
    part(f, b => { poly(b, [[24,91],[30,91],[30,95],[22,95]], skin); poly(b, [[34,91],[40,91],[42,95],[34,95]], skin); });
    part(f, b => { poly(b, [[25,70],[30,70],[29,91],[25,91]], skin); poly(b, [[34,70],[39,70],[39,91],[35,91]], skin); });
    part(f, b => { poly(b, [[28,31],[36,31],[36,37],[28,37]], sh); poly(b, [[22,37],[42,37],[40,56],[45,76],[19,76],[24,56]], skin); });
    part(f, b => {
      poly(b, [[34,36],[43,38],[40,56],[45,76],[19,76],[24,56],[23,50]], cloth);
      for (let y = 58; y < 75; y++) { tint(b, 27, y, fold); tint(b, 33, y, fold); tint(b, 39, y, fold); }
      poly(b, [[23,55],[41,55],[41,59],[23,59]], gold);
      for (let x = 19; x < 46; x++) { tint(b, x, 74, gold); }
    });
    part(f, b => { poly(b, [[22,37],[26,40],[20,52],[24,60],[21,62],[15,53]], skin); });
    part(f, b => { poly(b, [[42,37],[38,41],[46,52],[50,50],[50,44],[46,48]], skin); ellipse(b, 49, 43, 3, 3, skin); });
    part(f, b => {                                    // his lyre
      poly(b, [[10,44],[13,44],[14,62],[24,62],[25,44],[28,44],[26,67],[12,67]], gold);
      poly(b, [[11,48],[27,48],[27,50],[11,50]], gold);
      [16,19,22].forEach(x => { for (let y = 50; y < 63; y++) dots(b, [[x, y]], '#fff6d0'); });
    });
    part(f, b => {
      poly(b, [[25,16],[39,16],[39,27],[35,33],[29,33],[25,27]], skin);
      dots(b, [[27,21],[28,21],[29,21],[35,21],[36,21],[37,21]], '#b8862a');
      dots(b, [[27,23],[29,23],[35,23],[37,23]], '#ffffff'); dots(b, [[28,23],[36,23]], '#3f6fb0');
      dots(b, [[32,25],[32,26],[31,27]], sh); dots(b, [[29,29],[30,30],[31,30],[32,30],[33,30],[34,30],[35,29]], '#a9485a');
    });
    part(f, b => curls(b, [[27,14,2.5],[32,13,2.8],[37,14,2.5]], 0, 0), null);
    for (let i = 0; i < f.length; i++) if (f[i] === C.hair || f[i] === C.hairHi || f[i] === C.hairMid || f[i] === C.hairSh)
      f[i] = f[i] === C.hairSh ? '#b8862a' : f[i] === C.hairHi ? '#ffe08a' : hair;
    [[24,14],[26,12],[29,11],[35,11],[38,12],[40,14]].forEach(([x, y]) => part(f, b => ellipse(b, x, y, 2, 1.5, '#4f9a4a')));
    return toCanvas(f);
  })();

  // ---------- dialogue ----------
  function say({ text, button, speaker, portrait, cls = 'dim', onNext }) {
    const scr = $('screen'); scr.hidden = false; scr.className = cls;
    const pic = $('hermes'); pic.hidden = !portrait;
    if (portrait) { const p = pic.getContext('2d'); p.clearRect(0, 0, 48, 64); portrait(p); }
    $('speaker').hidden = !speaker; $('speaker').textContent = speaker || '';
    $('text').innerHTML = text; $('next').textContent = button;
    $('next').onclick = () => { unlockAudio(); beep([520, 780]); scr.hidden = true; onNext(); };
  }

  // ---------- the ride ----------
  let state = 'title', stateT = 0, clock = 0;
  let dist = 0, x = 0, lives = 3, safe = 0, shake = 0, traffic = [];
  const set = s => { state = s; stateT = 0; held.clear(); keys.clear(); };
  const roadW = () => Math.min(136, W - 34);
  // the road winds: this is the middle of the road at a distance d
  const centre = d => W / 2 + (Math.sin(d / 230) * 0.7 + Math.sin(d / 101) * 0.3) * Math.min(30, (W - roadW()) / 2 - 4) * Math.min(1, d / 600);
  const riderY = () => Math.round(H * 0.76);
  const dAt = screenY => dist + (riderY() - screenY);

  // every obstacle is placed by WHEN he meets it, so there is always a way past
  function makeTraffic() {
    traffic = [];
    let at = 420, lane = 1, n = 0;
    while (at < ROAD_LENGTH - 260) {
      const hard = at / ROAD_LENGTH;
      const kinds = hard < 0.25 ? ['moto', 'pothole', 'moto', 'car'] : hard < 0.6 ? ['moto', 'car', 'dog', 'pothole', 'bus'] : ['moto', 'car', 'bus', 'dog', 'car', 'pothole'];
      const kind = kinds[(Math.random() * kinds.length) | 0];
      lane = (lane + 1 + ((Math.random() * 2) | 0)) % 3;
      const add = (k, l) => traffic.push({ kind: k, lane: l, at, dir: Math.random() < 0.5 ? -1 : 1, colour: n++ });
      add(kind, lane);
      if (hard > 0.55 && Math.random() < 0.3) add(Math.random() < 0.5 ? 'pothole' : 'moto', (lane + 1) % 3);   // one lane still free
      at += (GAP_START + (GAP_END - GAP_START) * hard) * (0.9 + Math.random() * 0.25) + (kind === 'bus' ? 30 : 0);
    }
  }
  // half width and half height of what can hit him
  const SIZE = { moto: [5, 10], car: [10, 16], bus: [11, 28], dog: [8, 5], pothole: [8, 5] };
  const MOVING = { moto: 0.6, car: 0.7, bus: 0.7, dog: 1, pothole: 1 };
  function where(o) {
    const y = riderY() - (o.at - dist) * MOVING[o.kind];
    let px = centre(dAt(y)) + (o.lane - 1) * (roadW() / 3);
    if (o.kind === 'dog') px += o.dir * (o.at - dist) * 0.55;       // trots across, arriving in its lane
    return [px, y];
  }

  function restart(from = 0) {
    dist = from; lives = 3; safe = 0; shake = 0;
    makeTraffic(); traffic = traffic.filter(o => o.at > from + 200);
    x = centre(dist); set('ride');
  }
  function hurt(o) {
    lives--; safe = 1.5; shake = 0.35; o.hit = true;
    beep([220, 140, 90], 0.14, 'sawtooth', 0.3);
    if (lives > 0) return;
    set('over');
    say({ text: '<h2>Out of lives!</h2>Back to the start of the road.', button: 'Try again', onNext: () => restart() });
  }

  const held = new Map(), keys = new Set();
  const steering = () => {
    let s = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    held.forEach(v => { s = v; });                 // the newest finger wins
    return s;
  };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); held.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1); });
  cv.addEventListener('pointermove', e => { if (held.has(e.pointerId)) held.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cv.addEventListener(n, e => held.delete(e.pointerId)));
  addEventListener('keydown', e => keys.add(e.code));
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { held.clear(); keys.clear(); });
  document.addEventListener('contextmenu', e => e.preventDefault());

  function update(dt) {
    stateT += dt; safe = Math.max(0, safe - dt); shake = Math.max(0, shake - dt);
    if (state === 'ride') {
      const speed = SPEED_START + (SPEED_END - SPEED_START) * Math.min(1, dist / ROAD_LENGTH);
      dist += speed * dt;
      const c = centre(dist), half = roadW() / 2 - 6;
      x = Math.max(c - half, Math.min(c + half, x + steering() * STEER * dt));     // the kerb keeps him on the road
      for (const o of traffic) {
        if (o.hit || safe > 0) continue;
        const [ox, oy] = where(o), [w, h] = SIZE[o.kind];
        if (Math.abs(ox - x) < w + 3 && Math.abs(oy - riderY()) < h + 8) { hurt(o); break; }
      }
      if (state === 'ride' && dist >= ROAD_LENGTH) set('arrive');
    } else if (state === 'arrive') {               // slows down, then we look up at the view
      dist += SPEED_END * Math.max(0, 1 - stateT / 1.6) * dt;
      if (stateT > 2.4) park();
    } else if (state === 'park' && stateT > 2.8) treasure();
  }
  // Mount Olympus opens on top of this page, so the song carries on without a break
  function goToOlympus() {
    const f = document.createElement('iframe');
    f.src = 'level5.html?music=parent'; f.title = 'Mount Olympus'; f.allow = 'autoplay';
    f.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;border:0;z-index:20;opacity:0;transition:opacity 1s';
    f.onload = () => { f.style.opacity = 1; f.focus(); setTimeout(() => { handedOver = true; }, 1100); };
    document.body.appendChild(f);
  }
  function park() { set('park'); }   // the lake scene
  function treasure() {
    set('treasure'); beep([523, 659, 784, 1047, 1319], 0.18, 'triangle', 0.3);
    setTimeout(() => say({ speaker: 'Apollo', cls: 'reward', button: 'Collect',
      text: '“BRAVO!! You survived the roads of Vietnam! Collect your fishing rod bigbottommu”',
      onNext: () => { set('done'); say({ cls: 'reward', text: '<h2>Level 4 complete!</h2>Mount Olympus awaits.', button: 'Pame to Mount Olympus',
        onNext: goToOlympus }); } }), 2600);
  }

  // ---------- drawing the street (smooth shapes, evening light) ----------
  const SHOPS = ['#f2b277', '#8fcdbb', '#ea94a4', '#9db2e6', '#f5da8c', '#bd9fdc'];
  const ROOFS = ['#c9624a', '#4f8a8a', '#a8506a', '#5868a8', '#c98a3a', '#76589c'];
  // older iPhones have no roundRect: fall back to square corners
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  const rr = (x, y, w, h, r, c) => { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill(); };
  const oval = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const down = (y1, y2, stops) => { const gr = g.createLinearGradient(0, y1, 0, y2); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const across = (x1, x2, stops) => { const gr = g.createLinearGradient(x1, 0, x2, 0); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  function glow(x, y, r, col) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // a line that follows the winding road, some distance from its middle
  function follow(offset) {
    g.beginPath();
    for (let y = -10; y <= H + 10; y += 5) { const x = centre(dAt(y)) + offset; y === -10 ? g.moveTo(x, y) : g.lineTo(x, y); }
  }
  function stroke(offset, width, col, dash = []) {
    g.strokeStyle = col; g.lineWidth = width; g.setLineDash(dash); g.lineDashOffset = -dist; follow(offset); g.stroke(); g.setLineDash([]);
  }

  function tree(x, y, r) {
    oval(x + 4, y + 5, r, r * 0.9, 'rgba(40,20,50,.22)');
    [[0, 0, 1, '#2f7a55'], [-0.45, -0.2, 0.68, '#3f9463'], [0.42, -0.28, 0.6, '#4ca86c'], [-0.05, -0.5, 0.55, '#66bd78']].forEach(([dx, dy, k, c]) => oval(x + dx * r, y + dy * r, r * k, r * k, c));
  }
  function frangipani(x, y) {
    for (let i = 0; i < 5; i++) { const a = i * 1.256; oval(x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 2, 2, '#fff6ee'); }
    oval(x, y, 1.4, 1.4, '#ffc23a');
  }
  function house(x, y, w, i) {
    if (w < 7) return;
    const c = noise(i, 6), h = 38;
    rr(x + 4, y + 5, w, h, 4, 'rgba(40,20,50,.25)');
    rr(x, y, w, h, 4, down(y, y + h, [SHOPS[c], '#8a5a6a']));
    rr(x + 1, y + 1, w - 2, h * 0.45, 3, down(y, y + h * 0.45, [ROOFS[c], '#3a2440']));
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 0.7;
    for (let s = x + 5; s < x + w - 2; s += 5) { g.beginPath(); g.moveTo(s, y + 2); g.lineTo(s, y + h * 0.44); g.stroke(); }
    for (let s = x + 4; s + 7 < x + w; s += 11) { rr(s, y + h * 0.55, 7, 9, 1.5, '#ffd98a'); g.fillStyle = 'rgba(120,70,40,.5)'; g.fillRect(s + 3.2, y + h * 0.55, 0.7, 9); }
    for (let s = x + 1, n = 0; s + 4 < x + w; s += 5, n++) rr(s, y + h - 9, 5, 5, 2, n % 2 ? '#ffffff' : ROOFS[c]);
  }
  function lantern(x, y, t) {
    const sway = Math.sin(clock * 2 + t) * 0.8;
    glow(x + sway, y, 14, 'rgba(255,150,70,.45)');
    oval(x + sway, y, 3.4, 4.2, '#e8343f'); oval(x + sway - 1, y - 1, 1.1, 2, '#ff9a7a');
    rr(x + sway - 1.6, y - 5.2, 3.2, 1.6, 0.6, '#f0c050'); rr(x + sway - 1.6, y + 3.8, 3.2, 1.6, 0.6, '#f0c050'); rr(x + sway - 0.4, y + 5, 0.8, 3, 0.4, '#f0c050');
  }

  function street() {
    const rw = roadW(), half = rw / 2;
    g.fillStyle = down(0, H, ['#e2b394', '#d8b59c', '#c9a892']); g.fillRect(0, 0, W, H);
    // gardens, houses and trees, as far out as the screen reaches
    const step = 48, first = Math.floor(dist / step) - 3;
    for (let i = first; i < first + H / step + 7; i++) {
      const y = riderY() - (i * step - dist), c = centre(i * step);
      for (const side of [-1, 1]) {
        const edge = c + side * (half + 13), room = side < 0 ? edge : W - edge;
        for (let col = 0, used = 0; used < room; col++) {
          const k = i * 31 + col * 7 + (side + 1) * 101, w = col === 0 ? 34 : 30 + noise(k, 14);
          const left = side < 0 ? edge - used - w : edge + used, cy = y - 20 + (col % 2) * 17;
          if (col > 0 && noise(k + 3, 3) === 0) { tree(left + w / 2, cy + 12, 14); tree(left + w / 2 + 9, cy + 28, 9); }
          else house(left, cy, w, k);
          used += w + 5;
        }
        const k = i * 13 + (side + 1) * 5, px = c + side * (half + 9);
        if (noise(k, 3) === 0) tree(px + side * 3, y + 22, 9);
        else if (noise(k + 1, 3) === 0) lantern(px, y + 16, i);
        if (noise(k + 2, 3) === 0) frangipani(px, y + 33);
      }
    }
    // the road
    stroke(0, rw + 16, '#eadbc8'); stroke(0, rw + 7, '#fff8ee'); stroke(0, rw + 7, '#d9546a', [9, 9]);
    stroke(0, rw, '#554b68'); stroke(0, rw * 0.72, '#5d5372'); stroke(0, rw * 0.3, '#655a7a');
    stroke(-half + 3, 1.2, '#fff3da'); stroke(half - 3, 1.2, '#fff3da');
    stroke(-rw / 6, 1.6, 'rgba(255,240,210,.8)', [11, 13]); stroke(rw / 6, 1.6, 'rgba(255,240,210,.8)', [11, 13]);
    // strings of lanterns across the street
    for (let i = Math.floor(dist / 420) - 1; i < dist / 420 + 3; i++) {
      const d = i * 420 + 300, y = riderY() - (d - dist), c = centre(d);
      if (y < -30 || y > H + 30 || d > ROAD_LENGTH - 100) continue;
      g.strokeStyle = 'rgba(60,30,50,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(c - half - 8, y); g.quadraticCurveTo(c, y + 18, c + half + 8, y); g.stroke();
      for (let n = 1; n < 7; n++) { const t = n / 7; lantern(c - half - 8 + (rw + 16) * t, y + 36 * t * (1 - t) + 4, n); }
    }
    // the finish banner
    const fy = riderY() - (ROAD_LENGTH + 40 - dist);
    if (fy > -30 && fy < H + 30) {
      const c = centre(ROAD_LENGTH + 40);
      for (let i = 0; i < rw; i += 6) for (let j = 0; j < 2; j++) { g.fillStyle = (Math.round(i / 6) + j) % 2 ? '#fff' : '#2a2030'; g.fillRect(c - half + i, fy + j * 6 + 10, 6, 6); }
      rr(c - half - 6, fy - 13, rw + 12, 18, 6, down(fy - 13, fy + 5, ['#9a68d0', '#5a2f8a'])); words('THE LAKE', c, fy, 11, '#fff');
    }
  }

  const softShadow = (x, y, w, h) => { rr(x - w / 2 + 3, y - h / 2 + 5, w, h, w / 2.5, 'rgba(25,10,40,.18)'); rr(x - w / 2 + 2, y - h / 2 + 3, w - 1, h - 1, w / 2.5, 'rgba(25,10,40,.18)'); };
  const wheel = (x, y, w, h) => rr(x - w / 2, y - h / 2, w, h, w / 2, '#211c28');
  function pothole(px, y) { oval(px, y, 11, 7, '#8a7e98'); oval(px, y + 1, 9, 5.4, '#2a2333'); oval(px + 1, y + 2.4, 6, 3, '#3d3548'); }
  function car(px, y, col) {
    softShadow(px, y, 22, 36);
    [-11, 11].forEach(d => [-10, 10].forEach(e => wheel(px + d, y + e, 4, 9)));
    rr(px - 11, y - 18, 22, 36, 8, across(px - 11, px + 11, ['#7a4a5a', col, '#ffffff', col, '#7a4a5a']));
    rr(px - 8, y - 9, 16, 8, 3, down(y - 9, y - 1, ['#e8f8ff', '#5f86b0'])); rr(px - 8, y + 7, 16, 6, 2.5, '#4a6890'); rr(px - 8, y, 16, 7, 3, col);
    [-7, 7].forEach(d => { glow(px + d, y - 19, 7, 'rgba(255,240,170,.55)'); oval(px + d, y - 16.5, 2.4, 1.5, '#fff6c0'); oval(px + d, y + 16.5, 2.4, 1.5, '#ff4050'); });
  }
  function bus(px, y) {
    softShadow(px, y, 24, 60);
    [-12, 12].forEach(d => [-19, 19].forEach(e => wheel(px + d, y + e, 4, 11)));
    rr(px - 12, y - 30, 24, 60, 7, across(px - 12, px + 12, ['#b9802a', '#ffd458', '#ffe99a', '#ffd458', '#b9802a']));
    rr(px - 9, y - 27, 18, 8, 3, down(y - 27, y - 19, ['#e8f8ff', '#5f86b0']));
    for (let i = 0; i < 4; i++) { rr(px - 11, y - 15 + i * 10, 3, 8, 1, '#4a6890'); rr(px + 8, y - 15 + i * 10, 3, 8, 1, '#4a6890'); }
    rr(px - 6, y - 13, 12, 34, 4, '#fff0bc'); words('BUS', px, y + 7, 8, '#6b3aa6', '#fff');
    [-7, 7].forEach(d => oval(px + d, y + 28.5, 2.6, 1.4, '#ff4050'));
  }
  function otherBike(px, y, col) {
    softShadow(px, y, 12, 28);
    wheel(px, y - 11, 5, 10); wheel(px, y + 11, 5, 10);
    rr(px - 4.5, y - 9, 9, 18, 4.5, col); rr(px - 8, y - 9, 16, 1.8, 0.9, '#2a2430');
    oval(px, y + 1, 6, 5.5, '#4a6a92'); oval(px, y - 3, 4.6, 4.6, col); oval(px - 1.4, y - 4.6, 1.5, 1.5, 'rgba(255,255,255,.75)');
    oval(px, y + 11.5, 2, 1.3, '#ff4050');
  }
  function dog(px, y, dir, t) {
    const step = Math.sin(t * 18) * 2;
    oval(px + 2, y + 6, 11, 3.5, 'rgba(25,10,40,.25)');
    [-6, -2, 2, 6].forEach((d, i) => rr(px + d - 1.2, y + 1, 2.4, 6 + (i % 2 ? step : -step) / 2, 1.2, '#8a5a32'));
    oval(px, y, 9, 5, '#d99a58'); oval(px, y + 1.5, 6, 2.6, '#f4d2a0');
    oval(px - dir * 9, y - 4, 5, 4.6, '#d99a58'); oval(px - dir * 7, y - 7, 2, 3.4, '#8a5a32');
    oval(px - dir * 11, y - 4.6, 0.9, 0.9, '#2a1a1f'); oval(px - dir * 13.4, y - 2.6, 1.5, 1.2, '#2a1a1f');
    g.strokeStyle = '#d99a58'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(px + dir * 8, y - 1); g.quadraticCurveTo(px + dir * 13, y - 4, px + dir * 11, y - 9 + step / 2); g.stroke();
  }
  // Ioannis on his white motorbike, seen from behind and a little above
  function rider(px, y, lean, moving) {
    softShadow(px, y + 3, 18, 40);
    glow(px, y - 26, 22, 'rgba(255,245,190,.4)');
    wheel(px, y - 14, 5.5, 12);
    rr(px - 10, y - 10, 20, 2.2, 1.1, '#8a92a0'); oval(px - 11, y - 9, 2.4, 2.4, '#2a2430'); oval(px + 11, y - 9, 2.4, 2.4, '#2a2430');
    rr(px - 6, y - 13, 12, 9, 5, '#ffffff'); rr(px - 2.5, y - 14, 5, 3, 1.5, '#fff6c0');
    // white body: front shield, footboards, wide tail
    const white = w => across(px - w, px + w, ['#c3cad6', '#ffffff', '#ffffff', '#c3cad6']);
    wheel(px, y + 23, 7, 10);
    rr(px - 9.5, y - 12, 19, 10, 5, white(9.5)); rr(px - 2.5, y - 13, 5, 3, 1.5, '#fff6c0');
    rr(px - 7, y - 6, 14, 14, 4, white(7)); rr(px - 10.5, y + 4, 21, 19, 9, white(10.5));
    rr(px - 5, y + 17.5, 10, 3.6, 1.8, '#ff4050'); rr(px - 6, y + 22, 12, 2, 1, '#aab2c0');
    // trousers, back, arms
    [[-1, '#c4607a'], [1, '#5f6fae']].forEach(([s, col]) => { rr(px + s * 8 - 2.8, y - 1, 5.6, 14, 2.8, col); [2, 6, 10].forEach(d => oval(px + s * 8, y + d, 1.2, 1.2, '#f6ddcf')); });
    const bx = px + lean;
    rr(bx - 8, y - 6, 16, 14, 7, across(bx - 8, bx + 8, ['#c98f68', '#f4c9a2', '#c98f68']));
    g.strokeStyle = '#e0aa82'; g.lineCap = 'round'; g.lineWidth = 3.6;
    [-1, 1].forEach(s => { g.beginPath(); g.moveTo(bx + s * 6, y - 3); g.quadraticCurveTo(bx + s * 11, y - 5, px + s * 9, y - 9); g.stroke(); });
    // curls
    const curl = [[-4,-10,4.4],[4,-10,4.4],[0,-12,5],[-5.5,-5,4],[5.5,-5,4],[0,-6,5.5],[-3.5,-1,3.4],[3.5,-1,3.4],[0,1.5,3.4]];
    curl.forEach(([dx, dy, r]) => oval(bx + dx, y + dy, r, r, '#3a241c'));
    curl.forEach(([dx, dy, r], i) => { g.strokeStyle = i % 2 ? '#6b4430' : '#57362a'; g.lineWidth = 1.1; g.beginPath(); g.arc(bx + dx, y + dy, r * 0.55, 2.6, 5.4); g.stroke(); });
    if (moving) for (let i = 0; i < 3; i++) { const p = (clock * 2.4 + i / 3) % 1; oval(px + 6 + Math.sin(i * 3) * 2, y + 28 + p * 18, 1.5 + p * 3.5, 1.5 + p * 3.5, `rgba(255,255,255,${0.35 * (1 - p)})`); }
  }

  function ride() {
    g.save();
    if (shake > 0) g.translate(Math.sin(clock * 70) * 3, 0);
    street();
    for (const o of traffic) {
      const [px, y] = where(o);
      if (y < -50 || y > H + 50) continue;
      if (o.kind === 'pothole') pothole(px, y);
      else if (o.kind === 'car') car(px, y, SHOPS[o.colour % 6]);
      else if (o.kind === 'bus') bus(px, y);
      else if (o.kind === 'moto') otherBike(px, y, ['#e8505a', '#3f94d8', '#3fbf8f', '#a86fe0'][o.colour % 4]);
      else dog(px, y, o.dir, clock);
      if (o.kind === 'dog' && y < 40 && y > -50) words('!', centre(dAt(50)) + (o.lane - 1) * roadW() / 3, 48, 16, '#ffd21f');
      if (o.hit && y < riderY() + 30) words('OUCH!', px, y - 14, 11, '#ffd21f');
    }
    if (!(safe > 0 && Math.floor(clock * 12) % 2)) rider(x, riderY(), state === 'ride' ? steering() * 2 : 0, state === 'ride');
    g.restore();
    // warm evening light over everything
    g.fillStyle = down(0, H, ['rgba(255,140,90,.26)', 'rgba(255,200,120,.06)', 'rgba(90,50,150,.16)']); g.fillRect(0, 0, W, H);
    if (state === 'ride' || state === 'arrive') {
      for (let i = 0; i < 3; i++) {
        const hx = 14 + i * 16, hy = 14; g.fillStyle = i < lives ? '#ff3a5c' : 'rgba(60,40,70,.6)'; g.strokeStyle = '#fff'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(hx, hy + 5); g.bezierCurveTo(hx - 9, hy - 1, hx - 5, hy - 9, hx, hy - 3); g.bezierCurveTo(hx + 5, hy - 9, hx + 9, hy - 1, hx, hy + 5); g.stroke(); g.fill();
      }
      const bw = Math.min(70, W - 80), bx = W - bw - 10, p = Math.min(1, dist / ROAD_LENGTH);
      rr(bx - 2, 9, bw + 4, 10, 5, 'rgba(40,20,70,.75)'); rr(bx, 11, Math.max(6, bw * p), 6, 3, '#4fe0a8'); oval(bx + bw * p, 14, 4.5, 4.5, '#ffd21f');
      if (state === 'ride' && stateT < 3 && dist < 400) { words('hold left', W * 0.25, H - 22, 10, '#fff'); words('hold right', W * 0.75, H - 22, 10, '#fff'); }
    }
  }

  // ---------- the lake: where he parks ----------
  function lake(t) {
    const hz = Math.round(H * 0.3), shore = Math.round(H * 0.5);
    ['#5a3f86', '#8a55a8', '#c96a9a', '#ee8f7a', '#f8bd72', '#fde0a0'].forEach((c, i) => R(0, hz * i / 6, W, hz / 6 + 1, c));
    E(W * 0.62, hz - 16, 17, 17, '#fff0b8');
    const karst = (cx, w, h, col) => { for (let i = -w; i <= w; i++) { const k = 1 - Math.pow(Math.abs(i) / w, 2.4); R(cx + i, hz - h * k - noise(i + cx, 4), 1, h * k + 4, col); } };
    karst(W * 0.12, 24, 62, '#4f5a7a'); karst(W * 0.34, 17, 40, '#65708c'); karst(W * 0.88, 28, 74, '#4f5a7a'); karst(W * 0.72, 15, 34, '#65708c');
    for (let y = hz; y < shore; y += 2) R(0, y, W, 2, y < hz + 8 ? '#e9a988' : y < hz + 30 ? '#8a8fb8' : '#4f7fa8');
    for (let i = 0; i < 38; i++) { const y = hz + 4 + noise(i, shore - hz - 8); R((noise(i * 5 + 1, W) + t * 5) % W, y, 4 + i % 5, 1, '#ffffff55'); }
    for (let y = hz + 2; y < shore; y += 4) R(W * 0.62 - 10 + Math.sin(y + t * 3) * 3, y, 20, 1, '#fff0b8aa');
    // a little boat with a man in a conical hat
    const bx = W * 0.3 + Math.sin(t * 0.5) * 6, by = hz + 34 + Math.sin(t * 2);
    R(bx - 18, by, 36, 4, '#5a3a22'); R(bx - 14, by + 4, 28, 3, '#3f2818'); R(bx - 2, by - 9, 6, 9, '#7a4a6a');
    g.fillStyle = '#e8d08a'; g.beginPath(); g.moveTo(bx - 8, by - 8); g.lineTo(bx + 1, by - 17); g.lineTo(bx + 10, by - 8); g.fill();
    // lotus flowers
    [[0.1, 20], [0.82, 14], [0.68, 40], [0.92, 48]].forEach(([u, dy]) => { const lx = W * u, ly = hz + dy + 6; E(lx, ly + 3, 9, 3, '#3f8a4a'); O(lx, ly, 3, 3, '#f4a0c0'); R(lx - 1, ly - 4, 2, 3, '#ffd0e0'); });
    // grassy bank, jetty and palm
    R(0, shore, W, H - shore, '#6f9a4f'); R(0, shore, W, 3, '#9ac46a');
    for (let i = 0; i < 70; i++) R(noise(i * 3 + 2, W), shore + 6 + noise(i * 7, H - shore - 8), 2, 3, i % 2 ? '#5a8440' : '#85b25e');
    for (let i = 0; i < 6; i++) B(W * 0.72, shore - 30 + i * 8, 26, 6, i % 2 ? '#a9764a' : '#966438');
    for (let i = 0; i < 80; i++) R(14 + Math.sin(i / 40) * 8, H * 0.62 - i, 6, 1, i % 6 < 3 ? '#8a5a32' : '#a06c40');
    for (let a = 0; a < 7; a++) { const ang = Math.PI + a * Math.PI / 6; for (let i = 0; i < 9; i++) E(20 + Math.cos(ang) * i * 4.5, H * 0.62 - 80 + Math.sin(ang) * i * 3 + i * i * 0.28, 5 - i * 0.35, 2.5, a % 2 ? '#2f7a44' : '#44975a'); }
  }
  // the white motorbike from the side
  function sideBike(px, y) {
    E(px, y + 1, 30, 4, 'rgba(0,0,0,.3)');
    [-18, 18].forEach(d => { O(px + d, y - 8, 8, 8, '#222'); E(px + d, y - 8, 3, 3, '#c9cfd6'); });
    B(px - 24, y - 21, 24, 13, '#ffffff'); B(px - 2, y - 14, 15, 6, '#ffffff'); B(px + 9, y - 27, 8, 19, '#ffffff'); B(px + 13, y - 18, 11, 6, '#ffffff');
    R(px - 23, y - 11, 22, 2, '#cfd3da'); B(px - 20, y - 25, 19, 4, '#222'); R(px - 25, y - 18, 3, 5, '#ff4050');
    R(px + 13, y - 30, 3, 20, '#9aa1ad'); R(px + 8, y - 32, 10, 3, '#222'); R(px + 15, y - 24, 5, 5, '#fff2a8'); R(px - 26, y - 14, 12, 3, '#9aa1ad');
  }
  function limb(x1, y1, x2, y2, w, col) {
    g.lineCap = 'round';
    [[w + 2, C.line], [w, col]].forEach(([lw, c]) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); });
  }
  function parkScene() {
    lake(clock);
    const gy = Math.round(H * 0.625), t = state === 'park' ? stateT : 9;
    const k = Math.min(1, t / 1.8), ease = 1 - (1 - k) * (1 - k);
    const bikeX = -40 + (W * 0.28 + 40) * ease;
    sideBike(bikeX, gy);
    if (t < 2.2) {                                  // sitting on it, with his leg down to the footrest
      g.drawImage(Ioannis.canvas('walk', 0, false), 0, 0, 64, 57, Math.round(bikeX - 39), gy - 73, 64, 57);
      limb(bikeX - 7, gy - 20, bikeX + 5, gy - 18, 7, '#8d68a8'); limb(bikeX + 5, gy - 18, bikeX + 4, gy - 6, 6, '#5f6fae');
      limb(bikeX + 4, gy - 4, bikeX + 9, gy - 4, 3, '#ecbd96');
      limb(bikeX - 3, gy - 34, bikeX + 10, gy - 31, 4, '#ecbd96');   // hand on the handlebar
    } else {                                        // standing, looking out over the water
      const ix = Math.round(W * 0.56);
      E(ix, gy + 1, 15, 4, 'rgba(0,0,0,.25)');
      g.drawImage(Cast.canvas('ioannisBack', true), ix - 32, gy - 93);
    }
    if (state === 'treasure' || state === 'done') { reward(); sideBike(bikeX, gy); g.drawImage(Cast.canvas('ioannisBack', true), Math.round(W * 0.56) - 32, gy - 93); }
  }
  function rod(cx, cy) {
    const line = (x1, y1, x2, y2, w, c) => { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)); for (let i = 0; i <= n; i++) R(x1 + (x2 - x1) * i / n - w / 2, y1 + (y2 - y1) * i / n - w / 2, w, w, c); };
    line(cx - 36, cy + 42, cx + 34, cy - 46, 7, C.line); line(cx - 36, cy + 42, cx - 18, cy + 19, 5, '#8a5a32');
    line(cx - 18, cy + 19, cx + 34, cy - 46, 3, '#8a55c2');
    [0.25, 0.5, 0.75, 1].forEach(k => O(cx - 18 + 52 * k + 3, cy + 19 - 65 * k, 2, 2, '#e0b64a'));
    O(cx - 16, cy + 26, 8, 8, '#e0b64a'); E(cx - 16, cy + 26, 3, 3, '#3fae83'); R(cx - 6, cy + 30, 6, 2, '#222');
    line(cx + 37, cy - 45, cx + 37, cy + 18, 1, '#ffffff');
    O(cx + 37, cy + 24, 4, 5, '#e0303a'); R(cx + 34, cy + 24, 7, 4, '#ffffff'); line(cx + 37, cy + 30, cx + 37, cy + 36, 1, '#fff'); R(cx + 34, cy + 36, 3, 1, '#fff');
  }
  let treasureAt = 0;
  function reward() {
    const t = clock - treasureAt;
    R(0, 0, W, H, `rgba(20,10,45,${Math.min(0.55, t * 0.5)})`);
    const cx = W * 0.3, cy = H * 0.2 + Math.sin(t * 2) * 4;
    g.fillStyle = 'rgba(255,230,140,.25)';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.5; g.beginPath(); g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100); g.lineTo(cx + Math.cos(a + 0.22) * 100, cy + Math.sin(a + 0.22) * 100); g.fill(); }
    [56, 44, 32].forEach(r => E(cx, cy, r, r, 'rgba(255,236,160,.2)'));
    if (t > 0.5) rod(cx, cy);
    if (t > 1.3) {
      g.globalAlpha = Math.min(1, (t - 1.3) / 0.8);
      const ax = W - 60, ay = Math.round(H * 0.625) - 95;
      E(ax + 32, ay + 44, 30, 56, 'rgba(255,240,170,.45)');
      g.drawImage(apolloSprite, ax, ay); g.globalAlpha = 1;
    }
    for (let i = 0; i < 10; i++) if ((t * 3 + i) % 2 < 1.3) { const a = i * 2.4 + t, r = 52 + (i * 13) % 30, sx = cx + Math.cos(a) * r, sy = cy + Math.sin(a * 1.3) * r; R(sx - 2, sy, 5, 1, '#fff7c0'); R(sx, sy - 2, 1, 5, '#fff7c0'); }
  }

  // ---------- size and loop ----------
  let hiRes = null;
  function resize() {
    const k = Math.max(1, Math.floor(Math.min(innerWidth / 180, innerHeight / 310)));
    W = Math.ceil(innerWidth / k); H = Math.ceil(innerHeight / k); hiRes = null;
  }
  // the ride is drawn smoothly at the screen's full sharpness; the lake stays pixel art
  function setSharpness(smooth) {
    if (smooth === hiRes) return;
    hiRes = smooth;
    const s = smooth ? (innerWidth / W) * Math.min(2.5, window.devicePixelRatio || 1) : 1;
    cv.width = Math.round(W * s); cv.height = Math.round(H * s);
    cv.style.imageRendering = smooth ? 'auto' : 'pixelated';
    g.setTransform(s, 0, 0, s, 0, 0); g.imageSmoothingEnabled = smooth;
  }
  addEventListener('resize', resize); resize();
  let last = null, showReward = false;
  function loop(now) {
    const dt = last === null ? 0 : Math.min(0.033, (now - last) / 1000); last = now; clock += dt;
    if (handedOver) return;                        // level 5 is on screen now
    update(dt);
    if (state === 'treasure' && !showReward) { showReward = true; treasureAt = clock; }
    if (state === 'ride' || state === 'title') showReward = false;
    const atLake = ['park', 'treasure', 'done'].includes(state);
    setSharpness(!atLake);
    g.clearRect(0, 0, W, H);
    if (atLake) parkScene();
    else ride();
    if (state === 'arrive' && stateT > 1.6) R(0, 0, W, H, `rgba(20,10,45,${(stateT - 1.6) / 0.8})`);
    if (state === 'park' && stateT < 0.6) R(0, 0, W, H, `rgba(20,10,45,${1 - stateT / 0.6})`);
    requestAnimationFrame(loop);
  }
  window.Level4 = { quiet(v) { if (volume) volume.gain.setTargetAtTime(v === null ? SONG_VOLUME : v, AC.currentTime, 0.4); }, get info() { return { state, dist, x, lives, W, H, traffic, centre: centre(dist), roadW: roadW(), where, riderY: riderY() }; } };
  makeTraffic(); x = centre(0);
  unlockAudio();
  const q = new URLSearchParams(location.search);
  if (q.get('end')) park();
  else if (q.get('at')) restart(ROAD_LENGTH * Math.min(0.95, +q.get('at')));
  else say({ text: '<h2>Level 4</h2>“Welcome to Ho Chi Minh! Complete your last mission and claim your prize!”<br><br>Hold the <b>left</b> or <b>right</b> side of the screen to steer.', button: 'Ride!', onNext: () => restart() });
  requestAnimationFrame(loop);
})();
