/* =========================================================
   02-sprites.js — toda a arte é pixel art gerada por código.
   Nada depende de imagens externas. Cada sprite é desenhado
   uma vez e guardado em cache.
   ========================================================= */

const OUTLINE = '#1a1222';
const Spr = {
  cache: new Map(),
  /* devolve {c: canvas, ax, ay} — (ax, ay) é o ponto "pé" do sprite */
  get(key, build) {
    let s = this.cache.get(key);
    if (!s) { s = build(); this.cache.set(key, s); }
    return s;
  },
};

/* adiciona contorno escuro de 1px (dá o visual pixel art "limpo") */
function outlined(src, color = OUTLINE) {
  const w = src.width + 2, h = src.height + 2;
  const [c, x] = makeCanvas(w, h);
  const sd = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const img = x.createImageData(w, h), od = img.data;
  const r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
  const op = (X, Y) => X >= 0 && Y >= 0 && X < src.width && Y < src.height && sd[(Y * src.width + X) * 4 + 3] > 40;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    const sx = X - 1, sy = y - 1;
    if (op(sx, sy)) continue;
    if (op(sx - 1, sy) || op(sx + 1, sy) || op(sx, sy - 1) || op(sx, sy + 1)) {
      const i = (y * w + X) * 4; od[i] = r; od[i + 1] = g; od[i + 2] = b; od[i + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  x.drawImage(src, 1, 1);
  return c;
}
function flipped(src) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
  return c;
}
function tinted(src, color, alpha) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.globalAlpha = alpha; x.fillStyle = color; x.fillRect(0, 0, src.width, src.height);
  return c;
}
/* helper de pixel */
function P(x) { return (X, Y, W, H, C) => { x.fillStyle = C; x.fillRect(X, Y, W, H); }; }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}
/* Personagens (herói, NPCs, goblins, esqueletos): ver 02c-chars.js */

/* =========================================================
   MONSTROS
   ========================================================= */
/* slime, lobo e aranha: ver 02c-chars.js */
function golemSprite(f, atk) {
  return Spr.get(`golem:${f}:${atk}`, () => {
    const [c, x] = makeCanvas(34, 36); const p = P(x);
    const st = '#7f8494', stD = '#565a68', stL = '#a7acba', moss = '#4f8a46', glow = '#7ff6ff';
    const sw = [0, 1, 0, -1][f % 4];
    // pernas
    p(9, 28 + Math.max(0, sw), 6, 7 - Math.max(0, sw), stD); p(19, 28 + Math.max(0, -sw), 6, 7 - Math.max(0, -sw), stD);
    // braços
    const ay = atk ? -4 : sw;
    p(1, 12 + ay, 7, 15, st); p(1, 24 + ay, 7, 4, stD); p(2, 13 + ay, 2, 8, stL);
    p(26, 12 - ay, 7, 15, st); p(26, 24 - ay, 7, 4, stD); p(30, 13 - ay, 2, 8, stD);
    // tronco
    p(7, 10, 20, 19, st); p(7, 26, 20, 3, stD); p(8, 11, 4, 12, stL);
    p(13, 15, 8, 8, '#2a3c4a'); p(15, 17, 4, 4, glow); p(16, 18, 2, 2, '#ffffff');
    p(10, 24, 1, 3, stD); p(22, 12, 1, 5, stD); p(23, 16, 2, 1, stD);
    p(7, 10, 6, 2, moss); p(21, 10, 6, 1, moss); p(25, 11, 2, 3, moss);
    // cabeça
    p(11, 2, 12, 9, st); p(11, 2, 12, 2, stL); p(11, 9, 12, 2, stD);
    p(13, 5, 3, 2, glow); p(18, 5, 3, 2, glow);
    p(12, 1, 4, 2, moss); p(19, 1, 2, 1, moss);
    return { c: outlined(c), ax: 18, ay: 36 };
  });
}

/* =========================================================
   DECORAÇÃO (árvores, pedras, casas, etc.)
   ========================================================= */
