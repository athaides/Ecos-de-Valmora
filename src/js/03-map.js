/* =========================================================
   03-map.js — geração do mundo (determinística), desenho dos
   tiles, colisão, regiões e busca de caminho (A*).
   ========================================================= */

const GT = { GRASS: 0, GRASS2: 1, FOREST: 2, PATH: 3, WATER: 4, SAND: 5, BRIDGE: 6, PLAZA: 7, STONE: 8, CAVE: 9, ROCK: 10, RUINWALL: 11, FLOWERS: 12, DIRT: 13, ISLAND: 14,
  SNOW: 15, ICE: 16, SWAMP: 17, MUD: 18, REDROCK: 19, REDSAND: 20, HEDGE: 21, WALL: 22, FARM: 23, FLOOR: 24, INWALL: 25 };
const SOLID_GT = new Set([GT.WATER, GT.ROCK, GT.RUINWALL, GT.REDROCK, GT.HEDGE, GT.WALL, GT.INWALL]);
const REGIONS = [
  { name: 'Vila Alvorada', sub: 'Zona segura', safe: true },
  { name: 'Arredores da Vila', sub: 'Nível 1' },
  { name: 'Floresta Musgosa', sub: 'Níveis 1 a 3' },
  { name: 'Campos Dourados', sub: 'Níveis 3 a 6' },
  { name: 'Caverna Sussurrante', sub: 'Níveis 7 a 9' },
  { name: 'Ruínas de Ossário', sub: 'Níveis 9 a 12 · Chefe' },
  { name: 'Praia Esmeralda', sub: 'Níveis 5 a 7' },
  { name: 'Bosque Esmeralda', sub: 'Níveis 6 a 8' },
  { name: 'Planalto de Pedra', sub: 'Níveis 8 e 9' },
  { name: 'Acampamento Bandido', sub: 'Níveis 10 a 12 · Chefe' },
  { name: 'Cais do Sul', sub: 'Caminho para a Ilha Esmeralda' },
  { name: 'Estrada da Costa', sub: 'Caminho para o leste · Nível 10+' },
  { name: 'Mata Profunda', sub: 'Níveis 12 a 14' },
  { name: 'Cidadela de Aurélia', sub: 'Zona segura', safe: true },
  { name: 'Jardins do Castelo', sub: 'Zona segura', safe: true },
  { name: 'Desfiladeiro Rubro', sub: 'Níveis 13 a 15 · Chefe' },
  { name: 'Pântano Sombrio', sub: 'Níveis 15 a 17 · Chefe' },
  { name: 'Lago Gélido', sub: 'Níveis 17 a 20 · Chefe' },
  { name: 'Campos de Aurélia', sub: 'Níveis 11 e 12' },
  { name: 'Bosque do Orvalho', sub: 'Níveis 1 a 3 · Área tranquila' },
  { name: 'Cabana da Ondina', sub: 'Dentro de casa', safe: true },
  { name: 'Casa da Vila', sub: 'Dentro de casa', safe: true },
  { name: 'Casa da Cidadela', sub: 'Dentro de casa', safe: true },
];
const isSafeRegion = r => !!(REGIONS[r] && REGIONS[r].safe);
const VILLAGE = { x0: 49, y0: 57, x1: 79, y1: 82 };

const World = {
  ground: new Uint8Array(MW * MH),
  solid: new Uint8Array(MW * MH),
  region: new Uint8Array(MW * MH),
  decor: [],          // objetos altos (ordenados por profundidade junto com entidades)
  nodes: [],          // pontos coletáveis/interativos (ervas, cristais, baús, placas)
  spawns: [],         // pontos de monstros
  npcSpots: {},       // posições dos NPCs
  respawn: { x: 64, y: 73 },
  groundCanvas: null,
  miniCanvas: null,
  waterTiles: [],
};

const gi = (x, y) => y * MW + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
function G(x, y) { return inMap(x, y) ? World.ground[gi(x, y)] : GT.ROCK; }
function setG(x, y, t) { if (inMap(x, y)) World.ground[gi(x, y)] = t; }
function isSolidTile(x, y) { return !inMap(x, y) || World.solid[gi(x, y)] === 1; }
function regionAt(px, py) { const x = Math.floor(px / T), y = Math.floor(py / T); return inMap(x, y) ? World.region[gi(x, y)] : 1; }

