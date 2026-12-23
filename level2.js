// Ioannis's Adventure - Level 2: Tolo Beach
// Testing tip: level2.html?match=1 (or 2, 3) jumps straight to a match, ?match=4 to the reward.
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('game'), g = cv.getContext('2d');
  let W = 292, H = 630;

  // ====== things you may want to change ======
  const POINTS_TO_WIN = 3;
  const LOSE_MESSAGE = 'yati you losing for';
  // speed: how fast they run. flight: seconds their shot takes (lower = faster). mistake: how often they slip up.
  const OPPONENTS = [
    { id: 'long', name: 'Long Nguyen', stripe: '#2f7fc4', speed: 90, flight: 1.45, mistake: 0.23, spread: 0.65,
      intro: 'Your new friend Long is up first.',
      hello: 'Ready, bro? No mercy!', scores: ['YES!', 'Did you see that?'], loses: ['Oops..', 'Nice one!'] },
    { id: 'imose', name: 'Imose', stripe: '#c0468c', speed: 130, flight: 1.1, mistake: 0.14, spread: 0.9,
      intro: 'Imose enters the tournament. She loves a corner shot.',
      hello: "Pame re bubla, paaame", scores: ['Malaka', 'Paaame re losermu', 'Ti are you losing for?'], loses: ['take these nuts', '...'] },
    { id: 'dad', name: 'Dad', stripe: '#c94a3a', speed: 185, flight: 0.88, mistake: 0.09, spread: 0.92,
      intro: 'The final opponent: your dad, blessed with divine speed.',
      hello: 'PAME', scores: ['I still got it', 'Faster, my son!'], loses: ['Bravo re malaka!', 'Kala..'] },
  ];

  // ====== sound ======
  let audio = null;
  function unlockAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audio) audio = new AC();
    if (audio.state !== 'running') audio.resume();
  }
  function beep(freqs, len = 0.09, type = 'square', vol = 0.2) {
    if (!audio || audio.state !== 'running') return;
    freqs.forEach((f, i) => {
      const o = audio.createOscillator(), a = audio.createGain(), t = audio.currentTime + i * len * 0.8;
      o.type = type; o.frequency.value = f;
      a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(a).connect(audio.destination); o.start(t); o.stop(t + len);
    });
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(n => addEventListener(n, unlockAudio, true));

  // ====== music: your own song file, placed next to level2.html ======
  const SONG_FILE = 'beat_it.mp3';
  const SONG_START = 11;                        // seconds into the song
  const MUSIC_VOLUME = 0.25;                    // 0 = silent, 1 = the file's full volume
  let song = null;                              // whatever is playing now
    const songData = fetch(SONG_FILE).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  let decoded = null;
  async function startMusic() {
    stopMusic();
    const mine = song = {};                     // ignore this attempt if the music is stopped meanwhile
    const file = await songData;
    if (file && audio && !decoded)
      decoded = await new Promise(done => audio.decodeAudioData(file.slice(0), done, () => done(null)));
    if (song !== mine) return;
    if (!decoded) return playPlainly(mine);     // second way, e.g. when the page was opened as a file
    const src = audio.createBufferSource(), v = audio.createGain();
    src.buffer = decoded; src.loop = true; src.loopStart = SONG_START; src.loopEnd = decoded.duration;
    v.gain.setValueAtTime(0.0001, audio.currentTime);                     // fade in
    v.gain.linearRampToValueAtTime(MUSIC_VOLUME, audio.currentTime + 1.5);
    src.connect(v).connect(audio.destination); src.start(0, SONG_START);
    mine.stop = () => src.stop();
    mine.gain = v.gain;
  }
  function playPlainly(mine) {
    const player = new Audio(`${SONG_FILE}#t=${SONG_START}`);
    player.loop = true; player.volume = MUSIC_VOLUME;
    mine.stop = () => player.pause();
    player.play().catch(() => { if (song === mine) songMissing(); });
  }
  // only while testing on your own computer: say why there is no music
  function songMissing() {
    if (!['localhost', '127.0.0.1', ''].includes(location.hostname) || document.getElementById('nosong')) return;
    const note = document.createElement('div');
    note.id = 'nosong'; note.textContent = `No music: could not play "${SONG_FILE}". Put it next to level2.html with exactly that name. (tap to close)`;
    note.style.cssText = 'position:fixed;left:8px;right:8px;top:90px;z-index:9;background:#fff;color:#a00;border:3px solid #a00;padding:8px;font:13px monospace';
    note.onclick = () => note.remove();
    document.body.append(note);
  }
  // slide the volume smoothly instead of cutting the song off
  function fadeMusic(to, secs) {
    if (!song || !song.gain) return;
    const t = audio.currentTime;
    song.gain.cancelScheduledValues(t); song.gain.setValueAtTime(song.gain.value, t); song.gain.linearRampToValueAtTime(to, t + secs);
  }
  function stopMusic() { if (song && song.stop) song.stop(); song = null; }
  document.addEventListener('visibilitychange', () => {   // hush when he leaves the game
    if (!audio) return;
    if (document.hidden) audio.suspend(); else audio.resume();
  });

  // ====== court: u -1 left .. 1 right, v 0 far .. 1 near ======
  const NET = 0.48;
  const courtW = () => Math.min(W, Math.round(H * 0.5));   // stays phone-shaped on wide screens
  const P = (u, v) => [W / 2 + u * courtW() * (0.27 + 0.20 * v), H * (0.45 + 0.43 * v)];
  const groundDist = (a, b) => { const [x1, y1] = P(a.u, a.v), [x2, y2] = P(b.u, b.v); return Math.hypot(x1 - x2, y1 - y2); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const between = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  // ====== game state ======
  const REACH = 46, PERFECT = 24, REACH_HEIGHT = 62;
  let state = 'title', clock = 0, stateTime = 0, who = 0;
  const him = { u: 0.2, v: 0.85, swing: 0, cool: 0, power: 0, moved: 0 };
  const foe = { u: 0, v: 0.12, swing: 0, goal: null, wait: 0, moved: 0 };
  let ball = null, score = [0, 0], serveNext = 0, pause = 0, banner = null, bubble = null, sparks = [];
  const setState = s => { state = s; stateTime = 0; fingers.clear(); };

  // ====== dialogue boxes ======
  function show({ text, button, onNext, speaker, portrait, cls = 'dim' }) {
    $('screen').hidden = false; $('screen').className = cls;
    const pic = $('hermes'); pic.hidden = !portrait;
    if (portrait) { const p = pic.getContext('2d'); p.clearRect(0, 0, 48, 64); portrait(p); }
    $('speaker').hidden = !speaker; $('speaker').textContent = speaker || '';
    $('text').innerHTML = text;
    $('next').textContent = button;
    $('next').onclick = () => { unlockAudio(); beep([520, 780]); $('screen').hidden = true; onNext(); };
  }
  const nikeFace = p => p.drawImage(Cast.canvas('nike'), 8, 0, 48, 64, 0, 0, 48, 64);
  const faceOf = id => p => p.drawImage(Cast.canvas(id, true), 8, 0, 48, 64, 0, 0, 48, 64);

  function place(text) { $('place').textContent = text; }
  function updateScore() {
    const c = $('counter');
    c.hidden = !['play', 'matchEnd'].includes(state);
    c.textContent = `You ${score[0]} : ${score[1]} ${OPPONENTS[who].name}`;
  }

  // ====== story ======
  // the opening view of Tolo. Phones only allow sound after a tap, so the music starts with the button
  function start() {
    setState('title');
    show({ cls: 'low', text: '<h2>Level 2: Tolo Beach</h2>The journey continues by the sea.<br>Turn your sound on.', button: 'Pame!',
      onNext: () => { if (!song) startMusic(); setState('pan'); } });
    // some browsers (Chrome, coming from level 1) allow sound straight away; phones wait for the button
    unlockAudio();
    setTimeout(() => { if (audio && audio.state === 'running' && !song) startMusic(); }, 150);
  }
  function meetNike() {
    setState('nike');
    setTimeout(() => show({ speaker: 'Nike', portrait: nikeFace, button: 'Next', onNext: tournament,
      text: 'Welcome to Tolo Ioannis. Let’s play a game of raketta. Defeat your opponents, prove your skills, and claim the next legendary treasure!' }), 900);
  }
  function tournament() {
    show({ text: '<h2>THE TOLO BEACH CHAMPIONSHIP</h2>Three challengers. One champion.', button: 'Next', onNext: howTo });
  }
  function howTo() {
    show({ speaker: 'How to play', button: "Let's play", onNext: () => matchIntro(0),
      text: `<ul><li><b>Drag</b> anywhere to move.</li><li><b>Tap</b> when the ball is close to hit it.</li>
        <li><b>Hold, then let go</b> for a power hit.</li><li>Tap when the ring turns <b>gold</b> for a perfect hit.</li>
        <li>Don't let the ball bounce twice. First to ${POINTS_TO_WIN} wins.</li></ul>` });
  }
  function matchIntro(i) {
    who = i; score = [0, 0]; ball = null; bubble = null; banner = null; setState('intro');
    const o = OPPONENTS[i];
    show({ speaker: `Match ${i + 1}: ${o.name}`, portrait: faceOf(o.id), text: o.intro, button: 'Play', onNext: startMatch });
  }
  function startMatch() {
    score = [0, 0]; serveNext = 0; setState('play'); updateScore();
    Object.assign(him, { u: 0.2, v: 0.85, swing: 0, cool: 0 });
    Object.assign(foe, { u: 0, v: 0.12, swing: 0 });
    say(OPPONENTS[who].hello);
    newPoint();
  }
  function say(text) { bubble = { text, time: 2.2 }; }

  // ====== rallies ======
  // a ball flies from one spot to another in an arc, then bounces once more in the same direction
  function hit(by, from, to, time, opts = {}) {
    ball = { by, from: { u: from.u, v: from.v }, to, time, t: 0, z: 0, u: from.u, v: from.v, bounces: 0,
      height: opts.height || 34 + time * 30, z0: 26, fault: opts.fault || null, fast: !!opts.fast };
    beep(opts.fast ? [660, 990] : [430], 0.06, 'square', 0.22);
  }
  function newPoint() {
    foe.goal = null;
    if (serveNext === 0) ball = { waiting: true };
    else { ball = null; pause = 1.1; }
  }
  function serve(by) {
    if (by === 0) {
      him.swing = 0.25;
      hit(0, him, { u: between(-0.55, 0.55), v: between(0.1, 0.3) }, 1.6);
      planFoe(0);
    } else {
      const o = OPPONENTS[who];
      foe.swing = 0.25;
      hit(1, foe, { u: between(-0.5, 0.5), v: between(0.65, 0.85) }, o.flight + 0.2);
    }
  }

  // where the opponent runs to, and whether this is one they will fluff
  function planFoe(extra) {
    const o = OPPONENTS[who], b = ball;
    foe.wait = who === 2 ? 0.12 : who === 1 ? 0.2 : 0.3;
    const fooled = Math.random() < o.mistake * 0.45 + extra;      // runs the wrong way
    const goal = { u: b.to.u + (b.to.u - b.from.u) * 0.12, v: clamp(b.to.v - 0.03, 0.02, NET - 0.1) };
    if (fooled) goal.u = b.to.u > 0 ? b.to.u - 0.9 : b.to.u + 0.9;
    foe.goal = goal;
  }

  function foeReturns() {
    const o = OPPONENTS[who];
    foe.swing = 0.25;
    // aim away from him; Imose and Dad are better at it
    const side = him.u > 0 ? -1 : 1;
    let to = { u: side * between(0.15, o.spread), v: between(0.62, 0.9) };
    let time = o.flight * between(0.95, 1.08), fault = null, fast = false;
    if (who === 1 && Math.random() < 0.35) to = { u: side * between(0.7, 0.85), v: between(0.86, 0.94) };   // corner
    if (who === 2 && Math.random() < 0.2) { to = { u: between(-0.6, 0.6), v: 0.6 }; time = 1.35; }           // tricky drop
    else if (who === 2 && Math.random() < 0.3) { time *= 0.9; fast = true; }                                // smash
    if (Math.random() < o.mistake * 0.5) {
      if (Math.random() < 0.5) { fault = 'Into the line!'; to = { u: to.u * 0.6, v: NET - 0.04 }; }
      else { fault = 'Out!'; to = { u: side * 1.35, v: between(0.7, 0.95) }; }
    }
    hit(1, foe, to, time, { fault, fast, height: fault === 'Into the line!' ? 24 : 0 });
    foe.goal = { u: 0, v: 0.12 }; foe.wait = 0.15;
  }

  function himReturns(quality, power) {
    const strong = power > 0.35;
    const away = foe.u > 0 ? -1 : 1;
    const to = { u: away * between(0.3, quality === 'perfect' ? 0.88 : 0.68), v: between(0.06, strong ? 0.18 : 0.34) };
    let time = quality === 'perfect' ? 1.05 : 1.45;
    if (strong) time = Math.min(time, 1.4 - 0.6 * power);
    hit(0, him, to, time, { fast: strong || quality === 'perfect', height: strong ? 36 : 0 });
    if (quality === 'perfect') { burst(him, '#ffe14d', 16); banner = { text: 'PERFECT!', time: 0.8 }; beep([880, 1175, 1568], 0.07, 'triangle', 0.25); }
    else if (strong) { burst(him, '#c78bff', 12); banner = { text: 'POWER!', time: 0.7 }; }
    planFoe((quality === 'perfect' ? 0.14 : 0) + (strong ? 0.2 * power : 0));
  }

  function point(winner, why) {
    if (!ball || ball.dead) return;
    ball.dead = true; score[winner]++; pause = 1.5; serveNext = 1 - serveNext;
    banner = { text: why || (winner === 0 ? 'Your point!' : `${OPPONENTS[who].name} scores`), time: 1.4 };
    const o = OPPONENTS[who];
    say(pick(winner === 1 ? o.scores : o.loses));
    beep(winner === 0 ? [660, 880] : [300, 200], 0.12, 'triangle', 0.25);
    updateScore();
    if (score[winner] >= POINTS_TO_WIN) setState('matchEnd');
  }

  function burst(at, col, n) {
    const [x, y] = P(at.u, at.v);
    for (let i = 0; i < n; i++) sparks.push({ x, y: y - 28, dx: between(-70, 70), dy: between(-90, 30), t: between(0.25, 0.55), col });
  }

  // swinging: the swing stays "open" for a moment, so a slightly early tap still connects
  function swing(power = 0) {
    if (state !== 'play' || !ball) return;
    if (ball.waiting) { serve(0); return; }
    if (him.cool > 0) return;
    him.swing = 0.24; him.cool = 0.36; him.power = power; him.connected = false;
    const ready = ball.by === 1 && !ball.dead && ball.v > NET && ball.z < REACH_HEIGHT;
    him.perfect = ready && groundDist(ball, him) < PERFECT;
  }

  function updatePlay(dt) {
    him.swing = Math.max(0, him.swing - dt); him.cool = Math.max(0, him.cool - dt);
    foe.swing = Math.max(0, foe.swing - dt); him.moved = Math.max(0, him.moved - dt); foe.moved = Math.max(0, foe.moved - dt);

    // opponent footwork
    if (foe.goal) {
      if (foe.wait > 0) foe.wait -= dt;
      else {
        const d = groundDist(foe, foe.goal), step = OPPONENTS[who].speed * dt;
        if (d > 1) { const k = Math.min(1, step / d); foe.u += (foe.goal.u - foe.u) * k; foe.v += (foe.goal.v - foe.v) * k; foe.moved = 0.1; }
      }
    }
    if (pause > 0) { pause -= dt; if (pause <= 0) { if (ball && ball.dead) newPoint(); else serve(1); } }
    const b = ball;
    if (!b || b.waiting) return;

    b.t += dt / b.time;
    const k = Math.min(1, b.t);
    b.u = b.from.u + (b.to.u - b.from.u) * k; b.v = b.from.v + (b.to.v - b.from.v) * k;
    b.z = b.z0 * (1 - k) + b.height * 4 * k * (1 - k);
    if (b.t >= 1) {
      if (b.dead) { b.z = 0; return; }
      if (b.fault) return point(b.by === 0 ? 1 : 0, b.fault);
      b.bounces++;
      beep([180], 0.05, 'sine', 0.3); burst({ u: b.u, v: b.v }, '#f3dcae', 0);
      if (b.bounces >= 2) return point(b.by, null);
      // second hop: shorter, carrying on the same way
      const next = { u: b.to.u + (b.to.u - b.from.u) * 0.2,
        v: b.by === 1 ? clamp(b.to.v + (b.to.v - b.from.v) * 0.2, NET + 0.08, 1.02) : clamp(b.to.v + (b.to.v - b.from.v) * 0.2, -0.02, NET - 0.08) };
      b.from = b.to; b.to = next; b.t = 0; b.z0 = 0; b.height *= 0.42; b.time *= 0.5;
    }
    if (b.dead) return;

    if (b.by === 1 && !b.fault && him.swing > 0 && !him.connected && b.v > NET && b.z < REACH_HEIGHT && groundDist(b, him) < REACH) {
      him.connected = true;
      himReturns(him.perfect ? 'perfect' : 'good', him.power);
    } else if (b.by === 0 && b.v < NET && b.z < REACH_HEIGHT && (b.bounces > 0 || b.t > 0.88) && groundDist(b, foe) < 34) {
      foeReturns();
    }
  }

  // ====== the reward ======
  function reward() {
    setState('reward'); fadeMusic(0.08, 1); ball = null; bubble = null; banner = null; updateScore();
    beep([523, 659, 784, 1047, 1319], 0.18, 'triangle', 0.3);
    setTimeout(() => show({ speaker: "The Champion's Racket", button: 'Next', cls: 'reward',
      text: 'This legendary item will accompany you on the adventures ahead.',
      onNext: () => show({ speaker: 'Nike', portrait: nikeFace, cls: 'reward', text: 'BRAVO! Your skill is undeniable.', button: 'To be continued...',
        onNext: () => show({ cls: 'reward', text: '<h2>Level 2 complete!</h2>Your students are waiting.', button: 'Pame to level 3', onNext: goToLevel3 }) }) }), 2600);
  }

  // fade the song out, then open the classroom
  function goToLevel3() {
    fadeMusic(0, 1.2);
    setTimeout(() => { location.href = 'level3.html'; }, 1250);
  }

  // ====== touch, mouse and keys ======
  const fingers = new Map();
  const HOLD = 0.22, FULL = 0.9;
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (state === 'pan') { stateTime = 99; return; }
    // a second finger is always for hitting; the first one can drag or hit
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: clock, drag: false, extra: fingers.size > 0 });
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not important */ }
  });
  cv.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId);
    if (!f || state !== 'play') return;
    const held = clock - f.t;
    if (!f.drag && !f.extra && held < HOLD && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 9) f.drag = true;
    if (!f.extra && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 9) {
      // move him by however far the finger moved
      const s = (W / cv.clientWidth) * 1.35;
      const dx = (e.clientX - f.x) * s, dy = (e.clientY - f.y) * s;
      him.v = clamp(him.v + dy / (H * 0.43), NET + 0.1, 1.04);
      him.u = clamp(him.u + dx / (courtW() * (0.27 + 0.20 * him.v)), -1.05, 1.05);
      him.moved = 0.1;
    }
    f.x = e.clientX; f.y = e.clientY;
  });
  function release(e, cancelled) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    if (cancelled || f.drag) return;
    const held = clock - f.t;
    swing(held < HOLD ? 0 : clamp((held - HOLD) / FULL, 0, 1));
  }
  cv.addEventListener('pointerup', e => release(e, false));
  cv.addEventListener('pointercancel', e => release(e, true));
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  const keys = new Set();
  let spaceAt = null;
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); if (spaceAt === null) spaceAt = clock; }
    keys.add(e.code);
  });
  addEventListener('keyup', e => {
    keys.delete(e.code);
    if (e.code === 'Space' && spaceAt !== null) { swing(clamp((clock - spaceAt - HOLD) / FULL, 0, 1)); spaceAt = null; }
  });
  addEventListener('blur', () => { fingers.clear(); keys.clear(); spaceAt = null; });
  function keyMove(dt) {
    const x = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    const y = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
    if (!x && !y) return;
    him.u = clamp(him.u + x * dt * 1.3, -1.05, 1.05); him.v = clamp(him.v + y * dt * 0.6, NET + 0.1, 1.04); him.moved = 0.1;
  }

  // ====== drawing ======
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  function sky() {
    const horizon = Math.round(H * 0.25);
    const s = g.createLinearGradient(0, 0, 0, horizon);
    s.addColorStop(0, '#3f86d2'); s.addColorStop(1, '#cfe7f7');
    g.fillStyle = s; g.fillRect(0, 0, W, horizon);
    return horizon;
  }
  const noise = (i, n) => (((i * 2654435761) >>> 9) % Math.max(1, n));

  // ---------- tiny pixel lettering for the bar's signs ----------
  const FONT = { A: '010101111101101', C: '011100100100011', E: '111100110100111', F: '111100110100100', I: '111010010010111',
    K: '101101110101101', L: '100100100100111', N: '110101101101101', O: '010101101101010', S: '011100010001110',
    T: '111010010010010', W: '101101111111101', Y: '101101010010010', '!': '010010010000010', ' ': '000000000000000' };
  function lettering(c, text, cx, y, col) {
    let x = Math.round(cx - (text.length * 4 - 1) / 2);
    c.fillStyle = col;
    for (const ch of text) { [...FONT[ch]].forEach((bit, i) => { if (bit === '1') c.fillRect(x + i % 3, y + Math.floor(i / 3), 1, 1); }); x += 4; }
  }

  // ---------- the little beach bar ----------
  const bar = document.createElement('canvas');
  bar.width = 120; bar.height = 104;
  (() => {
    const c = bar.getContext('2d');
    const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    // corrugated blue roof on posts
    for (let x = 0; x < 120; x += 4) { box(x, 2, 2, 13, '#7fb6d6'); box(x + 2, 2, 2, 13, '#a9d2e8'); }
    box(0, 14, 120, 3, '#2f6fa8'); box(0, 1, 120, 2, '#2f6fa8');
    box(3, 17, 2, 85, '#2f6fa8'); box(115, 17, 2, 85, '#2f6fa8');
    // white kiosk with two signs
    box(8, 17, 104, 85, '#f4f0e4');
    box(11, 20, 56, 13, '#5fa9cf'); box(12, 21, 54, 11, '#fbf7ea'); lettering(c, 'COCKTAILS', 39, 24, '#d2404c');
    box(70, 20, 39, 13, '#5fa9cf'); box(71, 21, 37, 11, '#fbf7ea'); lettering(c, 'COFFEE', 89, 24, '#2a5298');
    // hatch: shelves, bottles and the man behind the bar
    box(12, 35, 96, 34, '#5fa9cf'); box(15, 37, 90, 30, '#2e2a33');
    for (let i = 0; i < 9; i++) { const x = 18 + i * 4; box(x, 43 - i % 3, 2, 7 + i % 3, ['#6fbf7a', '#d9a441', '#c9d6df', '#b8503f'][i % 4]); }
    box(17, 50, 38, 1, '#8a6a4a'); box(17, 58, 30, 1, '#8a6a4a');
    for (let i = 0; i < 6; i++) box(19 + i * 5, 53, 3, 5, i % 2 ? '#c9d6df' : '#8fb7c9');
    box(60, 46, 11, 10, '#2b1a14'); box(62, 49, 8, 9, '#c99068'); box(63, 52, 2, 1, '#2b1a14'); box(67, 52, 2, 1, '#2b1a14');
    box(57, 58, 18, 9, '#33557a');
    box(52, 36, 2, 33, '#5fa9cf');
    // the orange paddle that says TAKE AWAY!
    c.fillStyle = '#eda23c';
    c.beginPath(); c.ellipse(93, 49, 13, 12, 0, 0, 7); c.fill();
    box(91, 60, 4, 10, '#c98a3c');
    lettering(c, 'TAKE', 93, 42, '#2a1a10'); lettering(c, 'AWAY!', 93, 50, '#2a1a10'); box(92, 56, 3, 2, '#2a1a10');
    // counter with the cocktail list
    box(6, 67, 108, 4, '#7cc2e2'); box(6, 71, 108, 2, '#3f87ae');
    box(12, 74, 96, 15, '#3f9ac4'); lettering(c, 'KALIOTINA', 60, 76, '#ffffff');
    for (let i = 0; i < 3; i++) { box(18 + i * 31, 83, 22, 1, '#f4d77a'); box(18 + i * 31, 86, 18, 1, '#dff1f8'); }
    box(8, 89, 104, 13, '#e8e2d2');
    // white chair and a stool out front
    box(30, 84, 18, 3, '#fff'); box(30, 87, 3, 7, '#fff'); box(45, 87, 3, 7, '#fff'); box(36, 87, 2, 6, '#fff'); box(41, 87, 2, 6, '#fff');
    box(28, 93, 22, 3, '#fff'); box(29, 96, 2, 7, '#fff'); box(47, 96, 2, 7, '#fff');
    box(82, 88, 14, 3, '#7a4a30'); box(84, 91, 2, 12, '#fff'); box(92, 91, 2, 12, '#fff'); box(84, 97, 10, 1, '#fff');
  })();

  // a tamarisk: whitewashed trunk and soft feathery needles
  function tamarisk(x, base, k) {
    for (let y = 0; y < 46 * k; y++) {
      const lean = Math.round(Math.sin(y / (17 * k)) * 4 * k);
      rect(x + lean, base - y, 6 * k, 1, y < 18 * k ? '#e9e6da' : '#6b533c');
    }
    [[-12, -52, 17], [10, -60, 19], [24, -46, 13], [0, -72, 15], [-22, -40, 11]].forEach(([dx, dy, r], n) => {
      for (let i = 0; i < 90; i++) {
        const a = i * 2.39996, d = Math.sqrt(i / 90) * r * k;
        rect(x + dx * k + Math.cos(a) * d, base + dy * k + Math.sin(a) * d * 0.7, 3 * k, 2 * k, ['#5f7f52', '#7b9a66', '#4c6b45'][(i + n) % 3]);
      }
    });
  }

  function beach(title = false) {
    const horizon = sky(), shore = horizon + Math.round(H * 0.09);
    [[40, horizon * 0.62, 26], [190, horizon * 0.78, 18]].forEach(([x, y, w]) => { rect(x, y, w, 3, '#fff'); rect(x + 6, y - 3, w - 8, 3, '#fff'); rect(x + 10, y + 3, w, 2, '#eef6fb'); });
    // the green headlands across the bay
    const hill = (from, to, peak, height, col, bush) => {
      for (let x = Math.round(from); x < to; x += 2) {
        const t = x < peak ? (x - from) / (peak - from) : (to - x) / (to - peak);
        const h = height * Math.pow(Math.max(0, t), 0.75) + Math.sin(x / 9) * 1.5;
        rect(x, horizon - h, 2, h, col);
        for (let i = 0; i < h / 7; i++) rect(x, horizon - noise(x * 31 + i, h), 2, 2, bush);
      }
    };
    hill(W * 0.08, W * 0.5, W * 0.33, 17, '#7f98a6', '#738c9b');
    hill(W * 0.46, W * 1.25, W * 0.86, 54, '#74856a', '#566b4c');
    for (let i = 0; i < 9; i++) {                      // white houses along the far shore
      const x = W * 0.6 + i * 10, h = 5 + (i * 5) % 7;
      rect(x, horizon - h, 7, h, '#f6efe0'); rect(x, horizon - h, 7, 2, '#c4694a'); rect(x + 2, horizon - h + 3, 2, 2, '#6b86a0');
    }
    // clear sea: deep blue turning turquoise, with rolling foam
    const deep = shore - horizon;
    [['#1f66a3', 0], ['#2384b4', 0.22], ['#33a9c2', 0.48], ['#72cbcc', 0.76]].forEach(([col, at]) => rect(0, horizon + deep * at, W, deep * (1 - at), col));
    for (let i = 0; i < W / 6; i++) rect((i * 53 + clock * 6) % W, horizon + 3 + noise(i, deep - 8), 5, 1, '#bfe6ee');
    for (let x = 0; x < W; x += 3) {
      const surge = Math.sin(clock * 1.3 + x / 40) * 2;
      rect(x, shore - 9 + Math.sin(x / 17 + clock) * 2, 3, 2, '#dff5f4');
      rect(x, shore - 2 + surge, 3, 3, '#ffffff'); rect(x, shore + 1 + surge, 3, 7, '#cfb98c');   // wet sand, deep enough to meet the dry sand
    }
    // pale, footprinted sand
    rect(0, shore + 4, W, H - shore, '#e6cf9f');
    for (let i = 0; i < W * H / 110; i++) {
      const x = ((i * 2654435761) >>> 7) % W, y = shore + 6 + (((i * 40503) >>> 3) % Math.max(1, H - shore - 6));
      rect(x, y, i % 3 ? 3 : 2, 1, i % 2 ? '#d2b57f' : '#f3e2b8');
    }
    if (!title) tamarisk(Math.max(10, W / 2 - courtW() * 0.47), shore + 40, 1);
    // the line in the sand, drawn with a heel or a stick
    const [x1, y] = P(-1, NET), [x2] = P(1, NET);
    for (let x = x1; x < x2 && !title; x += 3) {
      const wobble = Math.round(Math.sin(x / 13) * 1.5 + Math.sin(x / 5));
      rect(x, y + wobble, 4, 2, '#a98a58'); rect(x, y + wobble + 2, 4, 1, '#f6e8c2');
    }
  }

  // the opening view: Tolo seen from the shade of the trees by the beach bar
  function postcard() {
    beach(true);
    const shore = Math.round(H * 0.25) + Math.round(H * 0.09), span = courtW(), cx = W / 2;
    const oval = (x, y, rx, ry, col, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };

    // swimmers in the bay
    [[0.04, -16], [0.2, -26], [0.33, -12]].forEach(([u, dy], i) => {
      const x = cx + span * u, y = shore + dy + Math.sin(clock * 2 + i) * 1.5;
      rect(x, y, 3, 3, '#8a5a3c'); rect(x - 2, y + 3, 7, 1, '#e8fbfb');
    });
    // people sitting on their towels near the water
    [[0.02, 22, '#2f7fc4', '#c99068'], [0.13, 30, '#d2404c', '#a96c48'], [0.26, 20, '#3f9c7a', '#e3b184']].forEach(([u, dy, col, skin]) => {
      const x = Math.round(cx + span * u), y = shore + dy;
      rect(x - 6, y + 8, 22, 4, col); rect(x - 4, y + 9, 18, 1, '#fff');
      rect(x + 1, y - 4, 5, 5, '#2b1a14'); rect(x + 2, y - 2, 3, 4, skin); rect(x, y + 2, 7, 7, skin); rect(x, y + 5, 7, 3, col); rect(x + 6, y + 7, 7, 2, skin);
    });

    // the beach bar
    const barX = Math.round(cx - span * 0.5 + 2), barBase = Math.round(H * 0.6);
    oval(barX + 60, barBase - 1, 68, 6, 'rgba(90,60,30,.25)');
    g.drawImage(bar, barX, barBase - 102);
    // more trees along the back on wide screens
    for (let x = cx - span * 0.95; x > -20; x -= 110) tamarisk(x, shore + 62, 1.3);
    for (let x = cx + span * 0.95; x < W + 20; x += 110) tamarisk(x, shore + 62, 1.3);

    // the big tamarisk with its whitewashed trunk and the low white branch
    const tx = Math.round(cx + span * 0.34), base = Math.round(H * 0.7);
    oval(tx, base + 2, 48, 7, 'rgba(90,60,30,.28)');
    for (let i = 0; i < 40; i++) rect(tx + 4 + i, base - 22 - i * 0.45, 3, 7 - i / 12, i % 9 ? '#e9e6da' : '#c9c4b4');
    tamarisk(tx - 4, base, 2);

    // a blue table in the shade, with a bottle of water
    const bx = Math.round(cx - span * 0.5), by = Math.round(H * 0.69);
    rect(bx + 18, by, 6, 30, '#1b6f9e'); rect(bx + 70, by, 6, 30, '#1b6f9e');
    rect(bx - 40, by - 8, 138, 11, '#22a3dd'); rect(bx - 40, by + 3, 138, 3, '#1b7fb0');
    for (let i = 0; i < 16; i++) oval(bx + noise(i * 11 + 2, 90), by - 6 + noise(i, 8), 6, 2, 'rgba(10,60,110,.3)', 0.5);
    rect(bx + 34, by - 30, 11, 24, '#d8f1fa'); rect(bx + 36, by - 35, 7, 5, '#d8f1fa'); rect(bx + 37, by - 38, 5, 3, '#2456c8');
    rect(bx + 34, by - 20, 11, 7, '#2456c8'); rect(bx + 36, by - 17, 7, 1, '#fff'); rect(bx + 36, by - 29, 2, 7, '#fff');
    rect(bx + 54, by - 13, 16, 6, '#c3ccd2'); rect(bx + 56, by - 12, 12, 2, '#8d979e');

    // long leaves hanging all around, like looking out from the shade
    const sway = i => Math.sin(clock * 1.1 + i) * 0.8;
    const sprig = (x, y, i) => {
      g.strokeStyle = '#4a3a26'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + sway(i), y + 7); g.stroke();
      for (let k = 0; k < 4; k++) {
        const side = k % 2 ? 1 : -1;
        oval(x + side * 5 + sway(i), y - 6 + k * 4, 7, 2, ['#1c3a22', '#2c552d', '#477539', '#66904a'][(i + k) % 4], side * 0.75);
      }
    };
    for (let i = 0; i < W / 3; i++) sprig(noise(i * 7 + 1, W), noise(i * 5 + 3, H * 0.075) - 2, i);        // canopy
    for (let i = 0; i < 46; i++) {                                                                           // hanging sides
      const right = i % 3 !== 0, far = noise(i * 13 + 7, 100) / 100;
      const x = right ? W - far * far * span * 0.34 : far * far * span * 0.2;
      sprig(x, noise(i * 17 + 9, H * (right ? 0.3 : 0.17)), i);
    }
  }

  function shadow(x, y, rx) { g.fillStyle = 'rgba(70,40,20,.28)'; g.beginPath(); g.ellipse(x, y, rx, rx / 4, 0, 0, 7); g.fill(); }

  // a person with their paddle; the paddle turns around the hand when they swing
  function player(name, p, scale, stripe, handX, rest) {
    const [x, y] = P(p.u, p.v);
    const bob = p.moved > 0 ? Math.abs(Math.sin(clock * 16)) * 3 : 0;
    shadow(x, y, 17 * scale);
    const left = x - 32 * scale, top = y - 94 * scale - bob;
    g.drawImage(Cast.canvas(name, true), Math.round(left), Math.round(top), 64 * scale, 96 * scale);
    const t = p.swing > 0 ? 1 - p.swing / 0.25 : null;
    const angle = t === null ? rest : rest * (1 - Math.sin(t * Math.PI) * 4);
    g.save();
    g.translate(Math.round(left + handX * scale), Math.round(top + 66 * scale));
    g.rotate(angle);
    g.drawImage(Cast.racket(stripe), -32 * scale, -66 * scale, 64 * scale, 96 * scale);
    g.restore();
  }

  function drawBall() {
    if (!ball || ball.waiting) return;
    const [x, y] = P(clamp(ball.u, -1.5, 1.5), ball.v);
    const s = 5 + Math.round(ball.v * 3);
    shadow(x, y, s);
    if (ball.fast && !ball.dead) for (let i = 1; i <= 3; i++) {
      const u = ball.u - (ball.to.u - ball.from.u) * i * 0.035, v = ball.v - (ball.to.v - ball.from.v) * i * 0.035;
      const [tx, ty] = P(u, v);
      rect(tx - 2, ty - ball.z - s + 2, s - i, s - i, 'rgba(255,240,150,.6)');
    }
    rect(x - s / 2 - 1, y - ball.z - s - 1, s + 2, s + 2, '#3b2a10');
    rect(x - s / 2, y - ball.z - s, s, s, '#e8ff3a');
    rect(x - s / 2 + 1, y - ball.z - s + 1, 2, 2, '#fff');
  }

  function ring() {                                    // shows when to tap
    const [x, y] = P(him.u, him.v);
    const coming = ball && !ball.waiting && !ball.dead && ball.by === 1 && !ball.fault && ball.v > NET && ball.z < REACH_HEIGHT;
    const d = coming ? groundDist(ball, him) : 999;
    g.lineWidth = d < REACH ? 3 : 1;
    g.strokeStyle = d < PERFECT ? '#ffd21f' : d < REACH ? '#ffffff' : 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(x, y, REACH * 0.8, REACH * 0.3, 0, 0, 7); g.stroke();
  }

  function powerMeter() {
    let held = spaceAt === null ? 0 : clock - spaceAt;
    fingers.forEach(f => { if (!f.drag) held = Math.max(held, clock - f.t); });
    if (held < HOLD || state !== 'play') return;
    const p = clamp((held - HOLD) / FULL, 0, 1);
    const [x, y] = P(him.u, him.v);
    const cx = clamp(x + 40, 16, W - 16), cy = y - 70;
    g.lineWidth = 6; g.strokeStyle = 'rgba(40,20,60,.5)'; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.stroke();
    g.strokeStyle = p >= 1 ? '#ffd21f' : '#b06cf0';
    g.beginPath(); g.arc(cx, cy, 13, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke();
  }

  function words(text, x, y, size, col, edge) {
    g.font = `bold ${size}px monospace`; g.textAlign = 'center';
    g.lineWidth = 4; g.strokeStyle = edge; g.strokeText(text, x, y);
    g.fillStyle = col; g.fillText(text, x, y);
    g.textAlign = 'left';
  }

  function speech() {
    if (!bubble || state === 'reward') return;
    const [x, y] = P(foe.u, foe.v);
    g.font = 'bold 10px monospace';
    const lines = [''];
    bubble.text.split(' ').forEach(w => {
      const last = lines[lines.length - 1];
      if (last && g.measureText(last + ' ' + w).width > 120) lines.push(w);
      else lines[lines.length - 1] = last ? last + ' ' + w : w;
    });
    const w = Math.max(...lines.map(l => g.measureText(l).width)) + 12, h = lines.length * 12 + 8;
    const left = clamp(x - w / 2, 4, W - w - 4), top = y - 80 - h;
    rect(left - 2, top - 2, w + 4, h + 4, '#3b2463'); rect(left, top, w, h, '#fff'); rect(x - 2, top + h + 2, 5, 4, '#3b2463');
    g.fillStyle = '#2a1a3f';
    lines.forEach((l, i) => g.fillText(l, left + 6, top + 13 + i * 12));
  }

  function drawReward() {
    const t = stateTime;
    rect(0, 0, W, H, `rgba(25,10,45,${Math.min(0.72, t * 0.6)})`);
    const cx = W / 2, cy = H * 0.2 + Math.max(0, 1 - t / 1.6) * 160 + Math.sin(t * 2) * 4;
    const glow = g.createRadialGradient(cx, cy, 6, cx, cy, 110);
    glow.addColorStop(0, 'rgba(255,225,120,.95)'); glow.addColorStop(0.45, 'rgba(176,108,240,.55)'); glow.addColorStop(1, 'rgba(176,108,240,0)');
    g.fillStyle = glow; g.fillRect(cx - 110, cy - 110, 220, 220);
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 10; i++) {
      g.rotate(Math.PI / 5);
      g.save(); g.rotate(t * 0.4); g.fillStyle = 'rgba(255,235,160,.22)';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(130, -9); g.lineTo(130, 9); g.fill(); g.restore();
    }
    // the purple and gold racket
    const oval = (rx, ry, y, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(0, y, rx, ry, 0, 0, 7); g.fill(); };
    rect(-7, 20, 14, 46, '#2a1a3f'); rect(-5, 20, 10, 44, '#e0b64a');
    for (let y = 30; y < 62; y += 8) rect(-5, y, 10, 4, '#6b3aa6');
    oval(35, 41, -12, '#2a1a3f'); oval(33, 39, -12, '#f4d24a'); oval(27, 33, -12, '#8a3fd0');
    g.save(); g.beginPath(); g.ellipse(0, -12, 27, 33, 0, 0, 7); g.clip();
    g.rotate(0.7); for (let x = -60; x < 60; x += 16) rect(x, -70, 5, 130, '#f4d24a');
    g.restore();
    oval(10, 10, -12, '#f4d24a'); oval(6, 6, -12, '#6b3aa6');
    g.restore();
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4 + t * 0.8, r = 50 + (i * 13) % 60, s = (Math.sin(t * 5 + i) + 1) * 1.6;
      rect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, s, s, i % 2 ? '#fff6c2' : '#d9b3ff');
    }
  }

  function draw() {
    if (state === 'title') { postcard(); return; }
    if (state === 'pan') {                             // the camera glides along the beach to the court
      const p = clamp((stateTime - 0.5) / 2.6, 0, 1), e = p * p * (3 - 2 * p);
      g.save(); g.translate(-Math.round(e * W), 0); postcard(); g.restore();
      g.save(); g.translate(Math.round((1 - e) * W), 0); g.beginPath(); g.rect(0, 0, W, H); g.clip(); beach(); g.restore();
      return;
    }
    beach();
    if (state === 'nike') {
      const [ix, iy] = P(0, 0.75), [nx, ny] = P(0, 0.2);
      const drop = Math.max(0, 1 - stateTime / 0.8) * 200;
      shadow(nx, ny, 16); shadow(ix, iy, 17);
      g.drawImage(Cast.canvas('nike'), Math.round(nx - 32), Math.round(ny - 94 - drop + Math.sin(clock * 2) * 3));
      g.drawImage(Cast.canvas('ioannisBack'), Math.round(ix - 32), Math.round(iy - 94));
      return;
    }
    const o = OPPONENTS[who];
    if (state !== 'reward') ring();
    player(o.id, foe, 0.75, o.stripe, 16, -0.4);
    if (ball && !ball.waiting && ball.v < NET) drawBall();
    player('ioannisBack', him, 1, '#8a55c2', 48, 0.4);
    if (ball && !ball.waiting && ball.v >= NET) drawBall();
    sparks.forEach(s => rect(s.x, s.y, 3, 3, s.col));
    speech(); powerMeter();
    if (state === 'play' && ball && ball.waiting) words('Tap to serve', W / 2, P(0, NET)[1] + 24, 15, '#fff', '#3b2463');
    if (banner) words(banner.text, W / 2, P(0, NET)[1] - 8, 17, '#ffe14d', '#3b2463');
    if (state === 'reward') drawReward();
  }

  function update(dt) {
    stateTime += dt;
    sparks.forEach(s => { s.x += s.dx * dt; s.y += s.dy * dt; s.dy += 160 * dt; s.t -= dt; });
    sparks = sparks.filter(s => s.t > 0);
    if (banner && (banner.time -= dt) <= 0) banner = null;
    if (bubble && (bubble.time -= dt) <= 0) bubble = null;
    if (state === 'pan' && stateTime > 3.6) meetNike();
    if (state === 'play') { keyMove(dt); updatePlay(dt); }
    if (state === 'matchEnd' && stateTime > 1.4) {
      const won = score[0] > score[1];
      setState('result');
      if (!won) show({ speaker: OPPONENTS[who].name, portrait: faceOf(OPPONENTS[who].id), text: `<h2>${LOSE_MESSAGE}</h2>`, button: 'Try again', onNext: startMatch });
      else if (who < 2) show({ text: `<h2>Match won!</h2>You beat ${OPPONENTS[who].name} ${score[0]} : ${score[1]}.`, button: 'Next match', onNext: () => matchIntro(who + 1) });
      else reward();
    }
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(cv.clientWidth * dpr), ph = Math.round(cv.clientHeight * dpr);
    const k = Math.max(1, Math.min(Math.floor(pw / 260), Math.floor(ph / 470)));
    W = Math.ceil(pw / k); H = Math.ceil(ph / k);
    cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  let last = null;
  function loop(now) {
    const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now; clock += dt;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  window.Level2 = { get info() { return { state, who, score, ball, him, foe, P, W, H }; } };   // for testing
  resize();
  $('hud').hidden = false; place('📍 Tolo Beach'); $('counter').hidden = true;
  const jump = Number(new URLSearchParams(location.search).get('match'));
  if (jump >= 1 && jump <= 3) { unlockAudio(); startMusic(); matchIntro(jump - 1); }
  else if (jump === 4) { who = 2; reward(); }
  else start();
  requestAnimationFrame(loop);
})();
