// Level 2 characters, drawn in the same pixel style as Ioannis (64 x 96 each).
// Usage: Cast.canvas('imose') -> a canvas you can draw with ctx.drawImage
(function (root) {
  const { C, blank, set, tint, dots, poly, ellipse, part, curls, mandala } = Ioannis.tools;
  const W = Ioannis.W, H = Ioannis.H;

  // ---------- shared pieces ----------
  // round wooden raketta paddle; (x, y) is the middle of the blade, the handle runs down to the hand
  let bare = false;                                  // true: draw the person without the paddle
  function paddle(f, x, y, handX, handY, stripe) {
    if (bare) return;
    part(f, b => {
      poly(b, [[x - 1, y + 7], [x + 2, y + 7], [handX + 2, handY], [handX - 1, handY]], '#7d5030');
      ellipse(b, x, y, 8, 9.5, '#e0a862');
      for (let yy = -9; yy <= 9; yy++)
        for (let xx = -8; xx <= 8; xx++) {
          if ((((xx + yy) % 6) + 6) % 6 < 2) tint(b, x + xx, y + yy, stripe);
          if ((xx / 8) ** 2 + (yy / 9.5) ** 2 > 0.72) tint(b, x + xx, y + yy, '#b9773c');
        }
    });
  }

  function legs(f, s, from, wide = 0) {             // bare legs and feet
    part(f, b => {
      poly(b, [[23 - wide, from], [30, from], [29, 90], [30, 93], [21, 93], [24, 89]], s.skin);
      poly(b, [[34, from], [41 + wide, from], [40, 89], [43, 93], [34, 93], [35, 90]], s.skin);
      for (let y = from; y < 89; y++) { tint(b, 28, y, s.shade); tint(b, 36, y, s.shade); }
    });
  }

  function arms(f, s, sleeve, sleeveTo) {           // viewer's left arm holds the paddle
    part(f, b => {
      poly(b, [[19, 39], [24, 40], [22, 50], [19, 57], [19, 64], [14, 64], [15, 54], [17, 48]], s.skin);
      ellipse(b, 16.5, 65, 2.8, 3, s.skin);
      if (sleeve) poly(b, [[19, 38], [24, 40], [22, sleeveTo], [16, sleeveTo - 1]], sleeve);
    });
    part(f, b => {
      poly(b, [[45, 39], [40, 40], [42, 50], [45, 57], [45, 64], [50, 64], [49, 54], [47, 48]], s.skin);
      ellipse(b, 47.5, 65, 2.8, 3, s.skin);
      if (sleeve) poly(b, [[45, 38], [40, 40], [42, sleeveTo], [48, sleeveTo - 1]], sleeve);
    });
  }

  function head(f, s, { brow, eye = '#3a2418', lip = s.lip, smile = true }) {
    part(f, b => {
      poly(b, [[25, 15], [39, 15], [40, 24], [37, 30], [34, 33], [30, 33], [27, 30], [24, 24]], s.skin);
      for (let y = 19; y < 28; y++) tint(b, 38, y, s.shade);
      dots(b, [[27, 19], [28, 19], [29, 19], [35, 19], [36, 19], [37, 19]], brow);
      dots(b, [[27, 22], [29, 22], [34, 22], [36, 22]], '#f4f1ea');
      dots(b, [[28, 22], [35, 22]], eye);
      dots(b, [[32, 23], [32, 24], [32, 25], [31, 26], [33, 26]], s.shade);
      if (smile) {
        dots(b, [[29, 28], [35, 28]], lip);
        dots(b, [[30, 29], [31, 29], [32, 29], [33, 29], [34, 29]], '#fff');
        dots(b, [[31, 30], [32, 30], [33, 30]], lip);
      } else dots(b, [[30, 29], [31, 29], [32, 29], [33, 29], [34, 29]], lip);
    });
  }

  const neck = (f, s) => part(f, b => poly(b, [[28, 31], [36, 31], [36, 38], [28, 38]], s.shade));

  // ---------- the people ----------
  const people = {
    long(f) {
      const s = { skin: '#e3b184', shade: '#c28d63', lip: '#a35a4c' };
      const hair = '#141012', shine = '#3a3138';
      legs(f, s, 68);
      part(f, b => { poly(b, [[23, 56], [41, 56], [43, 73], [33, 73], [32, 64], [31, 73], [21, 73]], '#2f3445'); });
      neck(f, s);
      part(f, b => {                                 // red t-shirt
        poly(b, [[28, 36], [36, 36], [45, 39], [41, 47], [40, 58], [24, 58], [23, 47], [19, 39]], '#d8343c');
        dots(b, [[28, 37], [29, 38], [30, 38], [31, 38], [32, 38], [33, 38], [34, 38], [35, 37]], '#9c2029');
        for (let y = 46; y < 57; y++) tint(b, 26, y, '#b32a32');
      });
      arms(f, s, '#d8343c', 48);
      head(f, s, { brow: hair });
      part(f, b => {                                 // short straight black hair
        poly(b, [[24, 14], [28, 9], [36, 8], [41, 12], [41, 22], [39, 22], [38, 17], [34, 15], [31, 18], [29, 16], [26, 18], [25, 22], [23, 22]], hair);
        dots(b, [[29, 11], [30, 11], [31, 10], [32, 10], [35, 12], [36, 12], [27, 13]], shine);
      });
      paddle(f, 10, 51, 16, 66, '#2f7fc4');
    },

    imose(f, glasses = false) {
      const s = { skin: '#a9693f', shade: '#87502f', light: '#bd7d50', lip: '#7d3a3a' };
      const hair = '#1b1214', shine = '#432d2c';
      // long straight ponytail, tied high and falling behind her shoulder
      part(f, b => {
        poly(b, [[33, 8], [37, 5], [42, 6], [45, 9], [47, 14], [48, 22], [48, 34], [47, 47], [45, 49], [44, 46], [42, 48], [41, 44], [40, 30], [39, 16]], hair);
        for (let y = 12; y < 42; y++) tint(b, 44, y, shine);                  // long straight strands
        for (let y = 24; y < 45; y++) tint(b, 42, y, shine);
        for (let y = 16; y < 30; y++) tint(b, 46, y, shine);
        dots(b, [[38, 7], [39, 7], [40, 8], [41, 8], [42, 9], [43, 10], [44, 11]], shine);
      });
      legs(f, s, 70);
      part(f, b => {                                 // denim skirt
        poly(b, [[24, 55], [40, 55], [44, 75], [20, 75]], '#5c84b4');
        for (let x = 24; x <= 40; x++) { tint(b, x, 57, '#3f6190'); tint(b, x, 58, '#8fb0d4'); }
        for (let y = 59; y < 75; y++) tint(b, 32, y, '#3f6190');
        for (let x = 20; x <= 44; x++) tint(b, x, 74, '#8fb0d4');
        dots(b, [[32, 56], [33, 56]], '#e0b64a');
        dots(b, [[26, 60], [27, 61], [28, 62], [38, 60], [37, 61], [36, 62]], '#3f6190');
      });
      neck(f, s);
      part(f, b => {                                 // shoulders
        poly(b, [[28, 36], [36, 36], [44, 39], [40, 46], [24, 46], [20, 39]], s.skin);
      });
      part(f, b => {                                 // brown tank top
        poly(b, [[24, 42], [28, 43], [32, 44], [36, 43], [40, 42], [39, 56], [25, 56]], '#6f4a37');
        poly(b, [[25, 37], [27, 37], [27, 44], [25, 44]], '#6f4a37');
        poly(b, [[37, 37], [39, 37], [39, 44], [37, 44]], '#6f4a37');
        for (let y = 46; y < 55; y++) { tint(b, 28, y, '#59392b'); tint(b, 36, y, '#59392b'); }
      });
      arms(f, s);
      part(f, b => {                                 // face: soft oval with a narrow chin
        poly(b, [[25, 15], [39, 15], [40, 23], [38, 28], [35, 32], [33, 33], [31, 33], [29, 32], [26, 28], [24, 23]], s.skin);
        for (let y = 19; y < 28; y++) tint(b, 38, y, s.shade);
        dots(b, [[26, 20], [27, 19], [28, 19], [29, 19], [35, 19], [36, 19], [37, 19], [38, 20]], hair);   // arched brows
        dots(b, [[27, 21], [28, 21], [29, 21], [35, 21], [36, 21], [37, 21]], '#3a1f18');                  // lashes
        dots(b, [[27, 22], [29, 22], [35, 22], [37, 22]], '#efe6dc');
        dots(b, [[28, 22], [36, 22]], '#24130d');
        dots(b, [[32, 23], [32, 24], [32, 25]], s.light);
        dots(b, [[30, 26], [31, 26], [33, 26], [34, 26]], s.shade);
        dots(b, [[30, 28], [31, 28], [33, 28], [34, 28], [32, 29]], s.lip);                                 // full lips
        dots(b, [[30, 29], [31, 29], [33, 29], [34, 29], [31, 30], [32, 30], [33, 30]], '#b0605c');
      });
      part(f, b => {                                 // hair smoothed back from a middle part
        poly(b, [[24, 23], [23, 17], [25, 12], [29, 9], [32, 9], [36, 9], [40, 12], [41, 17], [40, 23], [39, 19], [37, 16], [34, 14], [32, 13], [30, 14], [27, 16], [25, 19]], hair);
        dots(b, [[32, 10], [32, 11], [32, 12]], s.shade);
        dots(b, [[26, 14], [28, 12], [29, 11], [35, 11], [36, 12], [38, 14], [27, 13], [37, 13]], shine);
      });
      dots(f, [[36, 8], [37, 8], [38, 9]], '#c0468c');                              // hair tie
      for (let y = 19; y < 29; y++) set(f, 40, y, hair);                              // one straight loose strand
      dots(f, [[24, 26], [24, 27], [39, 27]], '#e0b64a');                           // gold drops
      if (glasses) {                                 // thin black cat-eye frames, eyes stay visible
        const frame = '#140e12';
        dots(f, [[25, 20], [26, 21], [27, 21], [28, 21], [29, 21], [30, 21], [26, 22], [30, 22], [27, 23], [28, 23], [29, 23],
          [31, 22], [32, 22], [33, 22], [34, 21], [35, 21], [36, 21], [37, 21], [38, 21], [39, 20], [34, 22], [38, 22], [35, 23], [36, 23], [37, 23]], frame);
      }
      paddle(f, 10, 51, 16, 66, '#c0468c');
    },

    dad(f) {
      const s = { skin: '#ebb995', shade: '#cf9873', lip: '#a35a4c' };
      const gray = '#a9a9ad', dark = '#7c7c84', light = '#d4d4d8';
      legs(f, s, 70, 1);
      part(f, b => { poly(b, [[22, 56], [42, 56], [45, 75], [34, 75], [32, 65], [30, 75], [19, 75]], '#b09a6c'); });
      neck(f, s);
      part(f, b => {                                 // blue t-shirt, broad build
        poly(b, [[28, 36], [36, 36], [46, 39], [43, 47], [43, 59], [21, 59], [21, 47], [18, 39]], '#3f7398');
        dots(b, [[28, 37], [29, 38], [30, 39], [31, 39], [32, 39], [33, 39], [34, 39], [35, 38], [36, 37]], '#2c5270');
        for (let x = 23; x <= 41; x++) tint(b, x, 57, '#2c5270');
      });
      arms(f, s, '#3f7398', 48);
      head(f, s, { brow: dark });
      dots(f, [[26, 19], [27, 18], [28, 18], [29, 18], [30, 19], [34, 19], [35, 18], [36, 18], [37, 18], [38, 19]], gray);   // bushy brows
      dots(f, [[29, 15], [30, 15], [31, 15], [33, 15], [34, 15], [35, 15], [30, 17], [31, 17], [33, 17], [34, 17],          // lines of a life outdoors
        [26, 23], [38, 23], [29, 26], [28, 27], [35, 26], [36, 27]], s.shade);
      part(f, b => {                                 // bald on top, gray round the sides
        poly(b, [[24, 14], [27, 13], [27, 17], [26, 19], [26, 23], [24, 24], [23, 19]], gray);
        poly(b, [[40, 14], [37, 13], [37, 17], [38, 19], [38, 23], [40, 24], [41, 19]], gray);
        dots(b, [[25, 15], [24, 18], [39, 15], [40, 20]], light);
      });
      part(f, b => {                                 // the top of his head
        poly(b, [[25, 14], [28, 10], [32, 9], [36, 10], [39, 14], [36, 13], [32, 13], [28, 13]], s.skin);
        dots(b, [[30, 10], [31, 10], [32, 11]], '#f8d6b8');
        dots(b, [[28, 10], [31, 9], [34, 9], [36, 11], [27, 12], [37, 12]], gray);      // a few thin strands
      });
      part(f, b => {                                 // open collar and buttons
        poly(b, [[27, 35], [31, 39], [29, 42], [25, 37]], '#4f87ad');
        poly(b, [[37, 35], [33, 39], [35, 42], [39, 37]], '#4f87ad');
      });
      dots(f, [[32, 43], [32, 47], [32, 51]], '#d4d4d8');
      for (let x = 45; x <= 50; x++) tint(f, x, 61, '#1d1d22');      // wristwatch
      dots(f, [[47, 61], [48, 61]], '#d4d4d8');
      paddle(f, 10, 51, 16, 66, '#c94a3a');
    },

    nike(f) {                                        // goddess of victory
      const s = { skin: '#ecbd96', shade: '#d19a75', lip: '#a35a4c' };
      part(f, b => {                                 // wings
        poly(b, [[24, 40], [12, 22], [3, 18], [5, 30], [2, 34], [7, 42], [5, 47], [12, 52], [24, 54]], '#fdfaf0');
        poly(b, [[40, 40], [52, 22], [61, 18], [59, 30], [62, 34], [57, 42], [59, 47], [52, 52], [40, 54]], '#fdfaf0');
        for (let i = 0; i < 4; i++)
          for (let k = 0; k < 9; k++) { tint(b, 7 + k + i, 26 + i * 7 + k / 2, '#e8d9ae'); tint(b, 57 - k - i, 26 + i * 7 + k / 2, '#e8d9ae'); }
      });
      part(f, b => curls(b, [[25, 15, 4.5], [39, 15, 4.5], [23, 22, 4], [41, 22, 4], [24, 29, 3.5], [40, 29, 3.5], [32, 10, 5]], 0, 0));
      neck(f, s);
      part(f, b => {                                 // long white dress with a gold belt
        poly(b, [[27, 36], [37, 36], [42, 39], [40, 52], [46, 92], [18, 92], [24, 52], [22, 39]], '#f7f3e8');
        for (let y = 58; y < 92; y++) { tint(b, 27 - (y - 58) / 9, y, '#d9d2bf'); tint(b, 32, y, '#d9d2bf'); tint(b, 37 + (y - 58) / 9, y, '#d9d2bf'); }
        for (let x = 24; x <= 40; x++) { tint(b, x, 52, '#e0b64a'); tint(b, x, 53, '#b98c2c'); }
      });
      arms(f, s);
      head(f, s, { brow: '#4f3125', eye: '#3f6fb0' });
      part(f, b => { poly(b, [[24, 18], [26, 12], [32, 10], [38, 12], [40, 18], [36, 15], [32, 14], [28, 15]], '#5a3826'); });
      [[25, 13], [27, 11], [29, 10], [35, 10], [37, 11], [39, 13]].forEach(([x, y]) => {
        set(f, x, y, '#e0b64a'); set(f, x + 1, y, '#f4d77a'); set(f, x, y - 1, '#f4d77a');
      });
    },

    ioannisBack(f) {                                 // he faces away from us on the court
      const s = { skin: C.skin, shade: C.skinSh };
      part(f, b => { poly(b, [[22, 90], [29, 90], [29, 93], [21, 93]], s.skin); poly(b, [[35, 90], [42, 90], [43, 93], [35, 93]], s.skin); });
      part(f, b => {
        poly(b, [[23, 56], [41, 56], [43, 70], [45, 91], [34, 91], [32, 69], [30, 91], [19, 91], [21, 70]], mandala(19, 58, false));
        for (let y = 62; y < 72; y++) tint(b, 32, y, '#8a7396');
        for (let x = 23; x <= 41; x += 2) { tint(b, x, 56, '#8a7396'); tint(b, x, 57, '#8a7396'); }
      });
      part(f, b => {                                 // bare back
        poly(b, [[28, 31], [36, 31], [37, 35], [46, 39], [44, 44], [41, 48], [40, 56], [24, 56], [23, 48], [20, 44], [18, 39], [27, 35]], s.skin);
        for (let y = 40; y < 55; y++) tint(b, 32, y, s.shade);
        dots(b, [[26, 42], [27, 43], [27, 44], [27, 45], [28, 46], [38, 42], [37, 43], [37, 44], [37, 45], [36, 46], [28, 53], [36, 53]], s.shade);
      });
      arms(f, s);
      for (let x = 44; x <= 51; x++) tint(f, x, 61, C.band);
      for (let x = 13; x <= 20; x++) { tint(f, x, 60, C.silver); tint(f, x, 62, C.gold); }
      part(f, b => ellipse(b, 32, 22, 8, 10, C.hair), C.hairSh);
      part(f, b => curls(b, [[26, 16, 4], [32, 13, 4.5], [38, 16, 4], [24, 22, 3.5], [32, 20, 4], [40, 22, 3.5],
        [27, 26, 4], [37, 26, 4], [24, 30, 3], [32, 30, 3.5], [40, 30, 3], [23, 34, 2.4], [28, 34, 2.6], [36, 34, 2.6], [41, 34, 2.4]], 0, 0), C.hairSh);
      paddle(f, 54, 51, 48, 66, '#8a55c2');
    },
  };

  function toCanvas(frame) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    frame.forEach((col, i) => { if (col) { g.fillStyle = col; g.fillRect(i % W, Math.floor(i / W), 1, 1); } });
    return c;
  }
  const cache = {};
  function canvas(name, noPaddle = false) {
    const key = name + (noPaddle ? '-bare' : '');
    if (!cache[key]) {
      const frame = blank();
      bare = noPaddle; people[name](frame); bare = false;
      cache[key] = toCanvas(frame);
    }
    return cache[key];
  }
  // a paddle on its own, so the game can swing it; the grip is at (32, 66) in this picture
  function racket(stripe) {
    const key = 'racket' + stripe;
    if (!cache[key]) {
      const frame = blank();
      paddle(frame, 32, 51, 32, 66, stripe);
      cache[key] = toCanvas(frame);
    }
    return cache[key];
  }
  root.Cast = { canvas, racket, names: Object.keys(people) };
})(this);