/* ---------------- geração ---------------- */
function generateWorld() {
  const rnd = mulberry32(20261029);
  const W = World;
  W.ground.fill(GT.GRASS); W.solid.fill(0); W.decor = []; W.chao = []; W.nodes = []; W.spawns = []; W.waterTiles = [];
  const occupied = new Uint8Array(MW * MH); // tiles já com objeto

  // grama variada
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const n = hash2(x >> 2, y >> 2, 1) * 0.6 + hash2(x, y, 2) * 0.4;
    if (n > 0.62) setG(x, y, GT.GRASS2);
  }

  // ---- zona rochosa a leste (caverna + ruínas) ----
  for (let y = 0; y < MH; y++) for (let x = 90; x < LESTE_X0; x++) {
    const edge = 90 + Math.round(hash2(0, y, 3) * 1.5);
    if (x >= edge) setG(x, y, GT.ROCK);
  }
  const disk = (cx, cy, r, t, rough = 0.6) => {
    for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++) for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) {
      const d = Math.hypot(x - cx, y - cy) + (hash2(x, y, 9) - .5) * rough * 2;
      if (d <= r) setG(x, y, t);
    }
  };
  const segDist = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };
  const line = (pts, r, t, onlyIf = null) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      for (let y = Math.floor(Math.min(ay, by) - r - 1); y <= Math.max(ay, by) + r + 1; y++)
        for (let x = Math.floor(Math.min(ax, bx) - r - 1); x <= Math.max(ax, bx) + r + 1; x++) {
          if (!inMap(x, y)) continue;
          if (segDist(x, y, ax, ay, bx, by) <= r && (!onlyIf || onlyIf(G(x, y)))) setG(x, y, t);
        }
    }
  };

  // ---- caverna: salões ligados por túneis ----
  const rooms = { r1: [98, 70, 5], r2: [111, 79, 6], r3: [115, 64, 5], r4: [102, 87, 4], r5: [107, 53, 4] };
  Object.values(rooms).forEach(([x, y, r]) => disk(x, y, r, GT.CAVE, 0.8));
  line([[88, 70], [98, 70]], 1.4, GT.CAVE);
  line([[98, 70], [104, 75], [111, 79]], 1.3, GT.CAVE);
  line([[98, 70], [106, 66], [115, 64]], 1.3, GT.CAVE);
  line([[111, 79], [106, 84], [102, 87]], 1.2, GT.CAVE);
  line([[115, 64], [112, 58], [107, 53]], 1.3, GT.CAVE);
  line([[107, 53], [107, 44]], 1.3, GT.CAVE);

  // ---- ruínas: platô de pedra ao nordeste ----
  for (let y = 3; y < 46; y++) for (let x = 93; x < LESTE_X0 - 3; x++) {
    const nx = (x - 109) / 15.5, ny = (y - 24) / 21.5;
    const d = nx * nx + ny * ny + (hash2(x, y, 21) - .5) * 0.18;
    if (d < 1) setG(x, y, hash2(x >> 1, y >> 1, 22) > 0.72 ? GT.GRASS2 : GT.STONE);
  }
  // avenida e arena do chefe
  line([[107, 44], [108, 30], [109, 20]], 1.6, GT.STONE);
  disk(109, 13, 7, GT.STONE, 0.3);
  // muros quebrados
  const wall = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (hash2(x, y, 30) > 0.22) setG(x, y, GT.RUINWALL); };
  wall(97, 30, 103, 30); wall(97, 30, 97, 36); wall(114, 28, 121, 28); wall(121, 28, 121, 35);
  wall(99, 18, 101, 18); wall(117, 17, 120, 17); wall(98, 8, 102, 8);

  // ---- mar ao sul, praia e caminho até o cais ----
  for (let y = 96; y < MH; y++) for (let x = 0; x < MW; x++) setG(x, y, GT.WATER);
  for (let y = 92; y < 96; y++) for (let x = 48; x < 82; x++) {
    const edge = Math.abs(x - 65) + (95 - y) * 3 + hash2(x, y, 70) * 3;
    if (edge < 19 && G(x, y) !== GT.ROCK) setG(x, y, GT.SAND);
  }

  // ---- Estrada da Costa: faixa de areia entre o paredão e o mar, até as terras do leste ----
  for (let x = 80; x < LESTE_X0 + 2; x++) for (let y = 93; y < 96; y++) if (G(x, y) === GT.ROCK || x >= 82) setG(x, y, GT.SAND);

  // ---- rio ----
  const riverY = x => 51 + Math.round(1.6 * Math.sin(x / 6.2) + 0.7 * Math.sin(x / 2.9));
  for (let x = 0; x < 91; x++) {
    const c = riverY(x);
    for (let y = c - 1; y <= c + 1; y++) setG(x, y, GT.WATER);
    for (const y of [c - 2, c + 2]) if (G(x, y) !== GT.ROCK && G(x, y) !== GT.WATER) setG(x, y, GT.SAND);
  }
  // lago ao sul da vila
  disk(78, 89, 3.2, GT.WATER, 0.5);
  for (let y = 84; y < 95; y++) for (let x = 72; x < 85; x++) if (G(x, y) !== GT.WATER) {
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (G(x + dx, y + dy) === GT.WATER) near = true;
    if (near) setG(x, y, GT.SAND);
  }

  // ---- floresta (chão escuro) ----
  for (let y = 54; y < MH; y++) for (let x = 0; x < 49; x++) if (G(x, y) === GT.GRASS || G(x, y) === GT.GRASS2) setG(x, y, GT.FOREST);
  for (let y = 54; y < MH; y++) for (let x = 49; x < 90; x++) {
    if (y > 82 && (G(x, y) === GT.GRASS || G(x, y) === GT.GRASS2) && hash2(x, y, 40) > 0.55) setG(x, y, GT.FOREST);
  }

  // ---- caminhos ----
  const isLand = t => t !== GT.WATER && t !== GT.ROCK && t !== GT.RUINWALL && t !== GT.CAVE && t !== GT.STONE;
  const path = pts => line(pts, 1.05, GT.PATH, isLand);
  path([[50, 70], [38, 70], [36, 63], [24, 62], [16, 64]]);
  path([[38, 70], [32, 78], [20, 84], [14, 84]]);
  path([[24, 62], [21, 57]]); path([[21, 47], [21, 44], [30, 36], [40, 26]]);
  path([[64, 64], [64, 56]]); path([[64, 47], [64, 44], [62, 36], [52, 28], [42, 23]]);
  path([[62, 36], [72, 30], [82, 22]]);
  path([[70, 70], [88, 70]]);
  path([[64, 75], [64, 86], [70, 88]]);
  path([[64, 86], [64, 92]]);
  // pontes
  for (const bx of [20, 21, 22, 63, 64, 65]) for (let y = 44; y < 58; y++) {
    const t = G(bx, y);
    if (t === GT.WATER || t === GT.SAND) setG(bx, y, GT.BRIDGE);
  }
  // acampamento goblin
  disk(40, 22, 5.5, GT.DIRT, 0.9);

  // ---- Bosque do Orvalho (sudoeste, onde era mar) ----
  Bosque.ground({ disk, line });
  // ---- cômodos das casas (área reservada a sudeste) ----
  Casas.ground();

  // ---- vila ----
  for (let y = VILLAGE.y0 + 1; y < VILLAGE.y1; y++) for (let x = VILLAGE.x0 + 1; x < VILLAGE.x1; x++) {
    const t = G(x, y);
    if (t === GT.FOREST) setG(x, y, GT.GRASS);
  }
  disk(64, 69, 4.6, GT.PLAZA, 0.2);
  line([[64, 60], [64, 64]], 1, GT.PLAZA); line([[54, 70], [74, 70]], 1, GT.PLAZA);

  // ---- terras do leste (cidadela, castelo, desfiladeiro, mata, pântano e lago gélido) ----
  Leste.ground({ disk, line, segDist });
  line([[70, 93], [84, 94], [LESTE_X0 + 1, 94]], 0.7, GT.PATH);

  // flores
  for (let y = 0; y < MH; y++) for (let x = 0; x < 90; x++) {
    const t = G(x, y);
    if ((t === GT.GRASS || t === GT.GRASS2) && hash2(x, y, 50) > (y < 48 ? 0.86 : 0.93)) setG(x, y, GT.FLOWERS);
  }

  // ---- solidez do chão ----
  for (let i = 0; i < MW * MH; i++) W.solid[i] = SOLID_GT.has(W.ground[i]) ? 1 : 0;

  // ---- Ilha Esmeralda (importada do Tiled) e o cais ----
  const hasIsland = typeof ILHA !== 'undefined';
  if (hasIsland) {
    for (let cy = 0; cy < ILHA.h; cy++) for (let cx = 0; cx < ILHA.w; cx++) {
      const x = ILHA_OX + cx, y = ILHA_OY + cy; if (!inMap(x, y)) continue;
      setG(x, y, GT.ISLAND); W.solid[gi(x, y)] = ILHA.solid[cy][cx] === '1' ? 1 : 0; occupied[gi(x, y)] = 1;
    }
    for (const x of [63, 64, 65]) {
      for (let y = 93; y < MH; y++) {
        const inIsland = y >= ILHA_OY && G(x, y) === GT.ISLAND;
        if (inIsland && !W.solid[gi(x, y)]) break;          // chegou na areia da ilha
        if (G(x, y) === GT.WATER || inIsland) { setG(x, y, GT.BRIDGE); W.solid[gi(x, y)] = 0; }
      }
    }
  }

  // ---- regiões ----
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    let r;
    const t = G(x, y);
    if (x >= VILLAGE.x0 && x <= VILLAGE.x1 && y >= VILLAGE.y0 && y <= VILLAGE.y1) r = 0;
    else if (x >= 92 && y < 45) r = 5;
    else if (x >= 88 && (t === GT.CAVE || t === GT.ROCK)) r = 4;
    else if (y < 50) r = 3;
    else if (x < 47) r = 2;
    else r = 1;
    if (y >= 96) r = 10;
    if (Bosque.inside(x, y)) r = BOSQUE.REGION;
    if (x >= 82 && x < LESTE_X0 && y >= 92 && y < 96 && t !== GT.ROCK) r = 11;
    if (x >= LESTE_X0) r = Leste.region(x, y, t);
    if (hasIsland && G(x, y) !== GT.BRIDGE && x >= ILHA_OX && x < ILHA_OX + ILHA.w && y >= ILHA_OY && y < ILHA_OY + ILHA.h) r = +ILHA.region[y - ILHA_OY][x - ILHA_OX];
    const room = Casas.roomAtTile(x, y); if (room) r = Casas.regionOf(room);
    W.region[gi(x, y)] = r;
  }

  // ---- objetos ----
  const free = (x, y) => inMap(x, y) && !W.solid[gi(x, y)] && !occupied[gi(x, y)];
  const nearType = (x, y, r, types) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (types.includes(G(x + dx, y + dy))) return true;
    return false;
  };
  const addDecor = (kind, tx, ty, opt = {}) => {
    const d = Object.assign({ kind, x: tx * T + T / 2, y: ty * T + T, v: 0 }, opt);
    W.decor.push(d);
    const tiles = opt.tiles || [[tx, ty]];
    for (const [sx, sy] of tiles) {
      if (!inMap(sx, sy)) continue;
      occupied[gi(sx, sy)] = 1;
      if (opt.solid !== false) W.solid[gi(sx, sy)] = 1;
    }
    return d;
  };
  const clearings = [[16, 64, 4], [30, 78, 4.5], [14, 84, 3.5], [40, 65, 2.5], [8, 74, 3]];
  const inClearing = (x, y) => clearings.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r);
  // reservar espaços da vila antes das árvores
  const reserve = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inMap(x, y)) occupied[gi(x, y)] = 1; };

  // casas (5x5, sólidas nas 3 linhas de baixo)
  // prédios do Tiled: guilda (NO), ferraria com a tenda da Duna (NE), casa com caixotes (SO)
  const predio = (nome, ox, oy, base) => {
    const P = VILA_PREDIOS[nome], tiles = [];
    P.solid.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '1') tiles.push([ox + rx, oy + ry]); });
    addDecor('predio', ox, oy, { nome, tiles, left: ox * T, top: oy * T, w: P.w * T, x: ox * T + P.w * T / 2, y: oy * T + (base || P.base) });
    if (P.chao) W.chao.push({ nome, left: ox * T, top: oy * T });
    reserve(ox, oy, ox + P.w - 1, oy + P.h - 1);
  };
  predio('guilda', 51, 58);
  predio('ferraria', 67, 57, 160);  // profundidade = pé da parede (Tobias fica na frente)
  predio('casa', 50, 71);
  // figurantes (moradores animados, sem conversa)
  const fig = (spr, x, y, dir = 0) => addDecor('figurante', x, y, { spr, dir, seed: x * 7 + y });
  fig('conversa', 60, 66); fig('leitor', 52, 68); fig('cliente', 78, 68, 1);
  // pátio de treino (SE): lutador treinando nos bonecos
  fig('lutador', 74, 77, 1); fig('boneco1', 72, 77); fig('boneco2', 76, 76); fig('boneco3', 76, 78);
  reserve(71, 75, 77, 79);
  // fonte (2x2)
  addDecor('fountain', 64, 69, { tiles: [[63, 68], [64, 68], [63, 69], [64, 69]], x: 64 * T, y: 70 * T });
  // altar de renascimento
  addDecor('shrine', 67, 73); World.respawn = { x: 64.5 * T, y: 74 * T };
  // barracas
  // postes
  for (const [lx, ly] of [[66, 64], [62, 75], [70, 72], [62, 58], [78, 70], [50, 69]]) if (free(lx, ly) && G(lx, ly) !== GT.PATH) addDecor('lamp', lx, ly);
  // cerca da vila (com aberturas nos caminhos)
  for (let x = VILLAGE.x0; x <= VILLAGE.x1; x++) for (const y of [VILLAGE.y0, VILLAGE.y1]) {
    if (G(x, y) === GT.PATH || G(x, y) === GT.PLAZA) continue;
    if (Math.abs(x - 64) <= 1) continue;
    if (free(x, y)) addDecor('fence', x, y, { v: 0 });
  }
  for (let y = VILLAGE.y0 + 1; y < VILLAGE.y1; y++) for (const x of [VILLAGE.x0, VILLAGE.x1]) {
    if (G(x, y) === GT.PATH || G(x, y) === GT.PLAZA || Math.abs(y - 70) <= 1) continue;
    if (free(x, y)) addDecor('fence', x, y, { v: 1 });
  }
  // canteiros e arbustos na vila
  for (const [bx, by, v] of [[74, 66, 2], [57, 80, 2], [75, 80, 1], [51, 66, 0], [77, 66, 0]]) if (free(bx, by) && G(bx, by) !== GT.PATH) addDecor('bush', bx, by, { v });

  // acampamento goblin
  addDecor('tent', 36, 19, { tiles: [[35, 19], [36, 19], [37, 19]] });
  addDecor('tent', 45, 21, { tiles: [[44, 21], [45, 21], [46, 21]] });
  addDecor('tent', 38, 27, { tiles: [[37, 27], [38, 27], [39, 27]] });
  addDecor('fire', 41, 23);
  reserve(34, 17, 47, 28);

  // placas
  const sign = (x, y, text) => { addDecor('sign', x, y); W.nodes.push({ kind: 'sign', x: x * T + 8, y: y * T + 14, text }); };
  sign(47, 68, 'Oeste: Floresta Musgosa. Slimes e ervas-de-orvalho. Bom lugar para começar!');
  sign(66, 55, 'Norte: Campos Dourados. Lobos e goblins. Recomendado nível 3 ou mais.');
  sign(86, 68, 'Leste: Caverna Sussurrante. Aranhas e esqueletos. Recomendado nível 7 ou mais.');
  sign(105, 45, 'Ruínas de Ossário. Algo antigo dorme no círculo de pedra ao norte.');
  sign(62, 84, 'Sul: Lago Sereno. Lugar tranquilo para descansar.');

  // baús
  const chest = (id, x, y, loot) => { W.nodes.push({ kind: 'chest', id, x: x * T + 8, y: y * T + 14, loot }); W.solid[gi(x, y)] = 1; occupied[gi(x, y)] = 1; };
  chest('c_floresta', 7, 73, { gold: 25, items: [['pocao', 2]] });
  chest('c_caverna1', 103, 89, { gold: 60, items: [['pocao_grande', 2]] });
  chest('c_caverna2', 118, 63, { gold: 40, items: [['arco_cacador', 1]] });
  chest('c_ruinas', 99, 33, { gold: 120, items: [['capacete_ferro', 1], ['pocao_grande', 1]] });

  // ervas-de-orvalho (floresta)
  for (const [x, y] of [[14, 62], [18, 66], [13, 66], [28, 76], [33, 80], [31, 75], [12, 85], [16, 86], [39, 64], [7, 76], [10, 72]]) {
    if (!free(x, y)) continue;
    W.nodes.push({ kind: 'herb', x: x * T + 8, y: y * T + 13, item: 'erva', ready: true, timer: 0 }); occupied[gi(x, y)] = 1;
  }
  // cristais (caverna) — também bloqueiam passagem
  for (const [x, y, v] of [[95, 67, 0], [101, 73, 1], [114, 82, 0], [109, 76, 1], [118, 66, 0], [100, 85, 1], [110, 51, 0]]) {
    if (G(x, y) !== GT.CAVE || occupied[gi(x, y)]) continue;
    addDecor('crystal', x, y, { v, glow: true });
    W.nodes.push({ kind: 'crystal', x: x * T + 8, y: y * T + 14, item: 'cristal', ready: true, timer: 0, solidNode: true });
  }

  Bosque.objects({ addDecor, free, reserve, sign, chest, fig, clearings, occupied });
  Casas.objects({ addDecor, reserve, chest, fig, occupied });

  // ---- árvores, arbustos e pedras ----
  const pick = (arr, k) => arr[Math.min(arr.length - 1, Math.floor(k * arr.length))];
  const TREES = {
    forest: ['round', 'cone', 'wide', 'slender', 'tall', 'column', 'round', 'cone', 'pine'],
    near:   ['round', 'cone', 'tall', 'slender', 'column', 'acacia'],
    field:  ['acacia', 'layered', 'round', 'acacia'],
    border: ['round', 'cone', 'column', 'pine', 'wide'],
    ruins:  ['bareBig', 'twisted', 'barePole', 'bareFork', 'deadShrub', 'stump', 'sticks'],
    floor:  ['stone', 'log', 'stump', 'sticks', 'stone'],
  };
  const tree = (list, x, y, pal) => {
    const k = hash2(x, y, 62), name = pick(TREES[list], k);
    if (name === 'pine') return addDecor('pine', x, y, { v: (hash2(x, y, 63) * 2) | 0 });
    if (name === 'stone') return addDecor('stone', x, y, { v: (hash2(x, y, 64) * 9) | 0 });
    return addDecor('flora', x, y, { v: name, pal });
  };
  for (let y = 0; y < MH; y++) for (let x = 0; x < LESTE_X0; x++) {
    if (!free(x, y)) continue;
    const t = G(x, y);
    const border = x < 3 || y < 3 || y >= MH - 3;
    const h = hash2(x, y, 60), h2 = hash2(x, y, 61);
    if (t === GT.PATH || t === GT.BRIDGE || t === GT.PLAZA || t === GT.SAND || t === GT.DIRT) continue;
    if (nearType(x, y, 1, [GT.PATH, GT.BRIDGE, GT.PLAZA]) && !border) continue;
    const reg = W.region[gi(x, y)];
    if (border && (t !== GT.ROCK)) { if (reg === 5) tree('ruins', x, y); else tree('border', x, y, y < 50 ? 2 : 0); continue; }
    if (reg === 0) continue;
    if (t === GT.FOREST) {
      if (inClearing(x, y)) { if (h > .93) addDecor('bush', x, y, { v: (h2 * 3) | 0 }); continue; }
      if (h < 0.46) tree('forest', x, y, 0);
      else if (h < 0.52) addDecor('bush', x, y, { v: (h2 * 3) | 0 });
      else if (h < 0.535) tree('floor', x, y);
    } else if (t === GT.GRASS || t === GT.GRASS2 || t === GT.FLOWERS) {
      if (reg === 3) {
        if (h < 0.035) tree('field', x, y, 2);
        else if (h < 0.055) addDecor('stone', x, y, { v: (h2 * 9) | 0 });
        else if (h < 0.07) addDecor('bush', x, y, { v: 2 });
      } else if (reg === 5) {
        if (h < 0.075) tree('ruins', x, y);
      } else if (reg === 1) {
        if (h < 0.10) tree('near', x, y, 1);
        else if (h < 0.13) addDecor('bush', x, y, { v: (h2 * 3) | 0 });
      }
    } else if (t === GT.CAVE) {
      if (h < 0.06 && nearType(x, y, 1, [GT.ROCK])) addDecor('stalag', x, y);
    } else if (t === GT.STONE) {
      if (h < 0.015) addDecor('stone', x, y, { v: 8 - ((h2 * 3) | 0) });
      else if (reg === 5 && h < 0.045) tree('ruins', x, y);
    }
  }
  // terras do leste: prédios, castelo, muralhas, vegetação, baús e placas
  const H = { rnd, disk, line, addDecor, free, occupied, reserve, predio, fig, sign, chest, tree, nearType, pick };
  Leste.objects(H);

  // ruínas: colunas na avenida e anel da arena
  for (let y = 24; y <= 42; y += 4) { for (const x of [105, 111]) if (free(x, y)) addDecor('pillar', x, y, { v: (y / 4) % 3 === 0 ? 1 : 0 }); }
  for (let a = 0; a < 10; a++) {
    const ang = a / 10 * Math.PI * 2 + 0.3;
    const x = Math.round(109 + Math.cos(ang) * 8.5), y = Math.round(13 + Math.sin(ang) * 7);
    if (Math.abs(x - 109) < 2 && y > 13) continue; // entrada da arena
    if (free(x, y) && G(x, y) === GT.STONE) addDecor('pillar', x, y, { v: a % 3 === 1 ? 1 : 0 });
  }
  for (const [x, y] of [[100, 24], [118, 24], [102, 40], [116, 40]]) if (free(x, y)) addDecor('statue', x, y);
  for (const [x, y] of [[99, 13], [101, 12], [118, 13], [116, 9], [113, 36], [115, 38]]) if (free(x, y)) addDecor('grave', x, y);

  // ---- monstros ----
  // coloca o monstro no tile livre mais próximo (evita nascer dentro de árvore ou parede)
  let reach = null;
  const reachable = (X, Y) => {
    if (!reach) {   // busca em largura a partir da vila: tiles que o jogador consegue alcançar
      reach = new Uint8Array(MW * MH); const q = [gi(64, 73)]; reach[q[0]] = 1;
      for (let k = 0; k < q.length; k++) { const c = q[k], cx = c % MW, cy = (c / MW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (!inMap(nx, ny)) continue; const ni = gi(nx, ny); if (!reach[ni] && !W.solid[ni]) { reach[ni] = 1; q.push(ni); } } }
    }
    return reach[gi(X, Y)] === 1;
  };
  const sp = (type, x, y, region = null) => {
    for (let r = 0; r <= (region === null ? 4 : 8); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const X = x + dx, Y = y + dy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) === r && inMap(X, Y) && !W.solid[gi(X, Y)] && (region === null || W.region[gi(X, Y)] === region) && reachable(X, Y)) { W.spawns.push({ type, x: X, y: Y }); return; }
    }
  };
  [[15, 63], [18, 65], [14, 66], [29, 77], [32, 79], [28, 80], [40, 65], [36, 69], [24, 63], [56, 87], [66, 89]].forEach(([x, y]) => sp('slime', x, y));
  [[13, 83], [15, 85], [9, 74], [7, 76]].forEach(([x, y]) => sp('slime_azul', x, y));
  [[63, 42], [67, 40]].forEach(([x, y]) => sp('slime', x, y));
  [[71, 31], [74, 29], [73, 33], [81, 23], [84, 20], [56, 38], [52, 40], [26, 34]].forEach(([x, y]) => sp('lobo', x, y));
  [[36, 23], [44, 24], [40, 26], [38, 20], [30, 30], [48, 18]].forEach(([x, y]) => sp('goblin', x, y));
  sp('goblin_chefe', 41, 19);
  [[97, 72], [110, 80], [113, 77], [108, 82], [101, 87], [104, 86]].forEach(([x, y]) => sp('aranha', x, y));
  [[114, 65], [116, 62], [112, 63], [107, 54], [106, 52]].forEach(([x, y]) => sp('esqueleto', x, y));
  [[107, 38], [109, 32], [101, 27], [117, 31], [103, 16], [115, 18]].forEach(([x, y]) => sp('esqueleto', x, y));
  [[33, 29], [47, 27], [33, 15]].forEach(([x, y]) => sp('orc_guerreiro', x, y));
  [[96, 69], [103, 88], [108, 54]].forEach(([x, y]) => sp('slime_brasa', x, y));
  [[100, 21], [117, 22]].forEach(([x, y]) => sp('vampira', x, y));
  sp('conde', 108, 27);
  sp('guardiao', 109, 12);
  Bosque.spawns(sp);
  if (hasIsland) {
    // objetos altos e fogueiras da ilha (desenhados com profundidade)
    for (const [col, top, h] of ILHA.strips) W.decor.push({ kind: 'ilha', col, top, h, x: (ILHA_OX + col) * T + 8, y: (ILHA_OY + top + h) * T - 1 });
    for (const [cx, cy, a] of ILHA.anims) W.decor.push({ kind: 'ilha_anim', cx, cy, a, x: (ILHA_OX + cx) * T + 8, y: (ILHA_OY + cy + 1) * T - 1 });
    const isp = (type, list, region) => list.forEach(([x, y]) => sp(type, ILHA_OX + x, ILHA_OY + y, region));
    isp('caranguejo', [[14, 30], [21, 34], [31, 33], [38, 30], [9, 27], [27, 36]], 6);
    isp('raposa', [[14, 20], [31, 26], [22, 27]], 7);
    isp('javali', [[18, 22], [28, 23], [36, 20], [24, 20]], 7);
    isp('goblin_ilha', [[8, 17], [12, 19], [5, 13]], 8);
    isp('toco_vivo', [[6, 6], [14, 4], [12, 7], [11, 9]], 8);
    isp('bandido', [[37, 11], [41, 13], [43, 6], [44, 15]], 9);
    isp('capitao', [[44, 9]], 9);
    sign(61, 93, 'Sul: Ilha Esmeralda. Praia e bosque (nível 5+), planalto de pedra (nível 8+) e acampamento bandido (nível 10+). Suba nos planaltos pelas trepadeiras.');
    const ichest = (id, x, y, loot) => { const X = ILHA_OX + x, Y = ILHA_OY + y; if (!W.solid[gi(X, Y)]) chest(id, X, Y, loot); };
    ichest('c_ilha_pedra', 3, 6, { gold: 90, items: [['anel_safira', 1], ['pocao_media', 2]] });
    ichest('c_ilha_acamp', 47, 11, { gold: 150, items: [['lingote_ouro', 1], ['pergaminho', 2]] });
  }

  Leste.spawns(sp);

  // ---- NPCs ----
  W.npcSpots = { bento: [64, 61], lia: [57, 68], tobias: [71, 67], duna: [77, 67], mirela: [75, 71] };
  if (hasIsland) W.npcSpots.teo = [ILHA_OX + 28, ILHA_OY + 9];
  Object.assign(W.npcSpots, Leste.npcSpots);
  for (const [x, y] of Object.values(W.npcSpots)) occupied[gi(x, y)] = 1;

  buildGroundCanvas();
  buildMinimap();
}

