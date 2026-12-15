/* =========================================================
   02b-flora.js — árvores, troncos e pedras inspirados na folha
   de referência enviada pelo jogador. Tudo desenhado em código,
   com folhagem em "bolhas" sombreadas e contorno escuro.
   ========================================================= */

/* paletas de folhagem: [sombra, base, luz, brilho] */
const LEAF_PALS = [
  ['#1b4f3a', '#24704f', '#2f8f60', '#55b277'],   // 0 floresta (verde-azulado)
  ['#22562e', '#2f7a3a', '#43994a', '#71bf62'],   // 1 arredores (verde vivo)
  ['#3b5e24', '#557f30', '#719d3c', '#a3c45c'],   // 2 campos (verde-oliva)
  ['#5a3a1e', '#8a5a24', '#b87a30', '#e0a848'],   // 3 outono
  ['#0f3a35', '#16524a', '#1f6e60', '#3d9a80'],   // 4 mata profunda
  ['#6f8fa8', '#a9c4d6', '#d8e8f2', '#ffffff'],   // 5 neve
];
const BARK = ['#3a2516', '#5c3b23', '#7b5233', '#9a6c45'];
const DRYWOOD = ['#3e2a1e', '#5e4130', '#7d5a44', '#9b785e'];
const STONE_PAL = ['#454d5b', '#66707f', '#8a94a2', '#b3bcc7'];

/* desenha "bolhas" sombreadas (folhas ou pedras). Cada item: [cx, cy, rx, ry?] */
function blobs(x, list, pal, seed = 1, noise = 0.22) {
  const items = list.slice().sort((a, b) => a[1] - b[1]);
  for (const it of items) {
    const [cx, cy, rx, ry = rx] = it;
    for (let Y = Math.floor(cy - ry); Y <= Math.ceil(cy + ry); Y++) {
      for (let X = Math.floor(cx - rx); X <= Math.ceil(cx + rx); X++) {
        const nx = (X + .5 - cx) / rx, ny = (Y + .5 - cy) / ry, d = nx * nx + ny * ny;
        if (d > 1) continue;
        const l = -(nx * 0.6 + ny * 0.8) + (hash2(X, Y, seed) - .5) * noise;
        let col;
        if (d > 0.7 && (ny > 0.15 || nx > 0.4)) col = pal[0];
        else if (l > 0.62) col = pal[3];
        else if (l > 0.02) col = pal[2];
        else if (l > -0.6) col = pal[1];
        else col = pal[0];
        x.fillStyle = col; x.fillRect(X, Y, 1, 1);
      }
    }
  }
}
/* galho/tronco com largura que afina (w0 → w1) */
function limb(x, x0, y0, x1, y1, w0, w1 = w0, pal = BARK) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) + 1;
  const vert = Math.abs(dy) >= Math.abs(dx);
  for (let i = 0; i <= n; i++) {
    const t = i / n, cx = x0 + dx * t, cy = y0 + dy * t;
    const w = Math.max(1, Math.round(w0 + (w1 - w0) * t));
    for (let k = 0; k < w; k++) {
      const col = w === 1 ? pal[1] : k === 0 ? pal[2] : k === w - 1 ? pal[0] : (k === 1 && w > 3 ? pal[3] : pal[1]);
      x.fillStyle = col;
      if (vert) x.fillRect(Math.round(cx - w / 2) + k, Math.round(cy), 1, 1);
      else x.fillRect(Math.round(cx), Math.round(cy - w / 2) + k, 1, 1);
    }
  }
}
/* tufinho de grama na base */
function tuft(x, cx, y, w = 10) {
  const p = P(x);
  for (let i = 0; i < w; i += 2) {
    const h = 1 + ((hash2(i, cx, 5) * 3) | 0), X = cx - w / 2 + i;
    p(X, y - h + 1, 1, h, i % 4 ? '#3f9a4c' : '#2c7a3c');
  }
}
/* raízes abertas na base de um tronco */
function roots(x, cx, y, spread, pal = BARK) {
  const p = P(x);
  p(cx - spread, y, spread * 2 + 1, 1, pal[1]);
  p(cx - spread, y, 1, 1, pal[2]); p(cx + spread, y, 1, 1, pal[0]);
  p(cx - spread + 1, y - 1, spread * 2 - 1, 1, pal[1]);
}

