/* =========================================================
   03b-leste.js — terras do leste (x >= LESTE_X0).
   Mapa original: Cidadela de Aurélia murada e cortada por um rio,
   castelo com jardins ao norte, Desfiladeiro Rubro (noroeste),
   Mata Profunda (sudoeste), Lago Gélido (nordeste), Pântano
   Sombrio (sudeste) e os Campos de Aurélia ao sul da cidade.
   Chega-se pela Estrada da Costa, que sai da praia da vila.
   ========================================================= */
const LESTE_REG = { mata: 12, cidade: 13, castelo: 14, desf: 15, pantano: 16, gelo: 17, campos: 18 };
const CIDADE = { x0: 166, y0: 4, x1: 206, y1: 80, meio: 44 };   // muralha externa e muro entre castelo e cidade
const RIO_X = [176, 177, 178];
const CASTELO = { x0: 175, w: 22, base: 20 };                     // tiles; base = linha logo abaixo do castelo

const Leste = {
  zona: null,
  npcSpots: {
    yara: [186, 57], corvin: [194, 55], mercadora: [197, 74], cocheiro: [189, 78], elowen: [186, 22],
    cocheiro_vila: [68, 80],
  },

  zoneAt(x, y) {
    const n = (hash2(x >> 1, y >> 1, 301) - 0.5) * 4;
    if (x >= CIDADE.x0 && x <= CIDADE.x1 && y >= CIDADE.y0 && y <= CIDADE.y1) return y < CIDADE.meio ? 'castelo' : 'cidade';
    if (y >= 81 && x >= 160 + n && x <= 210 + n) return 'campos';
    if (x < 163 + n) return y < 52 + n ? 'desf' : 'mata';
    if (x > 208 + n) return y < 59 + n ? 'gelo' : 'pantano';
    return 'campos';
  },

  /* ---------------- chão ---------------- */
  ground({ disk, line, segDist }) {
    const Z = this.zona = new Array(MW * MH);
    for (let y = 0; y < MH; y++) for (let x = LESTE_X0; x < MW; x++) Z[gi(x, y)] = this.zoneAt(x, y);
    const z = (x, y) => Z[gi(x, y)];
    for (let y = 0; y < 96; y++) for (let x = LESTE_X0; x < MW; x++) {
      const k = z(x, y), h = hash2(x, y, 302);
      if (k === 'mata') setG(x, y, GT.FOREST);
      else if (k === 'desf') setG(x, y, GT.REDSAND);
      else if (k === 'gelo') setG(x, y, GT.SNOW);
      else if (k === 'pantano') setG(x, y, hash2(x >> 1, y >> 1, 303) > 0.72 ? GT.MUD : GT.SWAMP);
      else if (k === 'campos') { if (G(x, y) !== GT.GRASS2 && h > 0.93) setG(x, y, GT.FLOWERS); }
      else setG(x, y, GT.GRASS);
      // praia
      if (y >= 94 && (k === 'mata' || k === 'campos')) setG(x, y, GT.SAND);
      if (y >= 94 && k === 'pantano') setG(x, y, GT.MUD);
    }

    // ---- Desfiladeiro Rubro: vales de areia vermelha entre platôs de rocha ----
    const vales = [
      [[156, 58], [152, 48], [146, 40], [140, 33], [136, 24], [140, 15], [148, 10]],
      [[146, 40], [155, 34], [159, 24], [156, 14], [148, 10]],
      [[140, 33], [133, 40], [132, 48]],
      [[136, 24], [131, 16], [133, 7]],
    ];
    const nearVale = (x, y, r) => vales.some(pts => { for (let i = 0; i < pts.length - 1; i++) if (segDist(x, y, ...pts[i], ...pts[i + 1]) <= r) return true; return false; });
    for (let y = 0; y < 60; y++) for (let x = LESTE_X0; x < 166; x++) {
      if (z(x, y) !== 'desf') continue;
      const nz = hash2(x >> 2, y >> 2, 310) * 0.6 + hash2(x >> 1, y >> 1, 311) * 0.4;
      const arena = Math.hypot(x - 148, y - 9) < 6.5;
      const edge = x >= 161 || y < 2 || x < LESTE_X0 + 1;
      if (!arena && !nearVale(x, y, 2.4) && (nz > 0.47 || edge)) setG(x, y, GT.REDROCK);
    }
    disk(148, 9, 5.5, GT.REDSAND, 0.4);

    // ---- Mata Profunda: clareiras e um laguinho ----
    disk(138, 72, 4, GT.GRASS2, 0.8); disk(137, 73, 1.6, GT.WATER, 0.3);
    disk(150, 89, 3, GT.GRASS2, 0.7); disk(133, 60, 3, GT.GRASS2, 0.7);

    // ---- muralhas, castelo e cidade ----
    const C = CIDADE;
    for (let y = C.y0; y <= C.y1; y++) for (let x = C.x0; x <= C.x1; x++) {
      const wall = x === C.x0 || x === C.x1 || y === C.y0 || y === C.y1 || y === C.meio;
      if (wall) setG(x, y, GT.WALL);
    }
    // jardins do castelo: avenida, praça e canteiros de sebe
    for (let y = CASTELO.base - 1; y < C.meio; y++) for (let x = 185; x <= 187; x++) setG(x, y, GT.PLAZA);
    for (let y = CASTELO.base - 1; y <= CASTELO.base + 2; y++) for (let x = 181; x <= 191; x++) setG(x, y, GT.PLAZA);
    const parterre = (x0, y0, x1, y1) => {
      const mx = Math.round((x0 + x1) / 2), my = Math.round((y0 + y1) / 2);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (x === mx || y === my) { setG(x, y, GT.PLAZA); continue; }                        // caminhos em cruz
        if (x === x0 || x === x1 || y === y0 || y === y1) { setG(x, y, GT.HEDGE); continue; }  // sebe de fora
        // canteiro: corredor de grama, anel de sebe (abertura voltada para o centro) e flores
        const qx0 = x < mx ? x0 + 1 : mx + 1, qx1 = x < mx ? mx - 1 : x1 - 1;
        const qy0 = y < my ? y0 + 1 : my + 1, qy1 = y < my ? my - 1 : y1 - 1;
        const e = Math.min(x - qx0, qx1 - x, y - qy0, qy1 - y);
        const gapRow = y < my ? qy1 - 1 : qy0 + 1, midX = Math.round((qx0 + qx1) / 2);
        if (e === 0) setG(x, y, GT.GRASS2);
        else if (e === 1) setG(x, y, (y === gapRow && x === midX) ? GT.GRASS2 : GT.HEDGE);
        else setG(x, y, GT.FLOWERS);
      }
    };
    parterre(168, 24, 182, 40); parterre(190, 24, 204, 40);
    // lago do jardim: nascente do rio
    disk(177, 42, 1.4, GT.WATER, 0.2);
    // cidade: ruas, praça central, cais e pontes
    for (let y = C.meio + 1; y < C.y1; y++) {
      for (let x = 185; x <= 187; x++) setG(x, y, GT.PLAZA);
      for (const x of RIO_X) setG(x, y, GT.WATER);
      for (const x of [175, 179]) setG(x, y, GT.PLAZA);
    }
    for (let x = C.x0 + 1; x < C.x1; x++) for (let y = 61; y <= 63; y++) if (!RIO_X.includes(x)) setG(x, y, GT.PLAZA);
    for (const y of [52, 72]) for (let x = C.x0 + 1; x < 185; x++) if (!RIO_X.includes(x)) setG(x, y, GT.PATH);
    disk(186, 62, 4.2, GT.PLAZA, 0.1);
    for (const y of [52, 61, 62, 63, 72]) for (const x of RIO_X) setG(x, y, GT.BRIDGE);
    // portões
    for (let x = 185; x <= 187; x++) { setG(x, C.meio, GT.PLAZA); setG(x, C.y1, GT.PLAZA); }
    for (let y = 61; y <= 63; y++) { setG(C.x0, y, GT.PLAZA); setG(C.x1, y, GT.PLAZA); }
    // o rio segue pelos campos até o mar
    for (let y = C.y1 + 1; y < 96; y++) for (const x of RIO_X) setG(x, y, GT.WATER);
    for (let y = C.y1 + 1; y < 96; y++) for (const x of [175, 179]) if (G(x, y) === GT.GRASS || G(x, y) === GT.GRASS2 || G(x, y) === GT.FLOWERS) setG(x, y, GT.SAND);

    // ---- Campos de Aurélia: plantações ----
    const farm = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setG(x, y, GT.FARM); };
    farm(166, 84, 173, 90); farm(194, 83, 202, 89); farm(181, 90, 184, 93);

    // ---- Pântano Sombrio: poças fundas e a ilha da rainha ----
    const trilhaP = [[214, 62], [217, 70], [221, 78], [222, 80]];
    for (let y = 58; y < 96; y++) for (let x = 207; x < MW; x++) {
      if (z(x, y) !== 'pantano') continue;
      const nz = hash2(x >> 1, y >> 1, 320) * 0.55 + hash2(x, y, 321) * 0.45;
      let near = false; for (let i = 0; i < trilhaP.length - 1; i++) if (segDist(x, y, ...trilhaP[i], ...trilhaP[i + 1]) < 2.5) near = true;
      const d = Math.hypot(x - 227, y - 85);
      if (!near && d > 8 && nz > 0.66) setG(x, y, GT.WATER);
      if (d > 5.2 && d < 7.6 && !(x < 227 && y < 85 && Math.abs((227 - x) - (85 - y)) < 2.2)) setG(x, y, GT.WATER);  // fosso com uma passagem a noroeste
    }
    disk(227, 85, 5, GT.MUD, 0.3);

    // ---- Lago Gélido ----
    for (let y = 8; y < 46; y++) for (let x = 210; x < MW - 2; x++) {
      const nx = (x - 223) / 9.5, ny = (y - 27) / 13.5, d = nx * nx + ny * ny + (hash2(x, y, 330) - 0.5) * 0.2;
      if (d < 1) setG(x, y, GT.ICE);
    }
    for (const [hx, hy, r] of [[218, 22, 1.3], [228, 31, 1.6], [221, 36, 1.1], [226, 19, 1.2]]) disk(hx, hy, r, GT.WATER, 0.4);
    // montanhas nevadas na borda leste e norte
    for (let y = 0; y < 60; y++) for (let x = 207; x < MW; x++) {
      if (z(x, y) !== 'gelo') continue;
      const nz = hash2(x >> 2, y >> 2, 335);
      if ((x >= MW - 3 || y < 2 || (x > 230 && nz > 0.45)) && G(x, y) !== GT.ICE) setG(x, y, GT.ROCK);
    }

    // ---- estradas ----
    const isLandE = t => t !== GT.WATER && t !== GT.WALL && t !== GT.HEDGE && t !== GT.REDROCK && t !== GT.ROCK && t !== GT.PLAZA && t !== GT.BRIDGE && t !== GT.ICE;
    const road = (pts, r = 1.05) => line(pts, r, GT.PATH, isLandE);
    road([[LESTE_X0, 94], [136, 90], [142, 84], [146, 77], [152, 70], [158, 65], [165, 62]]);
    road([[152, 70], [156, 63], [156, 57]]);                                   // para o desfiladeiro
    road([[142, 84], [154, 87], [164, 88], [186, 88], [186, 81]]);             // campos e portão sul
    road([[207, 62], [214, 62]]);
    road([[214, 62], [217, 54], [219, 47]]);                                   // lago gélido
    road([[214, 62], [217, 70], [221, 78], [222, 80]], 0.9);                    // pântano
    for (let y = 87; y <= 89; y++) for (const x of RIO_X) if (G(x, y) === GT.WATER) setG(x, y, GT.BRIDGE);
    // trilha no desfiladeiro mantém a areia vermelha (só garante passagem)
    for (const pts of vales) line(pts, 1.2, GT.REDSAND, t => t === GT.REDROCK);
    // entrada do desfiladeiro (sai da estrada da mata)
    line([[156, 60], [154, 53], [151, 46]], 1.6, GT.REDSAND, t => t !== GT.PATH);
    road([[156, 63], [154, 53], [151, 46], [146, 40]], 0.8);
    // trilhas da Mata Profunda (as árvores deixam um corredor em volta)
    road([[146, 77], [140, 74], [134, 67], [133, 60], [138, 56], [148, 58], [154, 62]], 0.6);
    road([[136, 90], [144, 92], [150, 89], [158, 84]], 0.6);
    road([[134, 67], [131, 76], [133, 86], [136, 90]], 0.6);
  },

  region(x, y, t) {
    const k = this.zona && this.zona[gi(x, y)];
    return LESTE_REG[k] !== undefined ? LESTE_REG[k] : 18;
  },

  /* ---------------- objetos ---------------- */
  objects(H) {
    const { addDecor, free, occupied, reserve, predio, fig, sign, chest, tree, nearType } = H;
    const W = World, z = (x, y) => this.zona[gi(x, y)];
    for (const [x, y] of Object.values(this.npcSpots)) if (inMap(x, y)) occupied[gi(x, y)] = 1;

    // castelo
    const cx0 = CASTELO.x0, cb = CASTELO.base, tiles = [];
    for (let y = cb - 14; y < cb; y++) for (let x = cx0; x < cx0 + CASTELO.w; x++) tiles.push([x, y]);
    addDecor('castelo', cx0, cb - 1, { tiles, x: (cx0 + CASTELO.w / 2) * T, y: cb * T, w: CASTELO.w * T });
    reserve(cx0, 0, cx0 + CASTELO.w - 1, cb - 1);
    // torres da muralha (cantos e portões)
    const C = CIDADE;
    for (const [x, y] of [[C.x0, C.y0], [C.x1, C.y0], [C.x0, C.meio], [C.x1, C.meio], [C.x0, C.y1], [C.x1, C.y1],
      [184, C.meio], [188, C.meio], [184, C.y1], [188, C.y1], [C.x0, 60], [C.x0, 64], [C.x1, 60], [C.x1, 64]]) addDecor('torre', x, y, { solid: true });
    // prédios da cidade
    predio('guilda', 190, 45);
    predio('ferraria', 193, 64, 160);
    const roofs = ['#c8553d', '#3d6fb0', '#5f8a4a', '#9a5ab0', '#c98a2e', '#b04a6a', '#4a8a8a'];
    let ri = 0;
    const casa = (x, y) => {
      const t = []; for (let dy = -2; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) t.push([x + dx, y + dy]);
      addDecor('house', x, y, { roof: roofs[ri++ % roofs.length], tiles: t }); reserve(x - 2, y - 4, x + 2, y);
    };
    for (const y of [50, 58, 69, 77]) { casa(171, y); casa(182, y); }
    casa(190, 72); casa(202, 58);
    // fonte da praça e altar de renascimento
    addDecor('fountain', 186, 62, { tiles: [[185, 61], [186, 61], [185, 62], [186, 62]], x: 186 * T, y: 63 * T });
    addDecor('shrine', 190, 66); W.respawns = [World.respawn, { x: 190.5 * T, y: 67.5 * T }];
    // guardas, moradores e espantalhos
    for (const [x, y, d] of [[184, 79, 0], [188, 79, 0], [168, 60, 2], [168, 64, 2], [204, 60, 1], [204, 64, 1], [184, 45, 0], [188, 45, 0]]) if (free(x, y)) fig('lutador', x, y, d);
    if (free(192, 60)) fig('conversa', 192, 60);
    if (free(189, 55)) fig('leitor', 189, 55);
    if (free(181, 65)) fig('mago2', 181, 65);
    if (free(183, 23)) fig('leitor2', 183, 23);
    for (const [x, y] of [[170, 87], [198, 86]]) { occupied[gi(x, y)] = 0; fig('boneco2', x, y); }
    // postes e bancos de flores
    for (let y = 47; y < 80; y += 5) for (const x of [184, 188]) if (free(x, y) && G(x, y) !== GT.PLAZA) addDecor('lamp', x, y);
    for (let y = 24; y < 43; y += 6) for (const x of [184, 188]) if (free(x, y)) addDecor('lamp', x, y);
    for (const [x, y] of [[180, 21], [192, 21], [174, 61], [198, 61]]) if (free(x, y)) addDecor('lamp', x, y);
    // cercas das plantações
    const cerca = (x0, y0, x1, y1) => {
      for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) if (free(x, y) && G(x, y) !== GT.PATH && x !== Math.round((x0 + x1) / 2)) addDecor('fence', x, y, { v: 0 });
      for (let y = y0 + 1; y < y1; y++) for (const x of [x0, x1]) if (free(x, y) && G(x, y) !== GT.PATH) addDecor('fence', x, y, { v: 1 });
    };
    cerca(165, 83, 174, 91); cerca(193, 82, 203, 90);

    // placas
    sign(84, 92, 'Leste: Estrada da Costa até a Cidadela de Aurélia. Caminho longo e perigoso (nível 10+). Na vila, o cocheiro Rui leva você de carroça.');
    sign(163, 60, 'Cidadela de Aurélia. Portão oeste. Bem-vindo, viajante!');
    sign(157, 57, 'Norte: Desfiladeiro Rubro. Orcs saqueadores (nível 13+).');
    sign(210, 60, 'Norte: Lago Gélido (nível 17+). Sul: Pântano Sombrio (nível 15+).');
    sign(189, 82, 'Campos de Aurélia. Cuidado com os javalis nas plantações.');

    // baús
    const ch = (id, x, y, loot) => { if (!W.solid[gi(x, y)] && !occupied[gi(x, y)]) chest(id, x, y, loot); };
    ch('c_mata', 134, 62, { gold: 150, items: [['pocao_grande', 3], ['botas_ferro', 1]] });
    ch('c_desfiladeiro', 132, 8, { gold: 220, items: [['pocao_suprema', 2], ['rubi_bruto', 2]] });
    ch('c_pantano', 232, 72, { gold: 260, items: [['escudo_rubro', 1], ['pocao_suprema', 2]] });
    ch('c_gelo', 214, 12, { gold: 320, items: [['gelo_eterno', 2], ['pocao_suprema', 3]] });

    // ervas na mata; cristais no desfiladeiro, no pântano e no lago
    for (const [x, y] of [[136, 70], [140, 74], [139, 69], [149, 88], [152, 90], [131, 61], [135, 58]]) {
      if (!free(x, y)) continue;
      W.nodes.push({ kind: 'herb', x: x * T + 8, y: y * T + 13, item: 'erva', ready: true, timer: 0 }); occupied[gi(x, y)] = 1;
    }
    const cristal = (x, y, v, item) => {
      for (let r = 0; r < 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const X = x + dx, Y = y + dy;
        if (free(X, Y) && !nearType(X, Y, 1, [GT.PATH])) { addDecor('crystal', X, Y, { v, glow: true }); W.nodes.push({ kind: 'crystal', x: X * T + 8, y: Y * T + 14, item, ready: true, timer: 0, solidNode: true }); return; }
      }
    };
    for (const [x, y] of [[143, 37], [151, 30], [137, 20], [150, 15], [134, 44]]) cristal(x, y, 2, 'rubi_bruto');
    for (const [x, y] of [[219, 50], [214, 30], [231, 26], [224, 44]]) cristal(x, y, 3, 'gelo_eterno');
    for (const [x, y] of [[214, 76], [230, 66], [219, 90]]) cristal(x, y, 4, 'lodo_toxico');

    // vegetação por zona
    for (let y = 0; y < MH; y++) for (let x = LESTE_X0; x < MW; x++) {
      if (!free(x, y)) continue;
      const t = G(x, y), k = z(x, y), h = hash2(x, y, 340), h2 = hash2(x, y, 341);
      if ([GT.PATH, GT.BRIDGE, GT.PLAZA, GT.SAND, GT.ICE, GT.FARM, GT.WATER, GT.MUD].includes(t)) continue;
      const border = x >= MW - 3 || y < 3;
      if (!border && nearType(x, y, 1, [GT.PATH, GT.BRIDGE, GT.PLAZA])) continue;
      if (k === 'mata') {
        if (Math.hypot(x - 138, y - 72) < 4 || Math.hypot(x - 150, y - 89) < 3) { if (h > .9) addDecor('bush', x, y, { v: (h2 * 3) | 0 }); continue; }
        if (h < 0.5) tree('forest', x, y, 4);
        else if (h < 0.57) addDecor('bush', x, y, { v: (h2 * 3) | 0 });
        else if (h < 0.585) tree('floor', x, y);
      } else if (k === 'desf' && t === GT.REDSAND) {
        if (h < 0.035) addDecor('cacto', x, y, { v: (h2 * 6) | 0 });
        else if (h < 0.05) addDecor('stone', x, y, { v: (h2 * 9) | 0 });
        else if (h < 0.06) tree('ruins', x, y);
      } else if (k === 'gelo' && t === GT.SNOW) {
        if (border || h < 0.07) addDecor('flora', x, y, { v: H.pick(['round', 'cone', 'tall', 'slender'], h2), pal: 5 });
        else if (h < 0.09) addDecor('bush', x, y, { v: (h2 * 3) | 0, neve: true });
        else if (h < 0.1) addDecor('stone', x, y, { v: (h2 * 5) | 0, neve: true });
      } else if (k === 'pantano' && t === GT.SWAMP) {
        if (border || h < 0.07) tree('ruins', x, y);
        else if (h < 0.1) addDecor('bush', x, y, { v: (h2 * 3) | 0 });
      } else if (k === 'campos' && (t === GT.GRASS || t === GT.GRASS2 || t === GT.FLOWERS)) {
        if (border || h < 0.035) tree('near', x, y, 1);
        else if (h < 0.05) addDecor('bush', x, y, { v: (h2 * 3) | 0 });
      } else if (k === 'castelo' && (t === GT.GRASS || t === GT.GRASS2)) {
        if (h < 0.12 && (x <= 170 || x >= 202 || y <= 8)) tree('near', x, y, 1);
      } else if (k === 'cidade' && (t === GT.GRASS || t === GT.GRASS2)) {
        if (h < 0.05) addDecor('bush', x, y, { v: (h2 * 3) | 0 });
      }
    }
  },

  /* ---------------- monstros ---------------- */
  spawns(sp) {
    const R = LESTE_REG;
    const put = (type, list, reg) => list.forEach(([x, y]) => sp(type, x, y, reg));
    put('caranguejo', [[96, 94], [108, 94], [120, 95]], 11);
    put('javali_selvagem', [[168, 92], [200, 92], [205, 84], [190, 93], [162, 86]], R.campos);
    put('slime_musgo', [[134, 66], [142, 66], [148, 80], [132, 82], [158, 76], [138, 90]], R.mata);
    put('orc_floresta', [[144, 60], [150, 64], [130, 74], [156, 84], [140, 79]], R.mata);
    put('espectro_mata', [[146, 92], [133, 88], [160, 70], [136, 56]], R.mata);
    put('toco_anciao', [[142, 72], [154, 92], [130, 66]], R.mata);
    put('orc_rubro', [[152, 46], [146, 38], [140, 30], [156, 32], [136, 22], [158, 22], [133, 42]], R.desf);
    put('slime_lava', [[148, 42], [138, 27], [157, 16], [132, 12], [142, 14]], R.desf);
    put('orc_xama', [[144, 16], [152, 14], [154, 28], [134, 34]], R.desf);
    sp('brakka', 148, 9, R.desf);
    put('slime_pantano', [[214, 70], [218, 66], [222, 74], [230, 70], [212, 88], [218, 92]], R.pantano);
    put('morto_vivo', [[216, 80], [224, 70], [232, 78], [212, 76], [230, 92]], R.pantano);
    put('bruxa', [[220, 86], [233, 86], [226, 92], [214, 84]], R.pantano);
    sp('rainha_charco', 227, 85, R.pantano);
    put('slime_gelo', [[216, 52], [212, 44], [220, 40], [214, 34], [230, 50], [212, 20]], R.gelo);
    put('troll_gelo', [[226, 48], [216, 26], [230, 36], [212, 10]], R.gelo);
    put('espectro_gelo', [[220, 30], [226, 22], [222, 16], [230, 14]], R.gelo);
    sp('rei_inverno', 223, 12, R.gelo);
  },
};
