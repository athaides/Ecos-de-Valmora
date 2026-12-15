/* =========================================================
   03c-bosque.js — Bosque do Orvalho (região 19).
   Floresta calma criada no mar a sudoeste, ligada à Floresta
   Musgosa por uma trilha. Tem um riacho que deságua num lago,
   uma clareira de flores, a cabana da herbalista Ondina, um
   círculo de pedras com um baú e slimes fracos nas bordas.
   Área de x 0..35, y 96..137 (antes era mar).
   ========================================================= */

const BOSQUE = { x0: 0, x1: 35, y0: 96, y1: 137, REGION: 19 };

const Bosque = {
  mask: null,          // 1 = terra do bosque
  inside(x, y) { return !!(this.mask && inMap(x, y) && this.mask[gi(x, y)]); },

  /* ---------- chão: terra, clareiras, riacho, lago e trilhas ---------- */
  ground({ disk, line }) {
    const m = this.mask = new Uint8Array(MW * MH);
    // contorno irregular da península (o topo encosta na Floresta Musgosa)
    for (let y = BOSQUE.y0; y <= BOSQUE.y1; y++) for (let x = BOSQUE.x0; x <= BOSQUE.x1; x++) {
      const nx = (x - 17.5) / 17.5, ny = (y - 112) / 24;
      const wob = (hash2(x >> 1, y >> 1, 91) - 0.5) * 0.22 + (hash2(x, y, 92) - 0.5) * 0.08;
      const top = y <= 101 && x >= 1 && x <= 34;
      if (top || nx * nx + ny * ny + wob < 1) { m[gi(x, y)] = 1; setG(x, y, GT.FOREST); }
    }
    const land = (x, y) => this.inside(x, y);
    const paint = (cx, cy, r, t, rough = 0.6) => {
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        if (!land(x, y)) continue;
        const d = Math.hypot(x - cx, y - cy) + (hash2(x, y, 93) - .5) * rough * 2;
        if (d <= r) setG(x, y, typeof t === 'function' ? t(x, y) : t);
      }
    };
    const grassy = (x, y) => hash2(x, y, 94) > 0.7 ? GT.GRASS2 : GT.GRASS;
    // clareiras
    paint(16, 99, 3, grassy);                                                // entrada
    paint(8, 108, 4.2, (x, y) => hash2(x, y, 95) > 0.45 ? GT.FLOWERS : GT.GRASS);   // clareira das flores
    paint(20, 120, 8, grassy, 0.9);                                         // em volta do lago
    paint(28, 107, 4.6, grassy);                                            // cabana
    paint(9, 128, 3.6, GT.GRASS2);                                          // círculo de pedras
    // lago e riacho (o riacho sai do lago e corre para o mar a oeste)
    paint(20, 121, 3.6, GT.WATER, 0.4);
    const stream = [[17, 119], [13, 116], [8, 117], [3, 115], [-1, 116]];
    for (let i = 0; i < stream.length - 1; i++) line([stream[i], stream[i + 1]], 0.9, GT.WATER);
    // margens de areia
    for (let y = BOSQUE.y0; y <= BOSQUE.y1; y++) for (let x = BOSQUE.x0; x <= BOSQUE.x1 + 1; x++) {
      if (!land(x, y) || G(x, y) === GT.WATER) continue;
      let near = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (G(x + dx, y + dy) === GT.WATER) near = true;
      if (near && (G(x, y) !== GT.FOREST || hash2(x, y, 96) > 0.35)) setG(x, y, GT.SAND);
    }
    // trilhas: vem da clareira da Floresta Musgosa e se divide no bosque
    const trail = pts => line(pts, 0.75, GT.PATH, t => t !== GT.WATER);
    trail([[14, 84], [15, 90], [16, 96], [17, 103], [19, 110], [24, 114], [27, 110], [28, 109]]);
    trail([[17, 103], [12, 106], [9, 107]]);
    trail([[19, 110], [14, 113], [12, 118], [10, 125]]);
    trail([[24, 114], [26, 118], [26, 124]]);
    // ponte de madeira onde a trilha cruza o riacho
    line([[14, 113], [12, 118], [10, 125]], 1.2, GT.BRIDGE, t => t === GT.WATER);
  },

  region(x, y) { return this.inside(x, y) ? BOSQUE.REGION : null; },

  /* ---------- objetos (antes das árvores, para reservar o espaço) ---------- */
  objects({ addDecor, free, reserve, sign, chest, fig, clearings, occupied }) {
    const W = World;
    // as clareiras não recebem árvores
    clearings.push([16, 99, 3], [8, 108, 4.2], [20, 120, 8], [28, 107, 4.6], [9, 128, 3.6]);
    // cabana da herbalista
    const hx = 29, hy = 106, t = [];
    for (let dy = -2; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) t.push([hx + dx, hy + dy]);
    addDecor('house', hx, hy, { roof: '#5f8a4a', tiles: t }); reserve(hx - 2, hy - 4, hx + 2, hy);
    fig('leitor', 26, 108);
    if (free(31, 108)) addDecor('lamp', 31, 108);
    if (free(25, 105)) addDecor('bush', 25, 105, { v: 1 });
    if (free(32, 104)) addDecor('bush', 32, 104, { v: 2 });
    // fogueira perto do lago
    if (free(24, 117)) addDecor('fire', 24, 117);
    // círculo de pedras com um baú no meio
    for (let a = 0; a < 7; a++) {
      const ang = a / 7 * Math.PI * 2 + 0.4, x = Math.round(9 + Math.cos(ang) * 2.8), y = Math.round(128 + Math.sin(ang) * 2.4);
      if (free(x, y) && G(x, y) !== GT.PATH) addDecor('stone', x, y, { v: 6 + (a % 3) });
    }
    chest('c_bosque', 9, 128, { gold: 35, items: [['pocao', 2], ['pergaminho', 1]] });
    // arbustos floridos na clareira das flores
    for (const [x, y] of [[5, 106], [11, 110], [6, 111]]) if (free(x, y)) addDecor('bush', x, y, { v: 2 });
    // ervas-de-orvalho
    for (const [x, y] of [[6, 105], [10, 106], [7, 110], [15, 122], [24, 125], [17, 126], [30, 112], [4, 120], [12, 131], [27, 100]]) {
      if (!free(x, y) || G(x, y) === GT.WATER || G(x, y) === GT.PATH) continue;
      W.nodes.push({ kind: 'herb', x: x * T + 8, y: y * T + 13, item: 'erva', ready: true, timer: 0 }); occupied[gi(x, y)] = 1;
    }
    // placas
    sign(18, 97, 'Sul: Bosque do Orvalho. Um lugar calmo, com um lago, um riacho e a cabana da herbalista Ondina. Só alguns slimes nas bordas.');
    sign(23, 115, 'Lago do Orvalho. Nas manhãs de neblina a água brilha de leve, como as ervas que crescem por aqui.');
    sign(12, 124, 'Círculo de pedras. Ninguém sabe quem as colocou aqui.');
  },

  /* ---------- monstros fracos nas bordas ---------- */
  spawns(sp) {
    [[5, 101], [31, 101], [33, 117], [4, 122], [16, 133]].forEach(([x, y]) => sp('slime', x, y, BOSQUE.REGION));
    [[24, 131], [3, 128]].forEach(([x, y]) => sp('slime_azul', x, y, BOSQUE.REGION));
  },
};