/* cada desenho recebe o contexto e a paleta de folhas; devolve [largura, altura, pé-x] */
const FLORA = {
  /* --- árvores com folhas --- */
  round: { w: 34, h: 38, ax: 17, draw(x, L) {
    limb(x, 17, 37, 17, 22, 4, 3); roots(x, 17, 37, 3);
    limb(x, 17, 26, 11, 20, 2, 1); limb(x, 17, 25, 23, 19, 2, 1);
    blobs(x, [[17, 8, 7], [10, 12, 6.5], [24, 12, 6.5], [6, 19, 5.5], [17, 16, 8], [28, 19, 5.5], [11, 23, 6], [23, 23, 6]], L, 11);
    tuft(x, 17, 37, 14);
  } },
  cone: { w: 32, h: 40, ax: 16, draw(x, L) {
    limb(x, 16, 39, 16, 28, 4, 3); roots(x, 16, 39, 3);
    blobs(x, [[16, 6, 5], [12, 11, 5], [20, 11, 5], [9, 17, 5.5], [16, 16, 6], [23, 17, 5.5], [7, 25, 5.5], [13, 24, 6], [20, 24, 6], [26, 25, 5]], L, 12);
    tuft(x, 16, 39, 12);
  } },
  wide: { w: 44, h: 40, ax: 22, draw(x, L) {
    limb(x, 22, 39, 17, 24, 5, 4); limb(x, 19, 30, 31, 22, 3, 2); limb(x, 17, 26, 9, 30, 2, 1);
    roots(x, 22, 39, 4);
    blobs(x, [[14, 8, 7], [24, 6, 7], [33, 10, 6.5], [8, 14, 6], [19, 14, 8], [31, 17, 7], [38, 19, 5], [12, 21, 6], [25, 21, 6], [6, 30, 5], [11, 31, 4]], L, 13);
    tuft(x, 22, 39, 16);
  } },
  slender: { w: 30, h: 42, ax: 15, draw(x, L) {
    limb(x, 15, 41, 15, 14, 3, 2); limb(x, 15, 30, 8, 23, 2, 1); limb(x, 15, 24, 23, 17, 2, 1); limb(x, 15, 34, 21, 29, 1, 1);
    roots(x, 15, 41, 2);
    blobs(x, [[15, 7, 6], [8, 11, 5], [22, 10, 5], [7, 21, 5], [23, 17, 5.5], [14, 15, 4.5], [21, 27, 4]], L, 14);
    tuft(x, 15, 41, 10);
  } },
  tall: { w: 32, h: 44, ax: 16, draw(x, L) {
    limb(x, 16, 43, 16, 16, 3, 2); limb(x, 16, 20, 9, 14, 2, 1); limb(x, 16, 19, 23, 13, 2, 1);
    roots(x, 16, 43, 2);
    blobs(x, [[16, 6, 6], [9, 9, 5.5], [23, 9, 5.5], [5, 14, 4.5], [16, 12, 6], [27, 14, 4.5], [11, 15, 5], [21, 15, 5]], L, 15);
    tuft(x, 16, 43, 10);
  } },
  column: { w: 26, h: 46, ax: 13, draw(x, L) {
    limb(x, 13, 45, 13, 36, 3, 3); roots(x, 13, 45, 2);
    blobs(x, [[13, 6, 5.5], [9, 11, 5], [17, 11, 5], [13, 15, 5.5], [8, 20, 5], [18, 20, 5], [13, 24, 5.5], [8, 29, 5], [18, 29, 5], [13, 33, 5], [10, 36, 3.5], [16, 36, 3.5]], L, 16);
    tuft(x, 13, 45, 10);
  } },
  acacia: { w: 30, h: 30, ax: 15, draw(x, L) {
    limb(x, 15, 29, 15, 17, 3, 2); limb(x, 15, 18, 9, 12, 2, 1); limb(x, 15, 18, 21, 11, 2, 1);
    roots(x, 15, 29, 2);
    blobs(x, [[10, 8, 5, 4], [18, 6, 6, 4.5], [24, 9, 4.5, 3.5], [6, 11, 4, 3], [14, 11, 5, 3.5], [21, 12, 4.5, 3]], L, 17);
    tuft(x, 15, 29, 10);
  } },
  layered: { w: 36, h: 36, ax: 17, draw(x, L) {
    limb(x, 17, 35, 17, 7, 4, 2); roots(x, 17, 35, 3);
    limb(x, 17, 26, 7, 22, 2, 1); limb(x, 17, 20, 28, 16, 2, 1); limb(x, 17, 14, 9, 11, 2, 1); limb(x, 17, 28, 27, 26, 1, 1);
    blobs(x, [[18, 5, 7, 4], [9, 11, 6, 3.5], [27, 15, 7, 4], [16, 15, 4, 3], [7, 21, 7, 4], [27, 25, 6, 3]], L, 18, 0.15);
    tuft(x, 17, 35, 14);
  } },

  /* --- árvores secas --- */
  barePole: { w: 18, h: 44, ax: 9, dry: true, draw(x) {
    limb(x, 9, 43, 9, 3, 3, 1, DRYWOOD); roots(x, 9, 43, 2, DRYWOOD);
    for (const [y0, x1, y1] of [[9, 4, 6], [13, 14, 10], [19, 4, 17], [24, 15, 21], [30, 5, 28], [35, 13, 33]]) limb(x, 9, y0, x1, y1, 1, 1, DRYWOOD);
    limb(x, 9, 4, 6, 1, 1, 1, DRYWOOD); limb(x, 9, 6, 12, 2, 1, 1, DRYWOOD);
  } },
  bareFork: { w: 26, h: 40, ax: 13, dry: true, draw(x) {
    limb(x, 13, 39, 12, 20, 5, 3, DRYWOOD); roots(x, 13, 39, 4, DRYWOOD);
    limb(x, 12, 20, 6, 8, 3, 1, DRYWOOD); limb(x, 6, 8, 4, 1, 1, 1, DRYWOOD);
    limb(x, 12, 20, 18, 6, 3, 1, DRYWOOD); limb(x, 18, 6, 21, 0, 1, 1, DRYWOOD);
    limb(x, 15, 13, 23, 9, 1, 1, DRYWOOD); limb(x, 8, 13, 2, 11, 1, 1, DRYWOOD);
  } },
  bareBig: { w: 40, h: 38, ax: 21, dry: true, draw(x) {
    limb(x, 21, 37, 21, 22, 5, 3, DRYWOOD); roots(x, 21, 37, 4, DRYWOOD);
    limb(x, 21, 23, 10, 12, 3, 1, DRYWOOD); limb(x, 10, 12, 3, 7, 1, 1, DRYWOOD); limb(x, 10, 12, 9, 3, 1, 1, DRYWOOD);
    limb(x, 21, 23, 30, 10, 3, 1, DRYWOOD); limb(x, 30, 10, 36, 2, 1, 1, DRYWOOD); limb(x, 30, 10, 38, 13, 1, 1, DRYWOOD);
    limb(x, 17, 18, 15, 6, 1, 1, DRYWOOD); limb(x, 26, 16, 25, 4, 1, 1, DRYWOOD); limb(x, 34, 5, 37, 6, 1, 1, DRYWOOD);
  } },
  twisted: { w: 34, h: 38, ax: 17, dry: true, draw(x) {
    limb(x, 17, 37, 14, 27, 7, 6, BARK); limb(x, 14, 27, 18, 18, 6, 4, BARK); roots(x, 17, 37, 6, BARK);
    limb(x, 18, 18, 8, 8, 3, 1, BARK); limb(x, 8, 8, 4, 2, 1, 1, BARK); limb(x, 8, 8, 2, 10, 1, 1, BARK);
    limb(x, 18, 18, 26, 6, 3, 1, BARK); limb(x, 26, 6, 24, 1, 1, 1, BARK); limb(x, 26, 6, 31, 3, 1, 1, BARK);
    limb(x, 21, 13, 32, 15, 1, 1, BARK);
  } },
  deadShrub: { w: 22, h: 22, ax: 11, dry: true, draw(x) {
    for (const [tx, ty, w] of [[2, 5, 1], [5, 1, 2], [8, 6, 1], [11, 0, 2], [14, 4, 2], [17, 1, 1], [20, 6, 1]]) limb(x, 11, 21, tx, ty, 2, w, DRYWOOD);
    limb(x, 6, 10, 3, 8, 1, 1, DRYWOOD); limb(x, 15, 9, 18, 7, 1, 1, DRYWOOD);
    tuft(x, 11, 21, 14);
  } },
  sticks: { w: 20, h: 18, ax: 10, dry: true, draw(x) {
    limb(x, 6, 17, 4, 6, 2, 1, DRYWOOD); limb(x, 4, 6, 7, 1, 1, 1, DRYWOOD);
    limb(x, 14, 17, 15, 3, 2, 1, DRYWOOD); limb(x, 15, 8, 18, 5, 1, 1, DRYWOOD);
    tuft(x, 10, 17, 14);
  } },
  stump: { w: 18, h: 16, ax: 9, dry: true, draw(x) {
    const p = P(x);
    p(4, 4, 10, 11, DRYWOOD[1]); p(4, 4, 2, 11, DRYWOOD[2]); p(12, 4, 2, 11, DRYWOOD[0]); p(7, 6, 1, 7, DRYWOOD[0]);
    p(4, 2, 2, 2, DRYWOOD[2]); p(7, 1, 2, 3, DRYWOOD[1]); p(10, 3, 2, 1, DRYWOOD[1]); p(12, 0, 2, 4, DRYWOOD[1]);
    roots(x, 9, 15, 6, DRYWOOD); p(1, 14, 2, 1, DRYWOOD[1]); p(15, 14, 2, 1, DRYWOOD[0]);
  } },
  log: { w: 30, h: 12, ax: 15, dry: true, draw(x) {
    const p = P(x);
    p(3, 3, 22, 8, DRYWOOD[1]); p(3, 3, 22, 2, DRYWOOD[2]); p(3, 9, 22, 2, DRYWOOD[0]);
    p(1, 4, 2, 6, DRYWOOD[1]); p(0, 5, 1, 3, DRYWOOD[0]); p(2, 3, 1, 1, DRYWOOD[2]);    // ponta quebrada
    p(25, 3, 4, 8, '#b08a62'); p(26, 4, 2, 6, '#c9a57a'); p(26, 6, 2, 2, '#8a6648');    // anéis
    p(10, 5, 6, 1, DRYWOOD[0]); p(17, 7, 5, 1, DRYWOOD[0]);
    limb(x, 13, 3, 11, 0, 1, 1, DRYWOOD);
    p(6, 2, 3, 1, '#3f9a4c'); p(19, 10, 3, 1, '#3f9a4c');
  } },
};
const FLORA_DRY = Object.keys(FLORA).filter(k => FLORA[k].dry);

