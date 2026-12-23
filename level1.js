// Ioannis's Adventure - Level 1: Drepano Mandarin Field
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('game'), g = cv.getContext('2d');

  // ---------- level layout (easy to edit) ----------
  // x = distance along the field, h = height above the ground, both in game pixels
  const WORLD = 1800;
  const TREES = [190, 420, 650, 900, 1150, 1400, 1630];
  // harm: true costs a heart. Sandy and Gio Kay are harmless, but still need jumping over.
  const OBSTACLES = [
    { x: 305, w: 18, h: 13, type: 'rock', harm: true },
    { x: 535, w: 18, h: 22, type: 'barrel', harm: true },
    { x: 785, w: 28, h: 22, type: 'dog', line: 'Sandy the dog! I missed you' },
    { x: 910, w: 18, h: 22, type: 'barrel', harm: true },
    { x: 1150, w: 28, h: 28, type: 'gio', line: 'Ti are you doing in Drepano..' },
    { x: 1275, w: 18, h: 13, type: 'rock', harm: true },
    { x: 1520, w: 18, h: 22, type: 'barrel', harm: true },
    { x: 1655, w: 18, h: 22, type: 'barrel', harm: true },
  ];
  // where each rat waits before it starts running at him
  const RAT_STARTS = [245, 475, 705, 1075, 1097, 1445, 1800];
  const RAT_SPEED = 45;
  const WALK_SPEED = 118;                      // how fast Ioannis walks and leaps
  const GROUND = [110, 140, 250, 360, 480, 590, 720, 850, 970, 1090, 1210, 1340, 1460, 1580, 1720];
  const TREE_FRUIT = [[175,104],[215,116],[405,112],[440,102],[660,118],[885,106],[920,118],[1105,112],[1385,118],[1420,104],[1630,114]];
  const HIGH = [[190,138],[650,142],[870,136],[1400,142],[1760,136]];

  // ---------- state ----------
  let fruit, hero, camera, particles, state = 'intro', clock = 0, winTime = 0, oofUntil = 0;
  let hearts = 3, rats = [], safeUntil = 0, W = 195, H = 422, groundY = 330, speech = null, quiet = false;

  function reset() {
    fruit = [
      ...GROUND.map(x => ({ x, h: 7, type: 'ground' })),
      ...TREE_FRUIT.map(([x, h]) => ({ x, h, type: 'tree' })),
      ...HIGH.map(([x, h]) => ({ x, h, type: 'high' })),
    ];
    restartTrack();
  }
  // back to the start with full hearts; collected mandarins stay collected
  function restartTrack() {
    hero = { x: 50, h: 0, vx: 0, vh: 0, left: false, grounded: true, cooldown: 0 };
    rats = RAT_STARTS.map(x => ({ x, dir: 0 }));
    hearts = 3; camera = 0; particles = []; speech = null; safeUntil = 0; oofUntil = 0;
    OBSTACLES.forEach(o => (o.said = false));
    updateCounter();
  }
  const got = () => fruit.filter(f => f.got).length;
  function updateCounter() { $('count').textContent = `${got()} / ${fruit.length}   ${'❤️'.repeat(hearts)}${'🖤'.repeat(3 - hearts)}`; }

  // ---------- sound (made in code, no files) ----------
  let audio;
  function unlockAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audio && AC) audio = new AC();
    if (audio && audio.state !== 'running') audio.resume();
  }
  function beep(freqs, len = 0.09, type = 'square', vol = 0.2) {
    if (!audio) return;
    freqs.forEach((f, i) => {
      const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * len * 0.8;
      o.type = type; o.frequency.value = f;
      v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(v).connect(audio.destination); o.start(t); o.stop(t + len);
    });
  }

  // ---------- level 1 music: an original 8-bit loop, made in code ----------
  const STEP = 60 / 76 / 4;                        // one sixteenth note at 76 bpm
  const note = n => 440 * Math.pow(2, (n - 69) / 12);
  const BASS = [45, 41, 48, 43];                   // one low note per bar
  const LEAD = [                                   // 16 steps per bar, 0 = rest
    [76,0,0,81, 0,0,79,0, 76,0,0,0, 72,0,74,0],
    [77,0,0,76, 0,0,72,0, 69,0,0,0, 0,0,72,74],
    [79,0,0,84, 0,0,83,0, 79,0,76,0, 0,0,0,0],
    [74,0,0,79, 0,0,76,0, 74,0,0,72, 0,0,71,0],
  ];
  let music = null;

  function tone(out, t, freq, len, type, vol, endFreq) {
    const o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(v).connect(out); o.start(t); o.stop(t + len);
  }
  function noise(out, buffer, t, len, vol, cut) {
    const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), v = audio.createGain();
    src.buffer = buffer; filter.type = 'highpass'; filter.frequency.value = cut;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(filter).connect(v).connect(out); src.start(t); src.stop(t + len);
  }
  // your own song file, placed next to index.html. The loop below is the backup if it cannot play.
  const SONG_FILE = 'pick_up_the_phone_128k.mp3';
  const SONG_START = 5;                        // seconds into the song
  const MUSIC_VOLUME = 0.25;                   // 0 = silent, 1 = the file's full volume
  let wantMusic = false, playing = null, decoded = null;
  // load it early. This fails if index.html is opened directly as a file, which is fine (see below)
  const songData = fetch(SONG_FILE).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);

  async function startMusic() {
    stopMusic(); wantMusic = true;
    const mine = playing = {};                 // ignore this attempt if the music is stopped meanwhile
    const data = await songData;
    if (data && audio && !decoded)
      decoded = await new Promise(done => audio.decodeAudioData(data.slice(0), done, () => done(null)));
    if (playing !== mine) return;
    if (decoded) {                             // normal case: served from localhost or GitHub Pages
      const src = audio.createBufferSource(), v = audio.createGain(), t = audio.currentTime;
      src.buffer = decoded; src.loop = true; v.gain.value = MUSIC_VOLUME;
      src.loopStart = SONG_START; src.loopEnd = decoded.duration;
      src.connect(v).connect(audio.destination); src.start(0, SONG_START);
      mine.stop = () => src.stop();
      mine.gain = v.gain;
    } else {                                   // opened as a plain file
      const song = new Audio(`${SONG_FILE}#t=${SONG_START}`);
      song.loop = true; song.volume = MUSIC_VOLUME;
      mine.stop = () => song.pause();
      const tryPlay = () => song.play().catch(e => {
        if (playing !== mine) return;
        if (e.name === 'NotAllowedError') addEventListener('click', () => { if (playing === mine) tryPlay(); }, { once: true });
        else startLoop();                                   // no usable file: play the built-in loop
      });
      tryPlay();
    }
  }
  // slide the volume smoothly instead of cutting the song off
  function fadeMusic(to, secs) {
    const gain = music ? music.out.gain : playing && playing.gain;
    if (!gain || !audio) return;
    const t = audio.currentTime;
    gain.cancelScheduledValues(t); gain.setValueAtTime(gain.value, t); gain.linearRampToValueAtTime(to, t + secs);
  }
  function stopMusic() {
    wantMusic = false;
    if (playing && playing.stop) playing.stop();
    playing = null; stopLoop();
  }
  document.addEventListener('visibilitychange', () => {     // hush when he leaves the game
    if (!audio) return;
    if (document.hidden) audio.suspend();
    else audio.resume();
  });
  function startLoop() {
    if (!audio || music) return;
    const out = audio.createGain(); out.gain.value = 0.4; out.connect(audio.destination);
    const buffer = audio.createBuffer(1, audio.sampleRate / 4, audio.sampleRate);
    buffer.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
    let step = 0, next = audio.currentTime + 0.1;
    const timer = setInterval(() => {
      if (next < audio.currentTime) next = audio.currentTime + 0.05;     // after the tab was asleep
      while (next < audio.currentTime + 0.3) {
        const bar = Math.floor(step / 16) % 4, i = step % 16, n = LEAD[bar][i];
        if (n) {                                                         // pluck plus a soft echo
          tone(out, next, note(n), 0.22, 'square', 0.035);
          tone(out, next + STEP * 3, note(n), 0.18, 'square', 0.012);
        }
        if (i === 0 || i === 10) tone(out, next, note(BASS[bar]), STEP * 6, 'triangle', 0.2);
        if (i === 0 || i === 7 || i === 10) tone(out, next, 140, 0.14, 'sine', 0.22, 45);   // kick
        if (i === 8) noise(out, buffer, next, 0.14, 0.09, 1500);                           // snare
        if (i % 2 === 0) noise(out, buffer, next, 0.03, 0.035, 7000);                      // hi-hat
        if (bar % 2 && i > 12) noise(out, buffer, next + STEP / 2, 0.03, 0.025, 7000);     // hi-hat roll
        step++; next += STEP;
      }
    }, 50);
    music = { out, timer };
  }
  function stopLoop() {
    if (!music) return;
    clearInterval(music.timer); music.out.disconnect(); music = null;
  }

  // ---------- screens and story ----------
  function show({ text, button, cls = 'dim', speaker, onNext }) {
    pointer = null;
    $('screen').hidden = false; $('screen').className = cls;
    $('text').innerHTML = text;
    $('speaker').hidden = !speaker; $('speaker').textContent = speaker || '';
    $('hermes').hidden = speaker !== 'Hermes';
    $('next').textContent = button;
    $('next').onclick = () => { unlockAudio(); beep([520, 780]); onNext(); };
  }
  const hide = () => { $('screen').hidden = true; };

  function title() {
    state = 'intro'; $('hud').hidden = true;
    show({ cls: 'black', button: 'Start', text: '<h2>IOANNIS’S ADVENTURE</h2>',
      onNext: () => { if (!wantMusic) startMusic(); intro(); } });
  }
  function intro() {
    state = 'intro'; $('hud').hidden = true;
    show({ cls: 'black', button: 'Wake up',
      text: 'Ioannis, wake up. You need to retrieve something very important from Mount Olympus. But you need four items to unlock the gates. Please find them quickly!',
      onNext: hermesHello });
  }
  function hermesHello() {
    state = 'talk'; $('hud').hidden = false;
    show({ speaker: 'Hermes', button: 'Next',
      text: '“Greetings young traveller, welcome to Drepano! I hear you grew up among these trees. Help your father and collect all the mandarins you can find and discover the reward waiting for you.”',
      onNext: howTo });
  }
  function howTo() {
    show({ button: 'PAME!', text: `<h2>How to play</h2><ul>
      <li><b>Jump:</b> tap the JUMP button.</li>
      <li><b>Watch out for rats</b></li>
      <li><b>Your mission:</b> collect ALL the mandarins in the field to unlock your first reward!</li></ul>`,
      onNext: () => { hide(); state = 'play'; } });
  }
  function reward() {
    state = 'talk';
    show({ speaker: 'Hermes', button: 'Pame to level 2',
      text: '“BRAVO!! Your reward is a <b>DRAGONFRUIT</b>.”',
      onNext: () => { $('next').onclick = null; fadeMusic(0, 1.2); setTimeout(() => { location.href = 'level2.html'; }, 1250); } });   // next level lives in its own page
  }

  // ---------- losing hearts ----------
  function hurt(sayPooh) {
    if (clock < safeUntil) return;                 // short protection after a hit
    hearts--; safeUntil = clock + 1.5; oofUntil = clock + 0.15; quiet = !sayPooh; speech = null;
    updateCounter(); beep([200, 130, 90], 0.12, 'sawtooth');
    if (hearts > 0) return;
    state = 'talk'; fingers.clear();
    show({ button: 'PAME!', text: `<h2>yati you losing for?</h2>try again..`,
      onNext: () => { hide(); restartTrack(); state = 'play'; } });
  }

  // ---------- touch controls ----------
  const fingers = new Map();            // arrow keys held down: -1 left, 1 right
  let lastTap = { time: -1e9, side: 0 };

  function jump(side) {
    if (!hero.grounded || clock < hero.cooldown) return;
    hero.vh = 250; hero.vx = side * WALK_SPEED; hero.grounded = false; hero.cooldown = clock + 0.25;
    if (side) hero.left = side < 0;
    beep([300, 450], 0.07);
  }
  function collect(f) {
    f.got = true; updateCounter(); beep([880, 1320]);
    for (let i = 0; i < 10; i++)
      particles.push({ x: f.x, h: f.h, vx: Math.cos(i * 0.63) * 45, vh: Math.sin(i * 0.63) * 45, life: 0.5,
                       col: i % 2 ? '#ffd23f' : '#fff6c2' });
    $('counter').classList.remove('pop'); void $('counter').offsetWidth; $('counter').classList.add('pop');
  }

  // Press and hold to the right or left of him to walk that way, on a phone or with the mouse/trackpad.
  let pointer = null;                    // the press being held: { id, side }
  function towards(clientX) {            // -1 left of him, 1 right of him, 0 on him
    const gap = clientX * (W / cv.clientWidth) - (hero.x - camera);
    return Math.abs(gap) < 14 ? 0 : Math.sign(gap);
  }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); unlockAudio();
    if (state !== 'play') return;
    const side = towards(e.clientX);
    pointer = { id: e.pointerId, side };
    if (clock - lastTap.time < 0.32 && lastTap.side === side) { jump(side); lastTap.time = -1e9; }
    else lastTap = { time: clock, side };                                // double-tap or double-click jumps
  });
  ['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, e => {
    if (pointer && pointer.id === e.pointerId) pointer = null;
  }));
  window.addEventListener('blur', () => { pointer = null; fingers.clear(); });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  // Jump button. It takes its own finger, so he can walk with one thumb and jump with the other.
  const jumpBtn = document.createElement('div');
  jumpBtn.id = 'jumpBtn'; jumpBtn.textContent = 'JUMP'; jumpBtn.setAttribute('role', 'button');
  jumpBtn.style.cssText = 'position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(24px + env(safe-area-inset-bottom,0px));' +
    'width:84px;height:84px;border-radius:50%;box-sizing:border-box;display:none;align-items:center;justify-content:center;' +
    'background:rgba(110,60,180,.85);border:4px solid #8fe0a0;color:#fff;font:bold 18px monospace;z-index:1;' +
    'touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;';
  document.body.appendChild(jumpBtn);
  let jumpAsked = -1e9;                  // remembers a press made just before he lands
  const heldSide = () => [...fingers.values()].pop() || (pointer ? pointer.side : 0);
  jumpBtn.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); unlockAudio();
    jumpBtn.style.transform = 'scale(.9)'; jumpAsked = clock;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => jumpBtn.addEventListener(n, () => { jumpBtn.style.transform = ''; }));
  jumpBtn.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // no iPhone bubble or zoom

  // keyboard, for testing on your computer
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') fingers.set('kl', -1);
    if (e.key === 'ArrowRight') fingers.set('kr', 1);
    if (state === 'play' && (e.key === ' ' || e.key === 'ArrowUp')) jump([...fingers.values()].pop() || 0);
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft') fingers.delete('kl');
    if (e.key === 'ArrowRight') fingers.delete('kr');
  });

  // ---------- game logic ----------
  function update(dt) {
    clock += dt;
    particles = particles.filter(p => (p.life -= dt) > 0);
    particles.forEach(p => { p.x += p.vx * dt; p.h += p.vh * dt; });
    if (state === 'win') { winTime += dt; if (winTime > 4) reward(); return; }
    if (state !== 'play') return;

    const held = heldSide();
    if (held) hero.left = held < 0;
    if (clock - jumpAsked < 0.15 && hero.grounded && clock >= hero.cooldown) { jump(held); jumpAsked = -1e9; }
    if (clock < oofUntil) hero.vx = hero.left ? 40 : -40;
    else if (hero.grounded) hero.vx = held * WALK_SPEED;
    else if (held) hero.vx = held * WALK_SPEED;

    // obstacles block him unless he is above them
    let nx = Math.max(16, Math.min(WORLD - 16, hero.x + hero.vx * dt));
    for (const o of OBSTACLES) {
      if (Math.abs(nx - o.x) < o.w / 2 + 7 && hero.h < o.h) {
        nx = o.x + (hero.x < o.x ? -1 : 1) * (o.w / 2 + 7);
        if (o.harm) hurt(true);
      }
    }
    hero.x = nx;

    if (!hero.grounded) {
      hero.vh -= 520 * dt; hero.h += hero.vh * dt;
      // landing on top of an obstacle: slide him off the nearer side
      for (const o of OBSTACLES)
        if (Math.abs(hero.x - o.x) < o.w / 2 + 7 && hero.h < o.h && hero.vh < 0) {
          if (o.harm) hurt(true);
          hero.h = o.h; hero.vh = 0; hero.x += (hero.x < o.x ? -1 : 1) * 90 * dt;
        }
      if (hero.h <= 0) { hero.h = 0; hero.vh = 0; hero.grounded = true; }
    }

    for (const f of fruit) {                       // ground: walk past. Trees: jump to them.
      if (f.got) continue;
      const reach = f.type === 'ground' ? hero.h < 12 : !hero.grounded && f.h > hero.h + 40 && f.h < hero.h + 92;
      if (reach && Math.abs(f.x - hero.x) < 14) collect(f);
    }

    for (const r of rats) {                        // rats wake up just off screen and run at him
      if (!r.dir && Math.abs(r.x - hero.x) < W / 2 + 20) r.dir = r.x > hero.x ? -1 : 1;
      r.x += r.dir * RAT_SPEED * dt;
      if (!r.gone && Math.abs(r.x - hero.x) < 15 && hero.h < 10 && clock >= safeUntil) { r.gone = true; hurt(false); }
    }
    if (state !== 'play') return;

    // Ioannis says something when he comes across a friend
    for (const o of OBSTACLES) {
      const d = Math.abs(hero.x - o.x);
      if (o.line && d < 60 && !o.said) { o.said = true; speech = { text: o.line, x: o.x, until: clock + 3 }; }
      else if (d > 130) o.said = false;
    }
    if (speech && Math.abs(hero.x - speech.x) > 90) speech = null;

    camera = Math.max(0, Math.min(WORLD - W, hero.x - W / 2));
    if (got() === fruit.length && hero.grounded) {
      state = 'win'; winTime = 0; fingers.clear(); pointer = null; fadeMusic(0.1, 0.8); beep([523, 659, 784, 1047, 1319], 0.18, 'triangle', 0.3);
    }
  }

  // ---------- drawing ----------
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function blob(x, y, r, c) {          // blocky circle
    for (let dy = -r; dy < r; dy += 2) {
      const half = Math.round(Math.sqrt(r * r - (dy + 1) * (dy + 1)) / 2) * 2;
      rect(x - half, y + dy, half * 2, 2, c);
    }
  }
  function mandarin(x, y, r = 5) {
    blob(x, y, r + 1, '#8f4310'); blob(x, y, r, '#f7941d');
    rect(x - 3, y - 3, 2, 2, '#ffd23f'); rect(x, y - r - 3, 2, 3, '#5a3a1e'); rect(x + 2, y - r - 3, 4, 2, '#3fae83');
  }
  // repeatable "random" numbers, so the scenery looks the same every time
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function layer(w, h, paint) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const k = c.getContext('2d');
    paint((x, y, rw, rh, col) => { k.fillStyle = col; k.fillRect(Math.round(x), Math.round(y), rw, rh); });
    return c;
  }
  // a low, round mandarin tree made of hundreds of small leaves and fruit
  function bush(r, cx, base, rx, ry, random, fruitCount) {
    r(cx - 4, base - 22, 8, 22, '#5d3f28'); r(cx - 1, base - 22, 2, 22, '#7d5836');
    r(cx - 10, base - 26, 4, 14, '#5d3f28'); r(cx + 7, base - 28, 4, 14, '#5d3f28');
    const cy = base - ry - 12;
    const spot = () => { const a = random() * Math.PI * 2, d = Math.sqrt(random());
      return [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry]; };
    for (let y = -ry; y < ry; y += 3) {
      const half = rx * 0.9 * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2));
      r(cx - half, cy + y, Math.round(half * 2), 3, y < 0 ? '#3c6a2c' : '#2c5024');
    }
    for (let i = 0; i < rx * ry / 7; i++) {
      const [x, y] = spot(), light = (cy - y) / ry + random() - 0.5;
      const col = light > 0.5 ? '#8aab3f' : light > 0 ? '#5d8a34' : light > -0.5 ? '#3f7030' : '#274a22';
      r(x - 3, y - 1, 5, 3, col); r(x - 1, y - 2, 3, 2, col);
    }
    for (let i = 0; i < fruitCount; i++) {                        // background fruit: small and soft
      const [x, y] = spot();
      r(x, y, 3, 3, random() > 0.5 ? '#d98a2b' : '#c4701f'); r(x, y, 1, 1, '#f0b455');
    }
  }
  const TREE_ART = TREES.map((_, i) => layer(130, 140, r => bush(r, 65, 140, 52, 52, rnd(11 + i * 97), 38)));
  const BACK_ROW = layer(480, 80, r => {                          // the next row of trees
    const random = rnd(5);
    for (let x = 40; x < 480; x += 80) bush(r, x, 80, 38, 30, random, 16);
    r(0, 0, 480, 80, 'rgba(225,232,215,0)');
  });
  const HORIZON = layer(520, 40, r => {                           // far trees, cypresses and a farmhouse
    const random = rnd(31);
    for (let x = 0; x < 520; x += 5) { const h = 4 + Math.round(random() * 7); r(x, 40 - h, 6, h, '#6f8664'); r(x + 1, 38 - h, 3, 2, '#6f8664'); }
    [150, 157, 165, 402].forEach((x, i) => { const h = 22 + (i % 2) * 7; r(x, 40 - h, 5, h, '#47644c'); r(x + 1, 36 - h, 3, 4, '#47644c'); });
    r(300, 25, 28, 15, '#efe3cc'); r(297, 20, 34, 5, '#b9603f'); r(302, 17, 24, 3, '#b9603f');
    r(306, 30, 5, 10, '#7d5836'); r(318, 29, 5, 5, '#6b86a0');
  });
  const tree = (i, x) => g.drawImage(TREE_ART[i], Math.round(x - 65), groundY - 140);

  function obstacle(o, x) {
    const gy = groundY;
    // p(): paint a block, measured from the middle of the obstacle and up from the ground
    const p = (dx, up, w, h, c) => rect(x + dx, gy - up, w, h, c);
    if (o.type === 'rock') {
      p(-6, 13, 12, 2, '#4b4757'); p(-9, 11, 18, 11, '#4b4757'); p(-7, 11, 14, 10, '#9a96a8'); p(-5, 10, 6, 3, '#c4c1d0');
    } else if (o.type === 'barrel') {
      p(-9, 24, 18, 24, '#4a2c18'); p(-11, 19, 22, 14, '#4a2c18'); p(-8, 23, 16, 22, '#a8703c'); p(-10, 18, 20, 12, '#a8703c');
      p(-4, 23, 2, 22, '#7d5030'); p(3, 23, 2, 22, '#7d5030'); p(-10, 19, 20, 3, '#55505c'); p(-10, 8, 20, 3, '#55505c');
    } else if (o.type === 'gio') {                                 // Gio Kay, arms crossed, not impressed
      g.drawImage(GIO, Math.round(x - 28), gy - 57);
      g.font = 'bold 7px monospace'; g.textAlign = 'center';
      rect(x - 17, gy - 67, 34, 9, '#3b2463'); g.fillStyle = '#fff'; g.fillText('Gio Kay', x, gy - 60); g.textAlign = 'left';
    } else if (o.type === 'dog') {                                 // Sandy, cream golden retriever
      const wag = Math.floor(clock * 8) % 2 * 2, edge = '#8d7a62';
      const fur = '#fbf6ea', shade = '#e8dcc4', ear = '#ead9b5';
      const ball = (dx, up, r, c) => blob(Math.round(x + dx), Math.round(gy - up), r, c);
      p(12, 10 + wag, 12, 8, edge); p(13, 9 + wag, 10, 6, fur);                        // wagging tail
      ball(0, 15, 16, edge); ball(0, 15, 15, fur);                                    // fluffy body
      [-11, 3].forEach(dx => { p(dx - 1, 17, 10, 17, edge); p(dx, 16, 8, 15, fur); p(dx + 3, 4, 1, 3, shade); p(dx + 5, 4, 1, 3, shade); });
      p(-3, 20, 6, 18, shade);
      ball(0, 37, 15, edge); ball(0, 37, 14, fur);                                    // head
      [-17, 9].forEach(dx => { p(dx, 45, 8, 18, edge); p(dx + 1, 44, 6, 16, ear); });   // floppy ears
      p(-8, 42, 4, 4, '#2a1a1f'); p(4, 42, 4, 4, '#2a1a1f'); p(-7, 42, 1, 1, '#fff'); p(5, 42, 1, 1, '#fff');
      p(-7, 37, 14, 8, shade); p(-4, 38, 8, 5, '#2a1a1f'); p(-2, 37, 2, 1, '#8b8692'); // muzzle and nose
      p(-7, 32, 2, 2, '#2a1a1f'); p(5, 32, 2, 2, '#2a1a1f');                          // open smile
      p(-5, 31, 10, 6, '#2a1a1f'); p(-3, 28, 6, 5, '#f08597'); p(0, 28, 1, 4, '#c9586e');
    }
  }
  function rat(x, dir) {                                           // drawn facing left, mirrored if running right
    const step = Math.floor(clock * 10) % 2;
    const p = (dx, up, w, h, c) => rect(dir > 0 ? x - dx - w : x + dx, groundY - up, w, h, c);
    p(9, 5, 8, 2, '#e79aa0'); p(16, 8, 6, 2, '#e79aa0'); p(20, 13, 2, 6, '#e79aa0');
    p(-7, 15, 15, 3, '#57525e'); p(-10, 12, 22, 9, '#57525e'); p(-6, 13, 12, 3, '#7a7482');
    p(-17, 10 + step, 9, 7, '#7a7482'); p(-20, 7 + step, 4, 3, '#e79aa0');
    p(-11, 17, 6, 6, '#57525e'); p(-10, 16, 4, 4, '#e79aa0'); p(-15, 9 + step, 2, 2, '#e02020');
    p(-8 + step * 2, 3, 4, 3, '#e79aa0'); p(6 - step * 2, 3, 4, 3, '#e79aa0');
  }

  // Gio Kay is painted once, in shaded and outlined pieces like Ioannis
  const GIO = (() => {
    const out = document.createElement('canvas'); out.width = 56; out.height = 58;
    const o = out.getContext('2d');
    function piece(paint) {
      const c = document.createElement('canvas'); c.width = 56; c.height = 58;
      const k = c.getContext('2d');
      const r = (x, y, w, h, col) => { k.fillStyle = col; k.fillRect(x, y, w, h); };
      paint(r);
      const edge = document.createElement('canvas'); edge.width = 56; edge.height = 58;
      const e = edge.getContext('2d');
      e.drawImage(c, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#17101a'; e.fillRect(0, 0, 56, 58);
      [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dx, dy]) => o.drawImage(edge, dx, dy));
      o.drawImage(c, 0, 0);
    }
    const skin = '#d8a27c', hi = '#e9b993', sh = '#b07b58', hair = '#1d1519', tee = '#242128', fold = '#3b3742';
    piece(r => {                                                   // crossed legs, dark jeans and trainers
      r(8,47,40,8,'#34466b'); r(6,50,44,5,'#34466b'); r(12,48,14,1,'#4d648f'); r(31,48,14,1,'#4d648f'); r(22,51,12,1,'#222f4a');
    });
    piece(r => { r(5,53,11,4,'#eeeae2'); r(40,53,11,4,'#eeeae2'); r(5,56,11,1,'#a9a49c'); r(40,56,11,1,'#a9a49c'); });
    piece(r => {                                                   // broad black t-shirt
      r(16,25,24,4,tee); r(13,27,30,9,tee); r(16,36,24,12,tee); r(15,28,5,1,fold); r(36,28,5,1,fold); r(22,44,12,1,fold);
    });
    piece(r => { r(24,21,8,6,skin); r(24,25,8,2,sh); });            // neck
    piece(r => {                                                   // head with ears
      r(21,7,14,13,skin); r(22,20,12,3,skin); r(19,12,2,5,skin); r(35,12,2,5,skin);
      r(23,9,10,1,hi); r(33,11,2,8,sh); r(19,16,1,2,'#d9dde2'); r(36,16,1,2,'#d9dde2');
    });
    piece(r => {                                                   // short hair, faded sides
      r(22,3,13,2,hair); r(20,5,16,4,hair); r(20,9,2,3,'#4a3a3c'); r(34,9,2,3,'#4a3a3c'); r(25,4,7,1,'#4a3438');
    });
    piece(r => {                                                   // full black beard
      r(21,16,2,5,hair); r(33,16,2,5,hair); r(22,19,12,5,hair); r(24,24,8,2,hair); r(25,18,6,1,hair); r(26,23,3,1,'#4a3438');
    });
    const face = document.createElement('canvas').getContext('2d').canvas; face.width = 56; face.height = 58;
    const f = face.getContext('2d');
    const d = (x, y, w, h, col) => { f.fillStyle = col; f.fillRect(x, y, w, h); };
    // angry brows slanting down to the middle, narrowed eyes, frown
    d(22,10,3,1,hair); d(24,11,3,2,hair); d(31,10,3,1,hair); d(29,11,3,2,hair); d(27,11,2,1,sh);
    d(23,13,3,1,'#f4f1ea'); d(30,13,3,1,'#f4f1ea'); d(25,13,1,1,'#3a2418'); d(30,13,1,1,'#3a2418');
    d(28,13,1,4,sh); d(26,16,4,1,sh);
    d(26,20,4,1,'#8e4a42'); d(25,21,1,1,'#8e4a42'); d(30,21,1,1,'#8e4a42');
    o.drawImage(face, 0, 0);
    piece(r => {                                                   // silver chain and pendant
      [[22,27],[23,29],[24,30],[25,31],[33,27],[32,29],[31,30],[30,31]].forEach(([x, y]) => r(x, y, 1, 2, '#d9dde2'));
      r(25,33,6,3,'#c9cfd6'); r(26,34,4,1,'#7d848e');
    });
    piece(r => { r(10,28,7,9,tee); r(39,28,7,9,tee); });            // sleeves
    piece(r => {                                                   // big arms folded across his chest
      r(9,36,8,9,skin); r(39,36,8,9,skin); r(12,40,28,6,skin); r(17,38,27,4,skin);
      r(12,36,3,4,hi); r(41,36,3,4,hi); r(14,45,24,1,sh); r(18,41,24,1,sh); r(41,38,4,4,hi);
    });
    const t = (x, y) => { o.fillStyle = '#41434c'; o.fillRect(x, y, 2, 1); };
    [[19,39],[22,40],[24,39],[27,40],[30,39],[33,40],[36,39]].forEach(([x, y]) => t(x, y));     // forearm tattoo
    o.fillStyle = '#d9dde2'; o.fillRect(15, 39, 2, 5);                                              // watch
    return out;
  })();

  // small thought bubble above Ioannis, with little puffs leading down to his head
  function bubble(text, cx, bottom) {
    g.font = 'bold 7px monospace';
    const lines = [''];
    for (const word of text.split(' ')) {
      const last = lines[lines.length - 1], next = last ? last + ' ' + word : word;
      if (g.measureText(next).width > 90 && last) lines.push(word); else lines[lines.length - 1] = next;
    }
    const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + 8, h = lines.length * 8 + 5;
    const x = Math.round(Math.max(3, Math.min(W - w - 3, cx + 2 - w / 2))), y = Math.round(bottom - h - 6);
    const cloud = (bx, by, bw, bh, c) => { rect(bx + 2, by, bw - 4, bh, c); rect(bx, by + 2, bw, bh - 4, c); rect(bx + 1, by + 1, bw - 2, bh - 2, c); };
    cloud(x - 1, y - 1, w + 2, h + 2, '#3b2463'); cloud(x, y, w, h, '#fff');
    rect(cx + 5, y + h + 2, 4, 4, '#3b2463'); rect(cx + 6, y + h + 3, 2, 2, '#fff');
    rect(cx + 3, y + h + 7, 3, 3, '#3b2463');
    g.fillStyle = '#3b2463'; lines.forEach((l, i) => g.fillText(l, x + 4, y + 8 + i * 8));
  }
  function dragonfruit(x, y) {
    for (let i = 0; i < 16; i++) {                       // turning rays of light
      const a = clock * 0.8 + i * Math.PI / 8;
      for (let d = 24; d < (i % 2 ? 46 : 60); d += 5) rect(x + Math.cos(a) * d, y + Math.sin(a) * d, 3, 3, i % 2 ? '#d9b8ff' : '#fff1a8');
    }
    blob(x, y, 17, '#7a1450'); blob(x, y, 15, '#e8368f'); blob(x - 4, y - 4, 6, '#ff6fb5');
    [[-15,-7],[13,-9],[-13,8],[14,7],[-4,-19],[5,-18],[1,3]].forEach(([dx, dy]) => {
      rect(x + dx - 2, y + dy - 2, 5, 4, '#3fae83'); rect(x + dx, y + dy - 5, 2, 4, '#8fe0a0');
    });
  }

  const tile = (img, speed, y) => {                               // repeat a layer across the screen
    for (let x = -((camera * speed) % img.width); x < W; x += img.width) g.drawImage(img, Math.round(x), Math.round(y));
  };
  function draw() {
    // hazy Greek sky, fading to white at the horizon
    const horizon = groundY - 112;
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#9fc0e4'); sky.addColorStop(1, '#eef2ee');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon);
    for (let i = 0; i < 6; i++) {                                 // thin, flat clouds
      const x = ((i * 143 - camera * 0.08) % (W + 90) + W + 90) % (W + 90) - 45, y = horizon - 150 + (i * 37) % 90;
      rect(x, y, 34, 4, '#fff'); rect(x + 8, y - 3, 20, 3, '#fff'); rect(x + 14, y + 4, 36, 2, '#f8faf8');
    }
    for (let x = 0; x < W; x += 2) {                              // distant hills
      const wx = x + camera * 0.1, h = 17 + Math.sin(wx / 83) * 8 + Math.sin(wx / 31) * 3;
      rect(x, horizon - h, 2, h, '#a9b6cc');
    }
    tile(HORIZON, 0.18, horizon - 40);

    // the orchard stretching away: rows that all lead to one point
    rect(0, horizon, W, groundY - horizon, '#b7a37c');
    const vx = W / 2, depth = groundY - horizon;
    for (let d = 2; d < depth; d += 2) {
      const scale = d / depth, gap = 12 + scale * 92, size = Math.max(2, Math.round(scale * 24));
      for (let n = -12; n <= 12; n++) {
        const x = vx + (n + 0.5) * gap - ((camera * 0.45 * scale) % gap);
        if (x < -size || x > W + size) continue;
        rect(x - size / 2, horizon + d - size / 3, size, Math.max(2, size / 2), d % 4 ? '#587a38' : '#476a30');
        if (d > 24 && (n * 7 + d) % 6 === 0) rect(x - size / 4, horizon + d - size / 4, 2, 2, '#d98a2b');
      }
    }
    tile(BACK_ROW, 0.65, groundY - 80);

    // the path: soil, a strip of grass, pebbles, leaves and windfalls
    rect(0, groundY, W, H - groundY, '#93765a'); rect(0, groundY, W, 4, '#7c9446');
    rect(0, groundY + 20, W, Math.max(0, H - groundY - 20), '#836649');
    for (let i = 0; i < 1100; i++) {
      const x = (i * 47.7) % WORLD - camera;
      if (x < -4 || x > W) continue;
      const y = groundY + 2 + ((i * 2654435761) >>> 9) % Math.max(12, H - groundY - 3);
      if (i % 3 === 0) { rect(x, y, 1, 3, '#7c9446'); rect(x + 2, y + 1, 1, 2, '#9aae55'); }
      else rect(x, y, i % 4 ? 2 : 3, 2, ['#6c5139', '#b39a7c', '#c9b598', '#5f4630'][i % 4]);
      if (i % 83 === 0 && y > groundY + 14) { rect(x, y, 4, 3, '#c4701f'); rect(x + 1, y - 1, 2, 1, '#d98a2b'); }
    }

    TREES.forEach((x, i) => { if (Math.abs(x - camera - W / 2) < W) tree(i, x - camera); });
    OBSTACLES.forEach(o => obstacle(o, o.x - camera));
    fruit.forEach((f, i) => {
      if (f.got) return;
      const x = f.x - camera, bob = f.type === 'tree' ? 0 : Math.round(Math.sin(clock * 4 + i) * 1.5);
      if (f.type === 'high' && Math.sin(clock * 6 + i) > -0.3) {
        rect(x - 12, groundY - f.h - 1, 4, 2, '#fff'); rect(x + 8, groundY - f.h - 1, 4, 2, '#fff');
        rect(x - 1, groundY - f.h - 13, 2, 4, '#fff'); rect(x - 1, groundY - f.h + 9, 2, 4, '#fff');
      }
      blob(x, groundY - f.h + bob, 9, 'rgba(255,246,190,0.75)');
      mandarin(x, groundY - f.h + bob);
    });

    rats.forEach(r => { if (!r.gone) rat(r.x - camera, r.dir || -1); });

    // Ioannis
    let anim = 'idle', frame = Math.floor(clock * 2);
    if (state === 'win') { anim = winTime > 1.5 ? 'flex' : 'idle'; frame = Math.floor(clock * 3); }
    else if (!hero.grounded) { anim = 'jump'; frame = 0; }
    else if (Math.abs(hero.vx) > 1 && state === 'play') { anim = 'walk'; frame = Math.floor(clock * 17); }
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(Math.round(hero.x - camera - 11), groundY - 1, 22, 3);
    if (!(clock < safeUntil && Math.floor(clock * 12) % 2))        // blink after a hit
      g.drawImage(Ioannis.canvas(anim, frame, hero.left), Math.round(hero.x - camera - 32), Math.round(groundY - hero.h - 94));
    const headX = hero.x - camera, headTop = groundY - hero.h - 90;
    if (speech && clock < speech.until) bubble(speech.text, headX, headTop);
    else if (!quiet && clock < oofUntil + 0.5) bubble('Pooh!', headX, headTop);

    particles.forEach(p => rect(p.x - camera, groundY - p.h, 3, 3, p.col));

    // arrow towards the nearest mandarin when none are on screen
    const left = fruit.filter(f => !f.got);
    if (state === 'play' && left.length && !left.some(f => f.x > camera && f.x < camera + W)) {
      const f = left.sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0];
      const dir = f.x < hero.x ? -1 : 1, x = dir < 0 ? 12 : W - 12;
      for (let i = 0; i < 7; i++) rect(x + dir * (6 - i), groundY - 130 - i, 2, i * 2 + 2, '#f7941d');
    }

    if (state === 'win' || (state === 'talk' && got() === fruit.length)) {
      g.fillStyle = `rgba(30,10,60,${Math.min(0.55, winTime * 0.4)})`; g.fillRect(0, 0, W, H);
      const rise = Math.min(1, winTime / 2.5);
      dragonfruit(W / 2, groundY - 40 - rise * 110);
    }
  }

  // ---------- Hermes portrait ----------
  (function hermes() {
    const c = $('hermes').getContext('2d');
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    r(14,30,20,28,'#f4f1ea'); r(12,44,24,16,'#f4f1ea'); r(14,30,6,28,'#8a55c2'); r(18,44,16,3,'#e0b64a');
    r(8,32,6,16,'#ecbd96'); r(34,32,6,12,'#ecbd96');
    r(16,12,16,18,'#ecbd96'); r(14,14,3,10,'#c98a3a'); r(31,14,3,10,'#c98a3a');
    r(19,19,3,2,'#3f6fb0'); r(26,19,3,2,'#3f6fb0'); r(21,25,6,2,'#9c5248');
    r(14,8,20,6,'#e0b64a'); r(18,4,12,4,'#e0b64a');
    [[6,6],[8,9],[10,12]].forEach(([x,y]) => { r(x,y,8,2,'#fff'); r(48-x-8,y,8,2,'#fff'); });
    r(40,16,2,42,'#e0b64a'); r(37,22,8,2,'#3fae83'); r(37,28,8,2,'#3fae83'); r(36,14,10,2,'#fff');
    r(15,60,7,4,'#e0b64a'); r(27,60,7,4,'#e0b64a'); r(9,58,6,2,'#fff'); r(34,58,6,2,'#fff');
  })();

  // ---------- screen size and main loop ----------
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(cv.clientWidth * dpr), ph = Math.round(cv.clientHeight * dpr);
    const k = Math.max(1, Math.min(Math.floor(pw / 190), Math.floor(ph / 240)));   // whole-number zoom keeps pixels sharp
    W = Math.ceil(pw / k); H = Math.ceil(ph / k);
    cv.width = W; cv.height = H;
    g.imageSmoothingEnabled = false;
    groundY = H - Math.max(56, Math.round(H * 0.22));
  }
  window.addEventListener('resize', resize);

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    update(dt); draw();
    jumpBtn.style.display = state === 'play' ? 'flex' : 'none';
    requestAnimationFrame(loop);
  }
  resize(); reset(); title(); requestAnimationFrame(loop);
  // play as soon as the link opens. Browsers that block this start it on the very first touch or key
  unlockAudio(); startMusic();
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(n => addEventListener(n, unlockAudio, true));

  // used by the automated test
  window.__test = { get hearts() { return hearts; }, get rats() { return rats; }, get state() { return state; }, get hero() { return hero; }, get fruit() { return fruit; },
                    get view() { return { W, H, groundY, camera }; }, obstacles: OBSTACLES };
})();