/* ---------------- desenho dos tiles ---------------- */
const GRASS_C = ['#5a9b49', '#4f8f42', '#6aae55', '#478139'];
function drawTile(x, tx, ty) {
  const p = P(x), px = tx * T, py = ty * T, t = G(tx, ty);
  if (t === GT.FLOOR || t === GT.INWALL) { drawInteriorTile(p, tx, ty, px, py, x); return; }
  if (Tex.ready && Tex.drawTile(x, p, t, tx, ty, px, py)) return;   // texturas da imagem (assets/texturas)
  const h = (i) => hash2(tx * 7 + i, ty * 13 - i, 77);
  const specks = (cols, n, seed = 0) => { for (let i = 0; i < n; i++) { const a = hash2(tx, ty, seed + i * 3), b = hash2(ty, tx, seed + i * 5 + 1); x.fillStyle = cols[i % cols.length]; x.fillRect(px + (a * 16 | 0), py + (b * 16 | 0), 1, 1); } };
  const grassBase = (alt) => {
    p(px, py, T, T, alt ? '#55963f' : '#5a9b49');
    specks(['#68ad53', '#4a873e', '#73b85b', '#4a873e'], 9, 1);
    if (h(1) > .55) { const a = (h(2) * 12 | 0) + 2, b = (h(3) * 10 | 0) + 4; p(px + a, py + b, 1, 2, '#3f7a35'); p(px + a + 1, py + b - 1, 1, 2, '#78c060'); p(px + a + 2, py + b, 1, 2, '#3f7a35'); }
  };
  switch (t) {
    case GT.GRASS: grassBase(0); break;
    case GT.GRASS2: grassBase(1); break;
    case GT.FLOWERS: {
      grassBase(0);
      const cols = ['#f4f0e0', '#f2d24a', '#e86a8a', '#8ab4ff'];
      for (let i = 0; i < 3; i++) { const a = (h(10 + i) * 13 | 0) + 1, b = (h(20 + i) * 13 | 0) + 1; const c = cols[(h(30 + i) * 4) | 0]; p(px + a, py + b + 1, 1, 1, c); p(px + a + 2, py + b + 1, 1, 1, c); p(px + a + 1, py + b, 1, 1, c); p(px + a + 1, py + b + 2, 1, 1, c); p(px + a + 1, py + b + 1, 1, 1, '#f2c440'); }
      break;
    }
    case GT.FOREST:
      p(px, py, T, T, '#3f7536'); specks(['#4a843f', '#36662f', '#6e6a3a', '#4a843f'], 10, 4);
      if (h(4) > .7) p(px + (h(5) * 13 | 0), py + (h(6) * 13 | 0), 2, 1, '#8a6a3a');
      break;
    case GT.PATH: case GT.DIRT: {
      const base = t === GT.DIRT ? '#9e7a4a' : '#c39d66';
      p(px, py, T, T, base); specks(['#ab8550', '#d6b27c', '#8f8a80', '#ab8550'], 10, 7);
      const notPath = (a, b) => { const g = G(a, b); return g !== GT.PATH && g !== GT.PLAZA && g !== GT.BRIDGE && g !== GT.DIRT && g !== GT.SAND; };
      const gn = G(tx - 1, ty), gc = gn === GT.FOREST ? '#3f7536' : gn === GT.SNOW ? '#e6edf4' : gn === GT.REDSAND ? '#d49a62' : gn === GT.SWAMP ? '#4d6538' : '#5a9b49';
      for (let i = 0; i < 16; i++) {
        const j = (hash2(tx * 16 + i, ty, 8) * 3) | 0;
        if (notPath(tx, ty - 1)) p(px + i, py, 1, j, gc);
        if (notPath(tx, ty + 1)) p(px + i, py + 16 - j, 1, j, gc);
        if (notPath(tx - 1, ty)) p(px, py + i, j, 1, gc);
        if (notPath(tx + 1, ty)) p(px + 16 - j, py + i, j, 1, gc);
      }
      break;
    }
    case GT.SAND: p(px, py, T, T, '#d9c48c'); specks(['#c8b07a', '#e8d8a8', '#bca068'], 8, 9); break;
    case GT.WATER: {
      p(px, py, T, T, '#3b82c4'); specks(['#3474b4', '#4a92d0'], 8, 11);
      const land = (a, b) => G(a, b) !== GT.WATER && G(a, b) !== GT.BRIDGE;
      if (land(tx, ty - 1)) { p(px, py, T, 2, '#2a5f94'); p(px, py + 2, T, 1, '#8fd0f4'); }
      if (land(tx, ty + 1)) { p(px, py + 14, T, 2, '#8fd0f4'); }
      if (land(tx - 1, ty)) p(px, py, 1, T, '#8fd0f4');
      if (land(tx + 1, ty)) p(px + 15, py, 1, T, '#8fd0f4');
      World.waterTiles.push(tx, ty);
      break;
    }
    case GT.BRIDGE: {
      const under = G(tx, ty - 1) === GT.WATER || G(tx, ty + 1) === GT.WATER;
      p(px, py, T, T, '#a8743f');
      for (let y = 0; y < 16; y += 4) { p(px, py + y + 3, T, 1, '#6a4524'); p(px + ((tx * 5 + y) % 13), py + y + 1, 2, 1, '#c4904e'); }
      const lb = G(tx - 1, ty) !== GT.BRIDGE, rb = G(tx + 1, ty) !== GT.BRIDGE;
      if (lb) { p(px, py, 3, T, '#5e3c1e'); p(px, py, 1, T, '#3a2414'); }
      if (rb) { p(px + 13, py, 3, T, '#5e3c1e'); p(px + 15, py, 1, T, '#3a2414'); }
      if (under && (lb || rb) && ty % 3 === 0) p(px + (lb ? 0 : 12), py + 6, 4, 4, '#4a2e18');
      break;
    }
    case GT.PLAZA:
      p(px, py, T, T, '#8c8473');
      for (let y = 0; y < 16; y += 5) for (let xx = (y / 5 % 2) * 3; xx < 16; xx += 6) {
        const c = hash2(tx * 3 + xx, ty * 3 + y, 12) > .5 ? '#bcb3a0' : '#aaa290';
        p(px + xx, py + y, 5, 4, c); p(px + xx, py + y, 5, 1, '#cfc7b4');
      }
      break;
    case GT.STONE:
      p(px, py, T, T, '#77736a');
      for (const [ox, oy] of [[0, 0], [8, 0], [0, 8], [8, 8]]) {
        const c = hash2(tx * 2 + ox, ty * 2 + oy, 13) > .5 ? '#a29e92' : '#959185';
        p(px + ox, py + oy, 7, 7, c); p(px + ox, py + oy, 7, 1, '#b8b4a8');
      }
      if (h(13) > .7) p(px + (h(14) * 10 | 0), py + (h(15) * 10 | 0), 4, 1, '#5e5a52');
      if (h(16) > .75) { p(px + (h(17) * 12 | 0), py + (h(18) * 12 | 0), 3, 2, '#5f8f4c'); }
      break;
    case GT.CAVE: p(px, py, T, T, '#4a4152'); specks(['#3e3646', '#574d61', '#5c5268', '#3e3646'], 10, 14); break;
    case GT.ISLAND: p(px, py, T, T, '#3fb6e6'); break;   // coberto pela imagem da ilha
    case GT.ROCK: {
      const below = G(tx, ty + 1);
      if (below !== GT.ROCK && inMap(tx, ty + 1)) {
        p(px, py, T, T, '#625972'); p(px, py, T, 2, '#7a7090');
        for (let i = 0; i < 4; i++) p(px + ((h(40 + i) * 15) | 0), py + 3 + ((h(50 + i) * 8) | 0), 1, 4, '#4d4560');
        p(px, py + 14, T, 2, '#3a3346');
      } else {
        p(px, py, T, T, '#2f2938'); specks(['#3a3346', '#28222f', '#433b50'], 6, 15);
        if (G(tx, ty - 1) !== GT.ROCK && inMap(tx, ty - 1)) p(px, py, T, 2, '#4d4560');
      }
      if (G(tx - 1, ty) !== GT.ROCK && inMap(tx - 1, ty)) p(px, py, 1, T, '#7a7090');
      if (G(tx + 1, ty) !== GT.ROCK && inMap(tx + 1, ty)) p(px + 15, py, 1, T, '#1f1a26');
      break;
    }
    case GT.SNOW:
      p(px, py, T, T, '#e6edf4'); specks(['#d2dce8', '#ffffff', '#c4d2e2', '#f4f8fc'], 10, 81);
      if (h(81) > .7) p(px + (h(82) * 12 | 0), py + (h(83) * 13 | 0), 4, 1, '#c8d6e6');
      break;
    case GT.ICE: {
      p(px, py, T, T, '#a7d8ec'); specks(['#c6ecf8', '#8cc6e0', '#d8f4fc'], 8, 84);
      if (h(85) > .55) { const a = h(86) * 10 | 0, b = h(87) * 12 | 0; p(px + a, py + b, 5, 1, '#e8fbff'); p(px + a + 5, py + b + 1, 3, 1, '#e8fbff'); }
      if (h(88) > .8) { const a = h(89) * 12 | 0; p(px + a, py + 4, 1, 6, '#7fb4d0'); p(px + a + 1, py + 9, 3, 1, '#7fb4d0'); }
      const land = (a, b) => { const g = G(a, b); return g !== GT.ICE && g !== GT.WATER; };
      if (land(tx, ty - 1)) p(px, py, T, 2, '#f4fbff');
      if (land(tx, ty + 1)) p(px, py + 14, T, 2, '#78acc8');
      if (land(tx - 1, ty)) p(px, py, 1, T, '#f4fbff');
      if (land(tx + 1, ty)) p(px + 15, py, 1, T, '#78acc8');
      break;
    }
    case GT.SWAMP:
      p(px, py, T, T, '#4d6538'); specks(['#3f5a3a', '#5a7442', '#3a4f34', '#66803f'], 12, 90);
      if (h(91) > .6) { const a = h(92) * 10 | 0, b = h(93) * 10 | 0; p(px + a, py + b, 6, 3, '#3b5444'); p(px + a + 1, py + b, 4, 1, '#56786a'); }
      if (h(94) > .9) { const a = h(95) * 11 | 0, b = h(96) * 11 | 0; p(px + a, py + b, 4, 3, '#5f9a48'); p(px + a + 1, py + b + 1, 1, 1, '#f0a0c0'); }
      if (h(97) > .82) { const a = h(98) * 13 | 0; p(px + a, py + 6, 1, 6, '#7a8a3a'); p(px + a + 2, py + 5, 1, 7, '#6a7a32'); p(px + a + 2, py + 4, 1, 2, '#8a5a2a'); }
      break;
    case GT.MUD:
      p(px, py, T, T, '#6b5638'); specks(['#5a4630', '#7e6744', '#4e3d2a', '#86704c'], 11, 99);
      if (h(100) > .75) p(px + (h(101) * 11 | 0), py + (h(102) * 12 | 0), 4, 2, '#4a5a3a');
      break;
    case GT.REDSAND:
      p(px, py, T, T, '#d49a62'); specks(['#c2844e', '#e6b27c', '#b4723e', '#e8c08e'], 10, 103);
      if (h(104) > .8) p(px + (h(105) * 12 | 0), py + (h(106) * 12 | 0), 3, 2, '#a8653a');
      break;
    case GT.REDROCK: {
      const below = G(tx, ty + 1);
      if (below !== GT.REDROCK && inMap(tx, ty + 1)) {
        p(px, py, T, T, '#b4563a'); p(px, py, T, 2, '#d47a4e');
        for (let i = 0; i < 4; i++) p(px + ((h(110 + i) * 15) | 0), py + 3 + ((h(120 + i) * 7) | 0), 1, 5, '#8a3a26');
        p(px, py + 8, T, 1, '#9a4430'); p(px, py + 14, T, 2, '#5e2618');
      } else {
        p(px, py, T, T, '#8e4430'); specks(['#a05038', '#7a3826', '#b0603e'], 7, 125);
        if (G(tx, ty - 1) !== GT.REDROCK && inMap(tx, ty - 1)) p(px, py, T, 2, '#c06a44');
      }
      if (G(tx - 1, ty) !== GT.REDROCK && inMap(tx - 1, ty)) p(px, py, 1, T, '#d47a4e');
      if (G(tx + 1, ty) !== GT.REDROCK && inMap(tx + 1, ty)) p(px + 15, py, 1, T, '#5e2618');
      break;
    }
    case GT.HEDGE: {
      const open = G(tx, ty + 1) !== GT.HEDGE;
      p(px, py, T, T, '#2f6a34');
      for (let i = 0; i < 7; i++) { const a = h(130 + i) * 13 | 0, b = h(140 + i) * (open ? 8 : 13) | 0; p(px + a, py + b, 3, 3, '#3f8a42'); p(px + a, py + b, 2, 1, '#62b257'); }
      if (G(tx, ty - 1) !== GT.HEDGE) p(px, py, T, 2, '#5aa84e');
      if (open) { p(px, py + 10, T, 6, '#245a2a'); for (let i = 0; i < 16; i += 3) p(px + i, py + 10 + (i % 2), 2, 1, '#3a7a3c'); p(px, py + 15, T, 1, '#163a1c'); }
      if (G(tx - 1, ty) !== GT.HEDGE) p(px, py, 1, T, '#1f4a24');
      if (G(tx + 1, ty) !== GT.HEDGE) p(px + 15, py, 1, T, '#1f4a24');
      break;
    }
    case GT.WALL: {
      const face = G(tx, ty + 1) !== GT.WALL;
      if (face) {
        p(px, py, T, T, '#d6cfbf');
        for (let y = 4; y < 16; y += 4) { p(px, py + y, T, 1, '#aaa290'); for (let xx = ((y / 4) % 2) * 4; xx < 16; xx += 8) p(px + xx, py + y, 1, 4, '#aaa290'); }
        p(px, py, T, 4, '#bdb6a6'); p(px + (tx % 2) * 8, py, 8, 2, '#ece6d8'); p(px, py + 14, T, 2, '#8f8676');
      } else {
        p(px, py, T, T, '#c4bdad'); p(px + 3, py, 10, T, '#b2ab9b');
        for (let y = 0; y < 16; y += 4) p(px + 3, py + y, 10, 1, '#a39c8c');
        if (ty % 2 === 0) { p(px, py, 3, 6, '#ece6d8'); p(px + 13, py, 3, 6, '#ece6d8'); }
      }
      if (G(tx - 1, ty) !== GT.WALL) p(px, py, 1, T, '#8f8676');
      if (G(tx + 1, ty) !== GT.WALL) p(px + 15, py, 1, T, '#8f8676');
      break;
    }
    case GT.FARM:
      p(px, py, T, T, '#8a6038');
      for (let y = 1; y < 16; y += 4) { p(px, py + y, T, 2, '#6e4a2a'); p(px, py + y + 2, T, 1, '#a07448'); }
      for (let i = 0; i < 4; i++) { const a = 1 + i * 4, b = (h(150 + i) > .5 ? 0 : 1); p(px + a, py + 2 + b * 8, 2, 3, '#6fae4c'); p(px + a + 1, py + 1 + b * 8, 1, 1, '#9ad86a'); }
      break;
    case GT.RUINWALL: {
      const below = G(tx, ty + 1) !== GT.RUINWALL;
      p(px, py, T, T, below ? '#8e8a98' : '#6c6876');
      for (let y = 0; y < 16; y += 4) { p(px, py + y, T, 1, below ? '#625e6c' : '#5a5664'); for (let xx = ((y / 4) % 2) * 4; xx < 16; xx += 8) p(px + xx, py + y, 1, 4, below ? '#625e6c' : '#5a5664'); }
      if (!below) p(px, py, T, 2, '#a8a4b2');
      if (h(19) > .6) p(px + 2, py + 10, 4, 3, '#5f8f4c');
      break;
    }
  }
}