function floraSprite(name, pal = 0) {
  return Spr.get(`fl:${name}:${pal}`, () => {
    const def = FLORA[name] || FLORA.round;
    const [c, x] = makeCanvas(def.w, def.h);
    def.draw(x, LEAF_PALS[pal % LEAF_PALS.length]);
    return { c: outlined(c, def.dry ? '#1a1222' : '#10221a'), ax: def.ax + 1, ay: def.h + 1 };
  });
}

/* 9 formatos de pedra, como na fileira do meio da referência */
const STONES = [
  { w: 20, h: 16, b: [[5, 11, 4.5, 4], [11, 7, 3.5, 7], [15, 12, 4, 3.5]] },        // 0 pedra alta
  { w: 16, h: 11, b: [[5, 6, 4.5, 4], [11, 7, 4, 3.5]] },                        // 1 dupla
  { w: 22, h: 14, b: [[7, 8, 6.5, 5], [15, 9, 6, 4.5]] },                        // 2 grande achatada
  { w: 16, h: 12, b: [[8, 7, 7, 4.8]] },                                        // 3 média
  { w: 24, h: 13, b: [[6, 8, 5, 4], [13, 6, 5.5, 5.5], [19, 8, 4.5, 4]] },        // 4 comprida
  { w: 9, h: 8, b: [[4.5, 4.5, 3.8, 3.4]] },                                    // 5 seixo
  { w: 11, h: 10, b: [[5.5, 5.5, 4.8, 4.5]] },                                  // 6 redonda
  { w: 8, h: 8, b: [[4, 4.5, 3.4, 3.2]] },                                      // 7 pequena
  { w: 26, h: 17, b: [[8, 9, 7.5, 7], [18, 8, 7.5, 7.5], [13, 12, 8, 4.5]] },     // 8 rochedo
];
function stoneSprite(v) {
  return Spr.get(`stone:${v}`, () => {
    const def = STONES[v % STONES.length];
    const [c, x] = makeCanvas(def.w, def.h);
    blobs(x, def.b, STONE_PAL, 40 + v, 0.12);
    if (def.w > 15) { x.fillStyle = STONE_PAL[0]; x.fillRect(Math.round(def.w * .55), Math.round(def.h * .35), 1, 3); }
    return { c: outlined(c), ax: Math.round(def.w / 2) + 1, ay: def.h + 1 };
  });
}