function oakSprite(v) {
  return Spr.get(`oak:${v}`, () => {
    const [c, x] = makeCanvas(32, 40); const p = P(x);
    const greens = v === 1 ? ['#2e5d2a', '#3f7a35', '#55973f', '#7cb84e'] :
                   v === 2 ? ['#36502a', '#4d6e32', '#6a8c3c', '#93ad52'] :
                             ['#285a35', '#357448', '#47915a', '#6db26e'];
    p(13, 26, 6, 13, '#6b4426'); p(17, 26, 2, 13, '#4b2e18'); p(11, 37, 3, 2, '#6b4426'); p(18, 37, 3, 2, '#4b2e18'); p(14, 28, 1, 3, '#8a5c34');
    const circles = [[16, 14, 12], [8, 19, 7.5], [24, 19, 7.5], [16, 7, 8], [10, 10, 6], [22, 10, 6]];
    for (let y = 0; y < 30; y++) for (let X = 0; X < 32; X++) {
      let inside = false;
      for (const [cx, cy, r] of circles) if ((X + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) { inside = true; break; }
      if (!inside) continue;
      let l = -(X - 16) * 0.035 - (y - 13) * 0.06 + (hash2(X, y, v + 7) - .5) * 0.5;
      const idx = l > .55 ? 3 : l > .05 ? 2 : l > -.45 ? 1 : 0;
      x.fillStyle = greens[idx]; x.fillRect(X, y, 1, 1);
    }
    // bolinhas de folhagem
    for (let i = 0; i < 9; i++) { const X = 6 + (hash2(i, v, 3) * 20 | 0), y = 4 + (hash2(v, i, 5) * 16 | 0); p(X, y, 2, 1, greens[3]); }
    if (v === 0) for (let i = 0; i < 4; i++) { p(8 + (hash2(i, 9) * 16 | 0), 10 + (hash2(9, i) * 12 | 0), 2, 2, '#e05a4a'); }
    return { c: outlined(c, '#14261a'), ax: 17, ay: 40 };
  });
}
function pineSprite(v) {
  return Spr.get(`pine:${v}`, () => {
    const [c, x] = makeCanvas(26, 42); const p = P(x);
    const g = v ? ['#1d4a3a', '#2a6450', '#3b8064'] : ['#1f4630', '#2c6040', '#3e7d50'];
    p(11, 32, 4, 9, '#5a3820'); p(13, 32, 2, 9, '#3e2614');
    for (let L = 0; L < 4; L++) {
      const top = 1 + L * 7, bot = top + 13, half0 = 1, half1 = 6 + L * 2;
      for (let y = top; y < bot; y++) {
        const t = (y - top) / (bot - top), hw = Math.round(lerp(half0, half1, t));
        for (let X = 13 - hw; X < 13 + hw; X++) {
          const sideL = X < 13 - hw / 3;
          x.fillStyle = y > bot - 3 ? g[0] : sideL ? g[2] : g[1]; x.fillRect(X, y, 1, 1);
        }
      }
    }
    return { c: outlined(c, '#10241a'), ax: 14, ay: 42 };
  });
}
function deadTreeSprite() {
  return Spr.get('deadtree', () => {
    const [c, x] = makeCanvas(26, 34); const p = P(x);
    const w = '#6e6157', wd = '#4a3f38';
    p(11, 12, 4, 22, w); p(13, 12, 2, 22, wd); p(9, 31, 3, 3, w); p(14, 31, 3, 3, wd);
    p(6, 8, 6, 2, w); p(4, 5, 3, 4, w); p(14, 6, 7, 2, w); p(19, 2, 2, 5, w); p(10, 2, 2, 10, w); p(9, 0, 2, 3, wd); p(21, 1, 2, 2, wd);
    return { c: outlined(c), ax: 14, ay: 34 };
  });
}
function bushSprite(v) {
  return Spr.get(`bush:${v}`, () => {
    const [c, x] = makeCanvas(18, 12);
    const g = ['#2f6a32', '#438a3e', '#63aa4c'];
    for (let y = 0; y < 12; y++) for (let X = 0; X < 18; X++) {
      const a = ((X + .5 - 9) / 8.6) ** 2 + ((y + .5 - 7) / 5.2) ** 2;
      const b2 = ((X + .5 - 6) / 5) ** 2 + ((y + .5 - 4.5) / 4) ** 2;
      const b3 = ((X + .5 - 12) / 5) ** 2 + ((y + .5 - 4.5) / 4) ** 2;
      if (a <= 1 || b2 <= 1 || b3 <= 1) {
        const l = -(y - 6) * .12 - (X - 9) * .03 + (hash2(X, y, 11 + v) - .5) * .5;
        x.fillStyle = g[l > .4 ? 2 : l > -.3 ? 1 : 0]; x.fillRect(X, y, 1, 1);
      }
    }
    if (v === 1) { x.fillStyle = '#d84a6a'; [[5, 5], [11, 4], [13, 8], [7, 8]].forEach(([a, b]) => x.fillRect(a, b, 1, 1)); }
    if (v === 2) { x.fillStyle = '#f2e27a'; [[5, 5], [11, 4], [13, 8], [7, 8]].forEach(([a, b]) => x.fillRect(a, b, 1, 1)); }
    return { c: outlined(c, '#14261a'), ax: 10, ay: 13 };
  });
}
function rockSprite(v) {
  return Spr.get(`rock:${v}`, () => {
    const [c, x] = makeCanvas(16, 13);
    const s = v === 2 ? ['#4a4458', '#635c74', '#857d98'] : ['#6b6f7a', '#8b909b', '#b1b5bf'];
    for (let y = 0; y < 13; y++) for (let X = 0; X < 16; X++) {
      const a = ((X + .5 - 8) / 7.6) ** 2 + ((y + .5 - 7.5) / 5.4) ** 2;
      if (a <= 1) {
        const l = -(X - 6) * .08 - (y - 5) * .14 + (hash2(X, y, v) - .5) * .3;
        x.fillStyle = s[l > .45 ? 2 : l > -.35 ? 1 : 0]; x.fillRect(X, y, 1, 1);
      }
    }
    if (v === 1) { x.fillStyle = '#4f8a46'; x.fillRect(3, 3, 5, 2); x.fillRect(4, 2, 3, 1); x.fillRect(10, 3, 2, 1); }
    return { c: outlined(c), ax: 9, ay: 13 };
  });
}
function crystalSprite(v) {
  return Spr.get(`crystal:${v}`, () => {
    const [c, x] = makeCanvas(14, 20); const p = P(x);
    const a = v ? ['#7a4ad8', '#a77cff', '#e2d2ff'] : ['#2c8fb0', '#4fd1e8', '#d6fbff'];
    p(5, 2, 4, 16, a[1]); p(5, 2, 2, 16, a[2]); p(6, 0, 2, 2, a[2]); p(8, 4, 1, 14, a[0]);
    p(1, 8, 3, 10, a[1]); p(1, 8, 1, 10, a[2]); p(2, 6, 1, 2, a[2]);
    p(10, 10, 3, 8, a[0]); p(10, 10, 1, 8, a[1]); p(11, 8, 1, 2, a[1]);
    p(0, 18, 14, 2, '#3a3346');
    return { c: outlined(c), ax: 8, ay: 21 };
  });
}
function stalagmiteSprite() {
  return Spr.get('stalag', () => {
    const [c, x] = makeCanvas(12, 18); const p = P(x);
    for (let y = 0; y < 18; y++) { const hw = Math.round(1 + y * 0.3); p(6 - hw, y, hw * 2, 1, y % 5 === 0 ? '#5b5263' : '#6e6578'); p(6 - hw, y, 1, 1, '#8a8196'); }
    return { c: outlined(c), ax: 7, ay: 19 };
  });
}
function pillarSprite(broken) {
  return Spr.get(`pillar:${broken}`, () => {
    const h = broken ? 20 : 38;
    const [c, x] = makeCanvas(16, h); const p = P(x);
    const s = '#b8b3a6', sd = '#8a8577', sl = '#dcd7c8';
    p(1, h - 4, 14, 4, sd); p(1, h - 4, 14, 1, s);
    p(3, broken ? 4 : 5, 10, h - 8, s); p(3, broken ? 4 : 5, 2, h - 8, sl); p(11, broken ? 4 : 5, 2, h - 8, sd);
    for (let y = 8; y < h - 4; y += 3) p(7, y, 1, 2, sd);
    if (!broken) { p(1, 0, 14, 5, s); p(1, 0, 14, 1, sl); p(1, 4, 14, 1, sd); }
    else { p(3, 3, 3, 2, s); p(8, 2, 3, 3, s); p(5, 4, 3, 1, sd); }
    p(3, h - 10, 3, 2, '#5f8f4c'); p(10, 7, 2, 3, '#5f8f4c');
    return { c: outlined(c), ax: 9, ay: h + 1 };
  });
}
function statueSprite() {
  return Spr.get('statue', () => {
    const [c, x] = makeCanvas(18, 32); const p = P(x);
    const s = '#a9a59a', sd = '#7a766c', sl = '#d0ccc0';
    p(1, 26, 16, 6, sd); p(1, 26, 16, 1, s);
    p(5, 12, 8, 14, s); p(5, 12, 2, 14, sl); p(11, 12, 2, 14, sd);
    p(6, 4, 6, 7, s); p(6, 4, 2, 7, sl); p(3, 13, 2, 9, s); p(13, 12, 2, 6, s);
    p(13, 2, 2, 12, sd); p(12, 1, 4, 2, sl); // lança
    p(9, 4, 3, 3, sd); p(5, 18, 3, 2, '#5f8f4c'); p(9, 26, 4, 1, '#5f8f4c');
    return { c: outlined(c), ax: 10, ay: 33 };
  });
}
function houseSprite(roof) {
  return Spr.get(`house:${roof}`, () => {
    const [c, x] = makeCanvas(80, 80); const p = P(x);
    const wall = '#ead9b0', wallD = '#cdb88c', beam = '#73502e', beamD = '#4f3520';
    const rf = roof, rfD = shade(roof, -0.3), rfL = shade(roof, 0.25);
    // paredes
    p(4, 38, 72, 42, wall); p(4, 74, 72, 6, wallD);
    p(4, 38, 3, 42, beam); p(73, 38, 3, 42, beam); p(4, 52, 72, 2, beam); p(38, 38, 3, 14, beam);
    for (let y = 56; y < 74; y += 6) for (let X = 8; X < 72; X += 12) p(X + ((y / 6) % 2) * 6, y, 5, 1, wallD);
    // porta
    p(32, 56, 16, 24, beamD); p(34, 58, 12, 22, '#8a5a32'); p(34, 58, 12, 2, '#a06a3a'); p(39, 58, 2, 22, beamD); p(44, 68, 2, 2, '#e3b445');
    p(30, 54, 20, 2, beam);
    // janelas
    for (const wx of [11, 55]) {
      p(wx, 58, 14, 12, beamD); p(wx + 2, 60, 10, 8, '#ffd27a'); p(wx + 2, 60, 10, 2, '#fff0b8'); p(wx + 6, 60, 2, 8, beamD); p(wx + 2, 63, 10, 1, beamD);
      p(wx - 1, 70, 16, 2, beam); p(wx, 72, 3, 2, '#d84a6a'); p(wx + 5, 72, 3, 2, '#f2e27a'); p(wx + 10, 72, 3, 2, '#d84a6a');
    }
    // telhado
    for (let y = 2; y < 42; y++) {
      const inset = Math.max(0, Math.round((14 - y) * 1.2));
      const row = Math.floor((y - 2) / 5), off = (row % 2) * 4;
      for (let X = inset; X < 80 - inset; X++) {
        let col = rf;
        if ((y - 2) % 5 === 4) col = rfD;
        else if ((X + off) % 8 === 0) col = rfD;
        else if ((y - 2) % 5 === 0) col = rfL;
        x.fillStyle = col; x.fillRect(X, y, 1, 1);
      }
    }
    p(0, 40, 80, 2, rfD); p(14, 2, 52, 2, rfL);
    // chaminé
    p(56, 0, 9, 12, '#8a5a4a'); p(55, 0, 11, 3, '#6a4038'); p(57, 4, 2, 6, '#a06e5c');
    return { c: outlined(c), ax: 40, ay: 80 };
  });
}
function fenceSprite(vertical) {
  return Spr.get(`fence:${vertical}`, () => {
    const [c, x] = makeCanvas(16, 16); const p = P(x);
    const w = '#a3723f', wd = '#6e4a26', wl = '#c99558';
    if (!vertical) { p(1, 4, 3, 11, w); p(1, 4, 1, 11, wl); p(12, 4, 3, 11, w); p(12, 4, 1, 11, wl); p(0, 7, 16, 2, w); p(0, 11, 16, 2, wd); p(0, 7, 16, 1, wl); }
    else { p(6, 0, 4, 15, w); p(6, 0, 1, 15, wl); p(9, 0, 1, 15, wd); }
    return { c: outlined(c), ax: 9, ay: 17 };
  });
}
function fountainSprite(f) {
  return Spr.get(`fountain:${f}`, () => {
    const [c, x] = makeCanvas(34, 32); const p = P(x);
    const s = '#b9b4a8', sd = '#8a8577', sl = '#e0dccf', w = '#4f9fe0', wl = '#a8e0ff';
    for (let y = 10; y < 32; y++) for (let X = 0; X < 34; X++) {
      const a = ((X + .5 - 17) / 17) ** 2 + ((y + .5 - 22) / 10) ** 2;
      const b2 = ((X + .5 - 17) / 13.5) ** 2 + ((y + .5 - 21) / 7) ** 2;
      if (a <= 1) { x.fillStyle = b2 <= 1 ? (((X + y + f) % 7 === 0) ? wl : w) : (y > 24 ? sd : s); x.fillRect(X, y, 1, 1); }
    }
    p(14, 4, 6, 18, s); p(14, 4, 2, 18, sl); p(12, 2, 10, 3, s); p(12, 2, 10, 1, sl);
    p(16, 0, 2, 3, wl); p(f ? 11 : 10, 5, 2, 6, wl); p(f ? 21 : 22, 5, 2, 6, wl);
    return { c: outlined(c), ax: 17, ay: 32 };
  });
}
function stallSprite(color) {
  return Spr.get(`stall:${color}`, () => {
    const [c, x] = makeCanvas(34, 32); const p = P(x);
    p(2, 10, 2, 20, '#6e4a26'); p(30, 10, 2, 20, '#6e4a26');
    p(1, 18, 32, 12, '#8f5f33'); p(1, 18, 32, 2, '#b07a44'); p(1, 28, 32, 2, '#5e3c1e');
    for (let X = 0; X < 34; X++) for (let y = 2; y < 12; y++) {
      if (y < 2 + Math.abs(17 - X) * 0) continue;
      x.fillStyle = (Math.floor(X / 5) % 2) ? color : '#f4ecd8'; x.fillRect(X, y, 1, 1);
    }
    for (let X = 0; X < 34; X += 5) p(X, 12, 5, 2, (Math.floor(X / 5) % 2) ? shade(color, -0.25) : '#d8ccb0');
    p(5, 14, 5, 4, '#e05a4a'); p(12, 15, 4, 3, '#7ac04e'); p(18, 14, 5, 4, '#f2c440'); p(25, 15, 4, 3, '#b06ad8');
    return { c: outlined(c), ax: 17, ay: 32 };
  });
}
function lampSprite() {
  return Spr.get('lamp', () => {
    const [c, x] = makeCanvas(10, 30); const p = P(x);
    p(4, 8, 2, 20, '#3a3440'); p(2, 27, 6, 3, '#3a3440'); p(1, 2, 8, 7, '#3a3440'); p(2, 3, 6, 5, '#ffd27a'); p(3, 4, 2, 2, '#fff4c8'); p(3, 0, 4, 2, '#3a3440');
    return { c: outlined(c), ax: 6, ay: 31 };
  });
}
function tentSprite() {
  return Spr.get('tent', () => {
    const [c, x] = makeCanvas(34, 28); const p = P(x);
    for (let y = 2; y < 28; y++) { const hw = Math.round((y - 2) * 0.65); for (let X = 17 - hw; X < 17 + hw; X++) { x.fillStyle = X < 17 ? '#9a6a3c' : '#7a5230'; x.fillRect(X, y, 1, 1); } }
    for (let y = 12; y < 28; y++) { const hw = Math.round((y - 12) * 0.35); p(17 - hw, y, hw * 2, 1, '#2a1a10'); }
    p(16, 0, 2, 4, '#5a3a20'); p(18, 0, 4, 2, '#c8344a');
    p(6, 18, 3, 2, '#c8b89a'); p(26, 20, 3, 2, '#c8b89a');
    return { c: outlined(c), ax: 17, ay: 28 };
  });
}
function signSprite() {
  return Spr.get('sign', () => {
    const [c, x] = makeCanvas(14, 16); const p = P(x);
    p(6, 8, 2, 8, '#6e4a26'); p(0, 1, 14, 8, '#b07a44'); p(0, 1, 14, 1, '#d09a5e'); p(0, 8, 14, 1, '#6e4a26');
    p(2, 3, 9, 1, '#5e3c1e'); p(2, 5, 6, 1, '#5e3c1e');
    return { c: outlined(c), ax: 8, ay: 17 };
  });
}
function chestSprite(open) {
  return Spr.get(`chest:${open}`, () => {
    const [c, x] = makeCanvas(14, 12); const p = P(x);
    p(0, 4, 14, 8, '#8a5a2c'); p(0, 4, 14, 1, '#b07a44'); p(0, 7, 14, 1, '#5e3c1e'); p(6, 6, 2, 3, '#f2c440');
    p(0, 4, 1, 8, '#e3b445'); p(13, 4, 1, 8, '#e3b445');
    if (!open) { p(0, 0, 14, 5, '#9a6a3c'); p(0, 0, 14, 1, '#c08850'); p(0, 0, 1, 5, '#e3b445'); p(13, 0, 1, 5, '#e3b445'); }
    else { p(0, 1, 14, 3, '#3a2414'); p(1, 0, 12, 1, '#9a6a3c'); }
    return { c: outlined(c), ax: 8, ay: 13 };
  });
}
function shrineSprite(f) {
  return Spr.get(`shrine:${f}`, () => {
    const [c, x] = makeCanvas(18, 34); const p = P(x);
    p(1, 28, 16, 6, '#7a766c'); p(1, 28, 16, 1, '#a9a59a');
    p(4, 4, 10, 25, '#9a96a8'); p(4, 4, 3, 25, '#bcb8ca'); p(12, 4, 2, 25, '#6e6a7e');
    p(6, 1, 6, 4, '#9a96a8'); p(7, 0, 4, 1, '#bcb8ca');
    const g = f ? '#ffd87a' : '#f0a840';
    p(8, 9, 2, 12, g); p(6, 12, 6, 2, g); p(7, 17, 4, 1, g);
    return { c: outlined(c), ax: 10, ay: 35 };
  });
}
function herbSprite(picked) {
  return Spr.get(`herb:${picked}`, () => {
    const [c, x] = makeCanvas(12, 12); const p = P(x);
    if (picked) { p(5, 8, 1, 4, '#4f8a46'); p(6, 9, 2, 1, '#63aa4c'); return { c: outlined(c, '#14261a'), ax: 7, ay: 13 }; }
    p(5, 4, 1, 8, '#3e7a3a'); p(2, 6, 1, 6, '#3e7a3a'); p(9, 5, 1, 7, '#3e7a3a');
    p(3, 8, 2, 1, '#63aa4c'); p(6, 7, 2, 1, '#63aa4c'); p(7, 10, 2, 1, '#63aa4c');
    p(4, 1, 3, 3, '#7ff0e0'); p(5, 2, 1, 1, '#ffffff'); p(1, 4, 3, 3, '#7ff0e0'); p(8, 2, 3, 3, '#7ff0e0'); p(9, 3, 1, 1, '#ffffff');
    return { c: outlined(c, '#14261a'), ax: 7, ay: 13 };
  });
}
function campfireSprite(f) {
  return Spr.get(`fire:${f}`, () => {
    const [c, x] = makeCanvas(14, 14); const p = P(x);
    p(1, 10, 12, 2, '#6e4a26'); p(3, 9, 8, 2, '#8a5a2c'); p(0, 11, 3, 2, '#6b6f7a'); p(11, 11, 3, 2, '#6b6f7a');
    p(4, f ? 3 : 4, 6, 6, '#f08a2a'); p(5, f ? 1 : 2, 3, 3, '#f2c440'); p(6, 5, 2, 4, '#fff2a8'); p(f ? 9 : 3, 2, 1, 2, '#f2c440');
    return { c: outlined(c), ax: 8, ay: 14 };
  });
}
function gravestoneSprite() {
  return Spr.get('grave', () => {
    const [c, x] = makeCanvas(12, 14); const p = P(x);
    p(1, 3, 10, 11, '#8a8577'); p(2, 1, 8, 2, '#8a8577'); p(1, 3, 2, 11, '#b8b3a6'); p(5, 5, 2, 6, '#5e5a50'); p(3, 7, 6, 2, '#5e5a50');
    return { c: outlined(c), ax: 7, ay: 15 };
  });
}

/* =========================================================
   ÍCONES (16x16) — itens e botões
   ========================================================= */
const ICON_DRAW = {
  espada_curta(p) { p(11, 1, 3, 3, '#dfe6ef'); p(9, 3, 3, 3, '#dfe6ef'); p(7, 5, 3, 3, '#dfe6ef'); p(12, 1, 2, 1, '#ffffff'); p(5, 7, 3, 3, '#dfe6ef'); p(3, 9, 5, 2, '#e3b445'); p(6, 7, 2, 5, '#e3b445'); p(2, 11, 3, 3, '#7a4e26'); p(1, 13, 2, 2, '#e3b445'); },
  espada_ferro(p) { p(12, 0, 3, 3, '#c9d4e4'); p(10, 2, 3, 3, '#c9d4e4'); p(8, 4, 3, 3, '#c9d4e4'); p(6, 6, 3, 3, '#c9d4e4'); p(13, 0, 2, 1, '#fff'); p(9, 5, 1, 1, '#7f8ca3'); p(3, 8, 6, 2, '#8f9bb0'); p(6, 6, 2, 6, '#8f9bb0'); p(2, 11, 3, 3, '#4a2f1a'); p(1, 13, 2, 2, '#8f9bb0'); },
  cajado_aprendiz(p) { p(3, 5, 2, 10, '#8a5a2c'); p(5, 3, 2, 3, '#8a5a2c'); p(7, 1, 6, 6, '#3fb8d8'); p(8, 2, 3, 3, '#a8f4ff'); p(9, 2, 1, 1, '#fff'); p(3, 14, 2, 1, '#5c3a1a'); },
  arco_cacador(p) { p(3, 1, 2, 2, '#9a6532'); p(5, 3, 2, 3, '#9a6532'); p(6, 6, 2, 4, '#9a6532'); p(5, 10, 2, 3, '#9a6532'); p(3, 13, 2, 2, '#9a6532'); p(3, 2, 1, 12, '#e8e2d0'); p(4, 7, 10, 1, '#d8d0b8'); p(13, 6, 2, 3, '#e05a4a'); },
  armadura_couro(p) { p(3, 3, 10, 11, '#9a6a3c'); p(1, 3, 3, 5, '#9a6a3c'); p(12, 3, 3, 5, '#9a6a3c'); p(6, 2, 4, 2, '#1a1222'); p(3, 9, 10, 1, '#5e3c1e'); p(7, 9, 2, 1, '#e3b445'); p(4, 4, 2, 4, '#b8844c'); },
  armadura_ferro(p) { p(3, 3, 10, 11, '#9aa6b8'); p(1, 3, 3, 5, '#7f8ca3'); p(12, 3, 3, 5, '#7f8ca3'); p(6, 2, 4, 2, '#1a1222'); p(4, 4, 2, 6, '#dfe6ef'); p(3, 10, 10, 1, '#5d6372'); p(7, 6, 2, 2, '#e3b445'); },
  capacete_couro(p) { p(3, 4, 10, 7, '#9a6a3c'); p(2, 9, 12, 2, '#7a5230'); p(4, 5, 3, 2, '#b8844c'); p(5, 11, 2, 3, '#7a5230'); p(9, 11, 2, 3, '#7a5230'); },
  capacete_ferro(p) { p(3, 3, 10, 8, '#9aa6b8'); p(2, 9, 12, 2, '#7f8ca3'); p(4, 4, 3, 3, '#dfe6ef'); p(7, 9, 2, 5, '#7f8ca3'); p(7, 1, 2, 2, '#e05a4a'); },
  elmo_guardiao(p) { p(3, 3, 10, 8, '#6ab8c8'); p(2, 9, 12, 2, '#3c7a8a'); p(4, 4, 3, 3, '#c8f4ff'); p(7, 9, 2, 5, '#3c7a8a'); p(6, 0, 4, 3, '#7ff6ff'); p(7, 1, 2, 1, '#fff'); },
  pocao(p) { p(6, 1, 4, 2, '#8a5a2c'); p(6, 3, 4, 2, '#c8d4e4'); p(4, 5, 8, 9, '#c8d4e4'); p(5, 7, 6, 6, '#e0383c'); p(5, 7, 2, 2, '#ff9a8a'); p(4, 14, 8, 1, '#7a8494'); },
  pocao_grande(p) { p(6, 0, 4, 2, '#8a5a2c'); p(6, 2, 4, 2, '#c8d4e4'); p(3, 4, 10, 11, '#c8d4e4'); p(4, 6, 8, 8, '#c0284a'); p(4, 6, 3, 2, '#ff9ab0'); p(3, 15, 10, 1, '#7a8494'); p(7, 9, 2, 3, '#ffd0d8'); },
  gosma(p) { p(3, 7, 10, 7, '#58c060'); p(5, 5, 6, 2, '#58c060'); p(4, 7, 3, 2, '#a8f0a0'); p(3, 13, 10, 1, '#2e7a3a'); },
  erva(p) { p(7, 6, 1, 9, '#3e7a3a'); p(4, 9, 1, 6, '#3e7a3a'); p(11, 8, 1, 7, '#3e7a3a'); p(6, 2, 4, 4, '#7ff0e0'); p(3, 5, 3, 3, '#7ff0e0'); p(10, 4, 3, 3, '#7ff0e0'); p(7, 3, 1, 1, '#fff'); },
  pele_lobo(p) { p(2, 4, 12, 9, '#8d93a1'); p(1, 6, 2, 5, '#8d93a1'); p(13, 6, 2, 5, '#8d93a1'); p(4, 6, 8, 2, '#c4c9d4'); p(3, 11, 10, 2, '#5d6372'); },
  presa_goblin(p) { p(5, 2, 4, 3, '#f0ead8'); p(6, 5, 4, 3, '#f0ead8'); p(8, 8, 3, 3, '#e0d8c0'); p(10, 11, 2, 3, '#c8bc98'); p(5, 2, 1, 2, '#ffffff'); },
  seda_aranha(p) { p(3, 3, 10, 10, '#e8e4f0'); p(5, 5, 6, 6, '#c8c0d8'); p(2, 7, 12, 1, '#ffffff'); p(7, 2, 1, 12, '#ffffff'); p(6, 6, 4, 4, '#f4f0ff'); },
  osso(p) { p(3, 3, 3, 3, '#f0ead8'); p(10, 10, 3, 3, '#f0ead8'); p(5, 5, 6, 6, '#e0d8c0'); p(6, 6, 4, 4, '#f0ead8'); p(2, 5, 2, 2, '#f0ead8'); p(12, 9, 2, 2, '#f0ead8'); },
  cristal(p) { p(6, 1, 4, 13, '#4fd1e8'); p(6, 1, 2, 13, '#d6fbff'); p(2, 6, 3, 8, '#2c8fb0'); p(11, 5, 3, 9, '#2c8fb0'); p(2, 14, 12, 1, '#3a3346'); },
  _hand(p) { p(5, 6, 7, 8, '#f2c39b'); p(5, 2, 2, 6, '#f2c39b'); p(7, 1, 2, 7, '#f2c39b'); p(9, 2, 2, 6, '#f2c39b'); p(11, 4, 2, 5, '#f2c39b'); p(3, 8, 2, 4, '#f2c39b'); p(6, 12, 6, 2, '#d99a73'); },
  _sword(p) { ICON_DRAW.espada_curta(p); },
  _bag(p) { p(3, 5, 10, 9, '#9a6a3c'); p(5, 2, 6, 4, '#7a5230'); p(6, 3, 4, 2, '#1a1222'); p(3, 8, 10, 2, '#7a5230'); p(7, 8, 2, 3, '#e3b445'); p(4, 6, 2, 6, '#b8844c'); },
  _scroll(p) { p(3, 2, 10, 12, '#ead9b0'); p(2, 1, 12, 2, '#c8a870'); p(2, 13, 12, 2, '#c8a870'); p(5, 5, 6, 1, '#7a5230'); p(5, 7, 6, 1, '#7a5230'); p(5, 9, 4, 1, '#7a5230'); },
  _gear(p) { p(5, 1, 6, 14, '#9aa6b8'); p(1, 5, 14, 6, '#9aa6b8'); p(3, 3, 10, 10, '#9aa6b8'); p(6, 6, 4, 4, '#1a1222'); p(4, 4, 3, 2, '#dfe6ef'); },
  _coin(p) { p(4, 3, 8, 10, '#f2c440'); p(3, 5, 10, 6, '#f2c440'); p(5, 4, 3, 2, '#fff3b0'); p(7, 6, 2, 4, '#b8862a'); },
};
function iconCanvas(id) {
  const asset = typeof ItemIcons !== 'undefined' && ItemIcons.get(id);   // ícone em imagem, se houver
  if (asset) return asset;
  return Spr.get(`icon:${id}`, () => {
    const [c, x] = makeCanvas(16, 16);
    const fn = ICON_DRAW[id] || ICON_DRAW._coin;
    fn(P(x));
    const o = outlined(c);
    const [c2, x2] = makeCanvas(16, 16); x2.drawImage(o, -1, -1, 18, 18); // mantém 16x16 com contorno
    return { c: c2, ax: 8, ay: 16 };
  }).c;
}
const iconURLCache = {};
function iconURL(id) {
  const assetUrl = typeof ItemIcons !== 'undefined' && ItemIcons.url(id);
  if (assetUrl) return assetUrl;
  if (!iconURLCache[id]) {
    const [c, x] = makeCanvas(32, 32); x.drawImage(iconCanvas(id), 0, 0, 32, 32);
    try { iconURLCache[id] = c.toDataURL(); } catch (e) { iconURLCache[id] = ''; }
  }
  return iconURLCache[id];
}