function buildGroundCanvas() {
  const [c, x] = makeCanvas(MW * T, MH * T);
  World.waterTiles = [];
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) drawTile(x, tx, ty);
  World.groundCanvas = c;
  if (typeof Island !== 'undefined') Island.paintGround();
}

const MINI_COL = {
  [GT.GRASS]: '#5a9b49', [GT.GRASS2]: '#55963f', [GT.FLOWERS]: '#62a24e', [GT.FOREST]: '#2f5f2a', [GT.PATH]: '#c39d66',
  [GT.DIRT]: '#9e7a4a', [GT.SAND]: '#d9c48c', [GT.WATER]: '#3b82c4', [GT.BRIDGE]: '#a8743f', [GT.PLAZA]: '#b0a894',
  [GT.STONE]: '#9a968a', [GT.CAVE]: '#5c5268', [GT.ROCK]: '#1f1a26', [GT.RUINWALL]: '#6c6876', [GT.ISLAND]: '#3fb6e6',
  [GT.SNOW]: '#e6edf4', [GT.ICE]: '#a7d8ec', [GT.SWAMP]: '#4d6538', [GT.MUD]: '#6b5638', [GT.REDSAND]: '#d49a62', [GT.REDROCK]: '#7a3424',
  [GT.HEDGE]: '#2f6a34', [GT.WALL]: '#e8e2d2', [GT.FARM]: '#8a6038', [GT.FLOOR]: '#3b82c4', [GT.INWALL]: '#3b82c4',
};
function buildMinimap() {
  const [c, x] = makeCanvas(MW, MH);
  const img = x.createImageData(MW, MH);
  for (let i = 0; i < MW * MH; i++) {
    let col = MINI_COL[World.ground[i]] || '#000';
    if (World.solid[i] && ![GT.WATER, GT.ROCK, GT.RUINWALL, GT.ISLAND, GT.REDROCK, GT.HEDGE, GT.WALL].includes(World.ground[i])) col = World.ground[i] === GT.SNOW ? '#7f9aa8' : '#24461f';
    if (World.ground[i] === GT.FLOOR || World.ground[i] === GT.INWALL) col = MINI_COL[GT.WATER];  // cômodos não aparecem no mapa
    const n = parseInt(col.slice(1), 16);
    img.data[i * 4] = n >> 16; img.data[i * 4 + 1] = (n >> 8) & 255; img.data[i * 4 + 2] = n & 255; img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // casas em destaque
  for (const d of World.decor) if (d.kind === 'castelo') { x.fillStyle = '#3d5fa8'; x.fillRect(Math.floor(d.x / T) - 9, Math.floor(d.y / T) - 12, 18, 11); x.fillStyle = '#e8e2d2'; x.fillRect(Math.floor(d.x / T) - 8, Math.floor(d.y / T) - 6, 16, 5); }
  for (const d of World.decor) if (d.kind === 'house') { x.fillStyle = d.roof; x.fillRect(Math.floor(d.x / T) - 2, Math.floor(d.y / T) - 3, 5, 3); }
  World.miniCanvas = c;
  if (typeof Island !== 'undefined') Island.paintMinimap();
}

/* ---------------- colisão ---------------- */
/* caixa de colisão nos pés: largura 10, altura 6 (px de arte) */
function boxFree(cx, cy, hw = 5, hh = 3) {
  const x0 = Math.floor((cx - hw) / T), x1 = Math.floor((cx + hw - 0.01) / T);
  const y0 = Math.floor((cy - hh) / T), y1 = Math.floor((cy + hh - 0.01) / T);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (isSolidTile(x, y)) return false;
  return true;
}
/* move com deslizamento por eixo; devolve true se andou */
function moveBox(e, dx, dy, blocked) {
  let moved = false;
  if (dx) { const nx = e.x + dx; if (boxFree(nx, e.y) && !(blocked && blocked(nx, e.y))) { e.x = nx; moved = true; } }
  if (dy) { const ny = e.y + dy; if (boxFree(e.x, ny) && !(blocked && blocked(e.x, ny))) { e.y = ny; moved = true; } }
  return moved;
}

/* ---------------- A* ---------------- */
function findPath(sx, sy, ex, ey, maxNodes = 6000, avoid = null) {
  sx = Math.floor(sx); sy = Math.floor(sy); ex = Math.floor(ex); ey = Math.floor(ey);
  if (!inMap(ex, ey)) return null;
  if (isSolidTile(ex, ey)) {
    // procura o tile livre mais próximo do destino
    let best = null, bd = 1e9;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = ex + dx, y = ey + dy;
      if (!isSolidTile(x, y)) { const d = Math.hypot(dx, dy) + Math.hypot(x - sx, y - sy) * 0.01; if (d < bd) { bd = d; best = [x, y]; } }
    }
    if (!best) return null; [ex, ey] = best;
  }
  if (sx === ex && sy === ey) return [];
  const N = MW * MH, start = gi(sx, sy), goal = gi(ex, ey);
  const gS = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = [], push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const hf = (x, y) => { const dx = Math.abs(x - ex), dy = Math.abs(y - ey); return Math.max(dx, dy) + 0.41 * Math.min(dx, dy); };
  gS[start] = 0; push(start, hf(sx, sy));
  let n = 0;
  while (heap.length && n++ < maxNodes) {
    const [, cur] = pop();
    if (cur === goal) break;
    if (closed[cur]) continue; closed[cur] = 1;
    const cx = cur % MW, cy = (cur / MW) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (isSolidTile(nx, ny)) continue;
      if (dx && dy && (isSolidTile(cx + dx, cy) || isSolidTile(cx, cy + dy))) continue;
      if (avoid && avoid(nx, ny)) continue;
      const ni = gi(nx, ny), ng = gS[cur] + (dx && dy ? 1.414 : 1);
      if (ng < gS[ni]) { gS[ni] = ng; came[ni] = cur; push(ni, ng + hf(nx, ny)); }
    }
  }
  if (came[goal] === -1) return null;
  const out = []; let c = goal;
  while (c !== start && c !== -1) { out.push([c % MW, (c / MW) | 0]); c = came[c]; }
  out.reverse();
  return out;
}
