// Ioannis: pixel-art hero, drawn entirely in code (no image files needed).
// Usage in the browser:  const frame = Ioannis.canvas('walk', frameNumber, facingLeft)
//                        ctx.drawImage(frame, x, y)
(function (root) {
  const W = 64, H = 96;

  const C = {
    line: '#2a1a1f',
    skin: '#ecbd96', skinHi: '#f9d4b2', skinSh: '#d19a75', skinDk: '#ae7856',
    hair: '#3a241c', hairHi: '#6b4430', hairMid: '#4f3125', hairSh: '#24150f',
    eye: '#3f8fe0', white: '#f4f1ea', lip: '#9c5248', stubble: '#8a5a43',
    ink: '#3f4a52', inkSoft: '#6f7472',
    pearl: '#f3ead8', gold: '#e0b64a', band: '#46c6e8', silver: '#c9cfd6',
    pant: '#35406e', pantSh: '#232a4c', waist: '#5a3f86',
    p1: '#8a55c2', p2: '#3fae83', p3: '#e0654f', p4: '#4f8fd0', p5: '#e8c9a0',
    shoe: '#2f2b33', shoeHi: '#55505c',
  };

  // ---------- tiny drawing library ----------
  const blank = () => new Array(W * H).fill(null);
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const set = (b, x, y, c) => { if (inside(x, y)) b[y * W + x] = c; };
  const get = (b, x, y) => (inside(x, y) ? b[y * W + x] : null);
  // paint only on top of pixels that already exist (for shading and tattoos)
  const tint = (b, x, y, c) => { if (get(b, x, y)) set(b, x, y, c); };
  const dots = (b, list, c, dx = 0, dy = 0) => list.forEach(([x, y]) => set(b, x + dx, y + dy, c));

  function poly(b, pts, c) {
    for (let y = 0; y < H; y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= yc && y2 > yc) || (y2 <= yc && y1 > yc))
          xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((m, n) => m - n);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++)
          set(b, x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }

  function ellipse(b, cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) set(b, x, y, c);
  }

  // draw one body part on its own layer, outline it, stack it onto the frame
  function part(dest, paint, outline = C.line) {
    const b = blank();
    paint(b);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (get(b, x, y)) set(dest, x, y, get(b, x, y));
        else if (outline && (get(b, x - 1, y) || get(b, x + 1, y) || get(b, x, y - 1) || get(b, x, y + 1)))
          set(dest, x, y, outline);
      }
  }

  // ---------- his trousers: packed eight-sided medallions, colours from the daylight photo ----------
  const STAMP = [
    '.aaaaa.',
    'aabcbaa',
    'abcacba',
    'acadaca',
    'abcacba',
    'aabcbaa',
    '.aaaaa.',
  ];
  const MEDALLIONS = [            // a = ground, b = petals, c = ring, d = centre
    ['#e8907a', '#f6ddcf', '#c4607a', '#7b4b8e'],   // coral
    ['#e9e2e6', '#5f6fae', '#8fb8c4', '#c4607a'],   // white with blue
    ['#8d68a8', '#d9c4e0', '#f0e6ea', '#e8907a'],   // plum
    ['#e7d6da', '#c4607a', '#e8907a', '#5f6fae'],   // blush
    ['#5f6fae', '#cfd8ee', '#8d68a8', '#f0e6ea'],   // periwinkle
    ['#74b5b0', '#e4f1ee', '#4f7f9e', '#8d68a8'],   // teal
  ];
  const GROUT = '#b9a0bd';        // lilac showing between the medallions
  const darker = hex => '#' + [1, 3, 5].map(i =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, '0')).join('');

  function mandala(ox, oy, shade) {
    return (x, y) => {
      const v = y - oy + 70;
      const row = Math.floor(v / 6);
      const u = x - ox + 70 + (row % 2) * 3;
      const col = Math.floor(u / 7);
      const key = STAMP[v % 6][u % 7];
      const set_ = MEDALLIONS[(col * 5 + row * 2) % MEDALLIONS.length];
      const colour = key === '.' ? GROUT : set_['abcd'.indexOf(key)];
      return shade ? darker(colour) : colour;
    };
  }

  // ---------- hair: a cloud of curls ----------
  function curls(b, list, ox, oy) {
    list.forEach(([x, y, r]) => ellipse(b, x + ox, y + oy, r, r, C.hair));
    list.forEach(([x, y, r], i) => {
      const px = Math.round(x + ox), py = Math.round(y + oy);
      tint(b, px - 1, py - 1, C.hairHi); tint(b, px, py - 2, C.hairHi);
      tint(b, px - 2, py, C.hairMid);
      tint(b, px + 1, py + 1, C.hairSh); tint(b, px, py + 2, C.hairSh);
      if (i % 2) { tint(b, px + 2, py - 1, C.hairMid); tint(b, px + 1, py - 2, C.hairMid); }
      else tint(b, px + 2, py, C.hairSh);
    });
  }

  // ---------- FRONT VIEW (idle and flex) ----------
  function front(pose, t) {
    const f = blank();
    const bob = pose === 'idle' ? t % 2 : 0;       // breathing
    const flex = pose === 'flex';
    const y = bob;

    // hair behind the head
    part(f, b => curls(b, [[24,16,4],[40,16,4],[23,21,3.5],[41,21,3.5],[24,26,3],[40,26,3],[24,30,2.8],[40,30,2.8],
      [23,33.5,2.4],[41,33.5,2.4],[26,34,2],[38,34,2],[27,12,4],[32,11,4.5],[37,12,4]], 0, y));

    // feet
    part(f, b => { poly(b, [[22,90],[29,90],[29,94],[20,94],[20,92]], C.skin); poly(b, [[35,90],[42,90],[44,92],[44,94],[35,94]], C.skin); });

    // wide-leg trousers
    part(f, b => {
      poly(b, [[23,58],[41,58],[43,70],[45,91],[34,91],[32,69],[30,91],[19,91],[21,70]], mandala(19, 58, false));
      for (let yy = 70; yy < 91; yy++) { tint(b, 31, yy, '#8a7396'); tint(b, 33, yy, '#8a7396'); }
      for (let yy = 76; yy < 90; yy += 1) { tint(b, 24, yy, '#8a7396'); tint(b, 40, yy, '#8a7396'); }
      poly(b, [[23,56],[41,56],[41,59],[23,59]], (x, yy) => (x % 2 ? darker(mandala(19, 58, false)(x, yy)) : mandala(19, 58, false)(x, yy)));
      dots(b, [[30,59],[30,60],[30,61],[29,62],[34,59],[34,60],[35,61]], C.p5);
    });

    // neck and torso
    part(f, b => {
      poly(b, [[28,31],[36,31],[36,37],[28,37]], C.skinSh);
      poly(b, [[27,35],[37,35],[46,39],[44,44],[41,48],[40,56],[24,56],[23,48],[20,44],[18,39]], C.skin);
      // light and shade
      for (let x = 22; x <= 29; x++) tint(b, x, 38, C.skinHi);
      for (let x = 35; x <= 42; x++) tint(b, x, 38, C.skinHi);
      dots(b, [[24,44],[25,45],[26,45],[27,45],[28,45],[29,45],[30,44],[34,44],[35,45],[36,45],[37,45],[38,45],[39,44],[40,43]], C.skinSh, 0, 0);
      dots(b, [[26,42],[38,42]], C.skinDk);
      for (let yy = 47; yy < 55; yy++) tint(b, 32, yy, C.skinSh);
      dots(b, [[29,49],[30,49],[34,49],[35,49],[29,52],[30,52],[34,52],[35,52]], C.skinSh);
      dots(b, [[32,54]], C.skinDk);
    });

    // necklaces
    dots(f, [[28,35],[29,36],[31,37],[33,37],[35,36],[36,35]], C.pearl, 0, 0);
    dots(f, [[30,37],[32,37],[34,37]], C.gold);
    dots(f, [[28,37],[29,39],[30,40],[31,41],[33,41],[34,40],[35,39],[36,37]], C.gold);

    // arms
    if (flex) {
      const up = t % 2;                             // pumping biceps
      part(f, b => {
        poly(b, [[19,38],[24,40],[21,45],[13,46],[9,44],[12,39]], C.skin);
        ellipse(b, 15, 41 - up, 4.5, 3 + up, C.skin);
        poly(b, [[9,44],[7,32],[12,30],[15,40]], C.skin);
        ellipse(b, 10, 29, 3.5, 3.5, C.skin);
        dots(b, [[13,42],[14,43],[15,43],[16,43],[10,35],[10,36],[11,37]], C.skinSh);
      });
      part(f, b => {
        poly(b, [[45,38],[40,40],[43,45],[51,46],[55,44],[52,39]], C.skin);
        ellipse(b, 49, 41 - up, 4.5, 3 + up, C.skin);
        poly(b, [[55,44],[57,32],[52,30],[49,40]], C.skin);
        ellipse(b, 54, 29, 3.5, 3.5, C.skin);
        dots(b, [[50,42],[49,43],[48,43],[47,43],[53,35],[53,36],[52,37]], C.skinSh);
      });
      for (let x = 7; x <= 13; x++) tint(f, x, 33, C.band);
      for (let x = 51; x <= 57; x++) tint(f, x, 33, x % 2 ? C.silver : C.gold);
    } else {
      part(f, b => {                                // his right arm
        poly(b, [[18,39],[23,40],[22,49],[19,57],[18,64],[14,64],[15,54],[17,48]], C.skin);
        dots(b, [[21,43],[21,44],[21,45],[20,50],[19,53]], C.skinSh);
        ellipse(b, 16, 65, 2.8, 3, C.skin);
        for (let x = 13; x <= 20; x++) tint(b, x, 61, C.band);
      });
      part(f, b => {                                // his left arm
        poly(b, [[46,39],[41,40],[42,49],[45,57],[46,64],[50,64],[49,54],[47,48]], C.skin);
        dots(b, [[43,43],[43,44],[43,45],[44,50],[45,53]], C.skinSh);
        ellipse(b, 48, 65, 2.8, 3, C.skin);
        for (let x = 44; x <= 51; x++) { tint(b, x, 60, C.silver); tint(b, x, 62, C.gold); }
      });
    }

    // face
    part(f, b => {
      poly(b, [[25,15],[39,15],[40,24],[37,30],[34,33],[30,33],[27,30],[24,24]].map(([x, yy]) => [x, yy + y]), C.skin);
      for (let yy = 19; yy < 28; yy++) tint(b, 38, yy + y, C.skinSh);
      dots(b, [[26,20],[27,20],[28,20],[29,20],[35,20],[36,20],[37,20],[38,20]], C.hair, 0, y);
      dots(b, [[27,22],[29,22],[34,22],[36,22]], C.white, 0, y);
      dots(b, [[28,22],[35,22]], C.eye, 0, y);
      dots(b, [[31,22],[31,23],[31,24],[31,25],[30,26],[34,26]], C.skinSh, 0, y);
      dots(b, [[31,26],[33,26]], C.skinDk, 0, y);
      dots(b, [[32,23],[32,24],[32,25]], C.skinHi, 0, y);
      dots(b, [[29,28],[30,29],[31,29],[32,29],[33,29],[34,29],[35,28]], C.lip, 0, y);
      dots(b, [[31,30],[32,30],[33,30]], '#d08a78', 0, y);
    });

    // curly fringe
    part(f, b => curls(b, [[26,15,3],[29.5,13.5,3.2],[34.5,13.5,3.2],[38,15,3],[24,19,2.3],[40,19,2.3],
      [28,16,1.7],[32,15.5,1.9],[36,16,1.7]], 0, y), C.hairSh);
    dots(f, [[31,18],[32,18]], C.hair, 0, y);
    return f;
  }

  // ---------- SIDE VIEW (walk and jump), drawn facing right ----------
  function side(pose, t, seeRightSide) {
    const f = blank();
    const phase = (t % 8) / 8 * Math.PI * 2;
    const jump = pose === 'jump';
    const stride = jump ? 0.7 : Math.sin(phase);
    const y = jump ? -3 : (Math.abs(Math.cos(phase)) > 0.9 ? 1 : 0);

    function leg(b, s, far) {
      const fx = 31 + Math.round(s * 10);
      const lift = jump ? (far ? 10 : 6) : Math.max(0, Math.round((far ? -1 : 1) * Math.cos(phase) * 4));
      const fy = 91 - lift;
      part(b, l => {                                 // foot
        poly(l, [[fx-3,fy-1],[fx+3,fy-1],[fx+7,fy+2],[fx+7,fy+3],[fx-3,fy+3]], far ? C.skinSh : C.skin);
      });
      part(b, l => poly(l, [[27,57+y],[37,57+y],[fx+6,fy],[fx-6,fy]], mandala(fx - 6, 58 + y, far)));
    }

    function arm(b, s, far) {
      const hx = 31 + Math.round(s * 9), hy = jump ? 48 : 62 - Math.round(Math.abs(s) * 2);
      const ex = 31 + Math.round(s * 4), ey = 50 + y;
      part(b, l => {
        const col = far ? C.skinSh : C.skin;
        poly(l, [[28,38+y],[35,38+y],[ex+2,ey],[ex-3,ey]], col);
        poly(l, [[ex-3,ey-1],[ex+2,ey-1],[hx+2,hy],[hx-2,hy]], col);
        ellipse(l, hx + 0.5, hy + 1, 2.6, 2.8, col);
        for (let x = hx - 5; x <= hx + 5; x++) tint(l, x, hy - 2, seeRightSide ? (far ? C.silver : C.band) : (far ? C.band : C.gold));
      });
    }

    leg(f, -stride, true);
    arm(f, stride, true);

    part(f, b => curls(b, [[24,17,6],[23,24,5],[24,30,4],[27,34,2.6],[29,10,6.5],[36,10,5.5]], 0, y));

    leg(f, stride, false);

    part(f, b => {                                   // neck and torso
      poly(b, [[29,30+y],[35,30+y],[35,37+y],[29,37+y]], C.skinSh);
      poly(b, [[28,35+y],[35,35+y],[39,40+y],[40,44+y],[37,48+y],[37,57+y],[27,57+y],[26,48+y],[25,41+y]], C.skin);
      for (let yy = 39; yy < 56; yy++) tint(b, 27, yy + y, C.skinSh);
      dots(b, [[38,45],[37,46],[36,46],[35,46],[34,50],[35,50],[34,53],[35,53]], C.skinSh, 0, y);
    });
    dots(f, [[29,35],[30,36],[32,37],[34,37]], C.pearl, 0, y);
    dots(f, [[31,37],[33,37],[31,38],[33,40],[35,40],[36,39]], C.gold, 0, y);

    part(f, b => {                                   // face in profile
      poly(b, [[28,15],[39,15],[40,21],[42,25.5],[40,27],[40,30],[37,33],[32,33],[28,28]].map(([x, yy]) => [x, yy + y]), C.skin);
      dots(b, [[36,19],[37,19],[38,19],[39,20]], C.hairSh, 0, y);
      dots(b, [[36,22]], C.white, 0, y);
      dots(b, [[37,22],[38,22]], C.eye, 0, y);
      dots(b, [[37,29],[38,29],[39,29]], C.lip, 0, y);
      dots(b, [[30,23],[31,22],[31,24],[30,25]], C.skinSh, 0, y);
    });

    part(f, b => curls(b, [[29,13,4.5],[34,11.5,4.5],[39,14,3.5],[27,19,4],[26,26,3],[32,15,2.6],[29,23,2]], 0, y), C.hairSh);
    arm(f, -stride, false);
    return f;
  }

  // ---------- public API ----------
  const FRAMES = { idle: 2, walk: 8, jump: 1, flex: 2 };

  function pixels(anim, t = 0, facingLeft = false) {
    if (anim === 'idle' || anim === 'flex') return front(anim, t);
    const f = side(anim, t, !facingLeft);
    if (!facingLeft) return f;
    return f.map((_, i) => f[Math.floor(i / W) * W + (W - 1 - (i % W))]);
  }

  const cache = {};
  function canvas(anim, t = 0, facingLeft = false) {
    const n = t % FRAMES[anim], key = `${anim}${n}${facingLeft}`;
    if (!cache[key]) {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      pixels(anim, n, facingLeft).forEach((col, i) => {
        if (col) { g.fillStyle = col; g.fillRect(i % W, Math.floor(i / W), 1, 1); }
      });
      cache[key] = c;
    }
    return cache[key];
  }

  const api = { W, H, FRAMES, pixels, canvas,
    tools: { C, blank, set, get, tint, dots, poly, ellipse, part, curls, mandala } };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Ioannis = api;
})(this);

// iPhone: stop the magnifying bubble and text selection when he holds a finger on the game.
// Buttons, dialogue boxes, the letter and the photos are left alone so they still tap and scroll.
if (typeof document !== 'undefined') {
  const hold = e => { if (e.cancelable && !(e.target.closest && e.target.closest('button, a, #box, #paper, #photo'))) e.preventDefault(); };
  document.addEventListener('touchstart', hold, { passive: false });
  document.addEventListener('touchmove', hold, { passive: false });
  document.addEventListener('selectstart', e => e.preventDefault());
}

// iPhone: play the music even when the ring/silent switch is on silent (iOS 16.4 and newer)
try { if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phones */ }
