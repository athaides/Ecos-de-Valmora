/* =========================================================
   02d-hero-sheet.js — herói montado em camadas (PNG do pacote de
   personagem base da CraftPix, menino e menina).
   As peças ficam em assets/heroi_base/<menino|menina>/:
     Sword_<anim>_<body|head|sword_back|sword_front|swing|red>.png
     Unarmed_<anim>_<body|head|red>.png
   Quadros de 64x64; 4 linhas = frente, esquerda, direita, costas;
   pé do personagem em x=32, y=44.

   O visual escolhido pelo jogador (S.look) recolore a pele, os olhos,
   desenha o cabelo e a roupa. Cada peça equipada (S.eq) muda o
   desenho: capacete, armadura, botas, escudo e a arma.
   Tudo é montado uma vez e guardado em cache por combinação.
   ========================================================= */

const HAIR_COUNT = 48;             // (folha antiga de cabelos, não usada mais)
/* peças enviadas pelo usuário (assets/heroi_base/pecas): reconstruídas da referência em PDF,
   animação de andar, 6 quadros x 4 direções, quadros de 64x64 alinhados ao corpo do pacote */
const PECAS = ['camiseta', 'calca', 'bota', 'cabelo_masculino', 'cabelo_feminino'];
const LOOK_OPTIONS = {
  corpo: [{ id: 'menino', name: 'Menino' }, { id: 'menina', name: 'Menina' }],
  pele: [
    { id: 'palida', name: 'Pálida', ramp: [[96, 62, 62], [140, 104, 104], [196, 160, 150], [220, 186, 172], [242, 214, 198], [252, 232, 218]] },
    { id: 'clara', name: 'Clara', ramp: [[89, 49, 46], [126, 86, 85], [165, 116, 108], [192, 138, 123], [233, 179, 142], [255, 202, 150]] },
    { id: 'media', name: 'Média', ramp: [[85, 45, 36], [121, 80, 72], [164, 111, 89], [190, 134, 95], [225, 178, 110], [246, 202, 116]] },
    { id: 'bronzeada', name: 'Bronzeada', ramp: [[78, 40, 28], [112, 66, 46], [150, 92, 60], [172, 110, 72], [198, 136, 88], [214, 156, 104]] },
    { id: 'morena', name: 'Morena', ramp: [[62, 32, 24], [92, 52, 36], [124, 74, 48], [142, 88, 58], [164, 108, 72], [184, 126, 86]] },
    { id: 'escura', name: 'Escura', ramp: [[40, 22, 18], [62, 36, 28], [86, 52, 38], [102, 64, 46], [122, 80, 58], [140, 96, 70]] },
  ],
  olhos: [
    { id: 'azul', name: 'Azuis', hex: '#3f6ad4' }, { id: 'verde', name: 'Verdes', hex: '#25aa53' }, { id: 'castanho', name: 'Castanhos', hex: '#9a6232' },
    { id: 'cinza', name: 'Cinza', hex: '#8a98ac' }, { id: 'violeta', name: 'Violeta', hex: '#9a5ad6' },
  ],
  cabelo: [{ id: 'masculino', name: 'Masculino' }, { id: 'feminino', name: 'Feminino' }],
};
const LOOK_LABELS = { corpo: 'Corpo', pele: 'Cor da pele', olhos: 'Cor dos olhos', cabelo: 'Cabelo' };
/* ordem das opções no criador */
const LOOK_ORDER = ['corpo', 'pele', 'olhos', 'cabelo'];
const DEFAULT_LOOK = { corpo: 'menino', pele: 'media', olhos: 'azul', cabelo: 'masculino' };
/* cores das peças (para as poses que a referência não mostra: ataque, corrida, morte) */
const PECA_CORES = { camiseta: '#4d836c', calca: '#57382b', bota: '#5b3830', cabelo_masculino: '#6c3b2d', cabelo_feminino: '#b76645' };

/* corrige um visual vindo do save (ou de qualquer lugar) */
function sanitizeLook(l) {
  const out = Object.assign({}, DEFAULT_LOOK);
  if (l && typeof l === 'object') for (const k in LOOK_OPTIONS) if (LOOK_OPTIONS[k].some(o => o.id === l[k])) out[k] = l[k];
  // saves antigos (outros cabelos): escolhe pelo corpo
  if (l && l.cabelo && !LOOK_OPTIONS.cabelo.some(o => o.id === l.cabelo)) out.cabelo = out.corpo === 'menina' ? 'feminino' : 'masculino';
  return out;
}
function randomLook() {
  const out = {};
  for (const k in LOOK_OPTIONS) out[k] = LOOK_OPTIONS[k][Math.floor(Math.random() * LOOK_OPTIONS[k].length)].id;
  return out;
}
const lookOpt = (k, id) => LOOK_OPTIONS[k].find(o => o.id === id) || LOOK_OPTIONS[k][0];

/* ---------- cores ---------- */
function hexRGB(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
/* 6 tons, do contorno ao brilho (mesma ordem da pele do pacote) */
function makeRamp(hex, metal) {
  const [r, g, b] = hexRGB(hex);
  const f = metal ? [0.34, 0.58, 0.76, 0.88, 1, 1.22] : [0.34, 0.56, 0.74, 0.86, 1, 1.14];
  return f.map((k, i) => {
    if (i === 0) return [Math.round(r * k * 0.8 + 18), Math.round(g * k * 0.8 + 10), Math.round(b * k * 0.8 + 16)];
    if (k <= 1) return [r * k, g * k, b * k].map(Math.round);
    const t = k - 1; return [r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t].map(Math.round);
  });
}

/* cores originais do pacote */
const AV_BASE = {
  menino: { skin: [[85, 45, 36], [121, 80, 72], [164, 111, 89], [190, 134, 95], [225, 178, 110], [246, 202, 116]], iris: [[63, 106, 212], [55, 74, 143]] },
  menina: { skin: [[89, 49, 46], [126, 86, 85], [165, 116, 108], [192, 138, 123], [233, 179, 142], [255, 202, 150]], iris: [[37, 170, 83], [34, 125, 86]] },
};
const AV_EYE_OTHER = [[210, 221, 232], [17, 11, 0], [0, 0, 0]];
const AV_SWORD = {
  outline: [57, 56, 69], grip: [[65, 49, 38], [130, 99, 68]], guard: [[233, 199, 97], [182, 147, 78]],
  blade: [[97, 99, 121], [113, 120, 143], [116, 133, 151], [132, 164, 186], [143, 173, 194], [171, 225, 242]],
  swing: [225, 234, 242],
};
const rgbKey = (r, g, b) => (r << 16) | (g << 8) | b;

/* ---------- como cada peça aparece ---------- */
const ARMOR_LOOKS = {
  armadura_couro: { torso: '#8a5a30', belt: '#3a2414', sleeves: true },
  armadura_ferro: { torso: '#aab4c6', belt: '#4a4a5a', sleeves: true, metal: true, shoulder: '#dfe6f0' },
  armadura_real:  { torso: '#d8b040', belt: '#7a2a2a', sleeves: true, metal: true, shoulder: '#fff0a8' },
};
const HELMET_LOOKS = {
  capacete_couro: { kind: 'cap', hex: '#8a5a30' },
  capacete_ferro: { kind: 'guard', hex: '#b8c2d2', metal: true },
  capacete_real:  { kind: 'full', hex: '#d8b040', metal: true, plume: '#c83a3a' },
  elmo_guardiao:  { kind: 'full', hex: '#6ab8c8', metal: true, plume: '#7ff6ff' },
};
const BOOT_LOOKS = { botas_couro: { hex: '#7a4a26', rows: 3 }, botas_ferro: { hex: '#9aa4b4', rows: 3, metal: true } };
const SHIELD_LOOKS = {
  escudo_madeira: { main: '#8a909c', rim: '#3e3e4c', mark: '#c8ced8' },
  escudo_real:    { main: '#3a5ab0', rim: '#c8a040', mark: '#f0d070' },
  escudo_rubro:   { main: '#a83228', rim: '#5a1a16', mark: '#e0a040' },
};
/* arma: lâmina, guarda, rastro do golpe. Cajado e arco reaproveitam o desenho da espada, em madeira */
const WEAPON_LOOKS = {
  espada_curta:   {},
  espada_ferro:   { blade: '#a8b2c0' },
  espada_rubra:   { blade: '#d04848', swing: '#ffb0a0' },
  espada_cristal: { blade: '#a676ec', guard: '#d8c8ff', swing: '#d8b8ff' },
  espada_aurea:   { blade: '#ecc456', guard: '#fff2b0', swing: '#fff0a0' },
  lamina_gelida:  { blade: '#9fe8ff', guard: '#e8fbff', swing: '#b8f4ff' },
  staff:          { blade: '#8a5a30', guard: '#6af0ff', outline: '#3a2414', swing: false },
  bow:            { blade: '#9a6a3a', guard: '#efe6c8', outline: '#3a2414', swing: false },
};
function weaponLook(id) {
  if (!id || !ITEMS[id]) return null;
  if (WEAPON_LOOKS[id]) return WEAPON_LOOKS[id];
  const w = ITEMS[id].weapon;
  return WEAPON_LOOKS[w] || (w === 'swordIron' ? WEAPON_LOOKS.espada_ferro : {});
}

const AV_ANIMS = ['idle', 'walk', 'attack', 'hurt', 'death', 'walk_attack', 'run', 'run_attack'];
const AV_ATTACKS = new Set(['attack', 'walk_attack', 'run_attack']);

const HeroAvatar = {
  FRAME: 64, FOOT_X: 32, FOOT_Y: 44,
  img: {}, px: {}, pending: 0, loaded: false, cache: new Map(), counts: {},
  files(corpo) {
    const f = [];
    for (const a of AV_ANIMS) {
      for (const p of ['body', 'head', 'sword_back', 'sword_front']) f.push(`Sword_${a}_${p}`);
      if (AV_ATTACKS.has(a)) f.push(`Sword_${a}_swing`);
      if (a === 'hurt' || a === 'death') f.push(`Sword_${a}_red`, `Unarmed_${a}_red`);
      if (!AV_ATTACKS.has(a)) f.push(`Unarmed_${a}_body`, `Unarmed_${a}_head`);
    }
    return f;
  },
  load() {
    const urls = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    for (const corpo of ['menino', 'menina']) {
      this.img[corpo] = {}; this.px[corpo] = {};
      for (const f of this.files(corpo)) {
        const url = urls[`heroi_base/${corpo}/${f}.png`];
        if (!url) continue;
        const im = new Image(); this.pending++;
        im.onload = () => {
          const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
          const x = c.getContext('2d'); x.drawImage(im, 0, 0);
          this.px[corpo][f] = x.getImageData(0, 0, im.width, im.height);
          this.img[corpo][f] = im;
          if (--this.pending === 0) this.finish();
        };
        im.onerror = () => { if (--this.pending === 0) this.finish(); };
        im.src = url;
      }
    }
    this.pecas = {};
    for (const nome of PECAS) {
      const u = urls[`heroi_base/pecas/Walk_${nome}.png`]; if (!u) continue;
      const im = new Image(); this.pending++;
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        this.pecas[nome] = x.getImageData(0, 0, im.width, im.height);
        if (--this.pending === 0) this.finish();
      };
      im.onerror = () => { if (--this.pending === 0) this.finish(); };
      im.src = u;
    }
    if (this.pending === 0) this.finish();
  },
  /* miniatura do cabelo (vista de frente), para o criador */
  hairThumb(id, colorId) {
    const key = id + '|' + colorId; this.thumbs = this.thumbs || new Map();
    if (this.thumbs.has(key)) return this.thumbs.get(key);
    const c = document.createElement('canvas'); c.width = 16; c.height = 24;
    const hi = hairIndex(id);
    if (this.hair && hi >= 0) {
      const ramp = makeRamp(lookOpt('corCabelo', colorId).hex), img = c.getContext('2d').createImageData(16, 24);
      const g = Math.floor(hi / 8), col = hi % 8, sx = col * 16, sy = g * 3 * 32, d = this.hair.data, W = this.hair.width;
      for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) {
        const i = ((sy + y) * W + sx + x) * 4; if (!d[i + 3]) continue;
        const cc = hairTint(d[i], this.hairNorm[hi], ramp), o = (y * 16 + x) * 4;
        img.data[o] = cc[0]; img.data[o + 1] = cc[1]; img.data[o + 2] = cc[2]; img.data[o + 3] = 255;
      }
      c.getContext('2d').putImageData(img, 0, 0);
    }
    this.thumbs.set(key, c); return c;
  },
  finish() {
    this.loaded = ['menino', 'menina'].every(c => this.files(c).every(f => this.px[c][f])) && PECAS.every(n => this.pecas && this.pecas[n]);
    if (this.loaded) for (const a of AV_ANIMS) this.counts[a] = Math.floor(this.px.menino[`Sword_${a}_body`].width / this.FRAME);
    this.cache.clear();
    if (this.onReady) this.onReady();
  },
  ready() { return this.loaded; },
  frames(anim) { return this.counts[anim] || 1; },

  keyOf(look, eq, anim) {
    return [anim, look.corpo, look.pele, look.cabelo, look.olhos,
      eq.arma, eq.armadura, eq.capacete, eq.botas, eq.escudo].join('|');
  },
  sheet(look, eq, anim) {
    const key = this.keyOf(look, eq, anim);
    let c = this.cache.get(key);
    if (!c) {
      if (this.cache.size > 60) this.cache.clear();
      c = this.compose(look, eq, anim); this.cache.set(key, c);
    }
    return c;
  },
  /* desenha um quadro com o pé em (x, y) */
  draw(ctx, anim, frame, dir, x, y, look, eq) {
    look = look || S.look || DEFAULT_LOOK; eq = eq || S.eq;
    const c = this.sheet(look, eq, anim), F = this.FRAME;
    // algumas direções têm menos quadros (ex.: parado de costas só tem 4)
    const n = (c.rowFrames && c.rowFrames[dir]) || this.frames(anim);
    const f = anim === 'idle' || anim === 'walk' || anim === 'run' ? Math.floor(frame) % n : clamp(Math.floor(frame), 0, n - 1);
    ctx.drawImage(c, f * F, dir * F, F, F, Math.round(x - this.FOOT_X), Math.round(y - this.FOOT_Y), F, F);
  },

  /* ---------- montagem de uma folha inteira (uma animação) ---------- */
  compose(look, eq, anim) {
    look = sanitizeLook(look);
    const P = this.px[look.corpo], base = AV_BASE[look.corpo], F = this.FRAME;
    const armed = !!(eq.arma && ITEMS[eq.arma]);
    const set = armed || AV_ATTACKS.has(anim) ? 'Sword' : 'Unarmed';
    const body = P[`${set}_${anim}_body`], head = P[`${set}_${anim}_head`];
    const W = body.width, H = body.height;
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const octx = out.getContext('2d');

    // tabelas de cor
    const skinIdx = new Map(base.skin.map((c, i) => [rgbKey(...c), i]));
    const skin = lookOpt('pele', look.pele).ramp;
    const eyeHex = hexRGB(lookOpt('olhos', look.olhos).hex);
    const iris = [eyeHex, eyeHex.map(v => Math.round(v * 0.62))];
    const irisIdx = new Map(base.iris.map((c, i) => [rgbKey(...c), i]));
    const eyeOther = new Set(AV_EYE_OTHER.map(c => rgbKey(...c)));
    const armor = ARMOR_LOOKS[eq.armadura] || null;
    const clothRamp = makeRamp(PECA_CORES.camiseta), estilo = 'camisa';
    const torsoRamp = armor ? makeRamp(armor.torso, armor.metal) : clothRamp;
    const shirtRamp = makeRamp('#e6e0d0');
    const skirt = estilo === 'vestido' || estilo === 'manto';
    const beltRamp = makeRamp(armor ? armor.belt : '#4a3020');
    const pantsRamp = makeRamp(PECA_CORES.calca);
    const boot = BOOT_LOOKS[eq.botas] || null;
    const shoeRamp = boot ? makeRamp(boot.hex, boot.metal) : makeRamp(PECA_CORES.bota);
    const shoeRows = boot ? boot.rows : 2;
    const helmet = HELMET_LOOKS[eq.capacete] || null;
    const hairNome = 'cabelo_' + look.cabelo, hairRamp = makeRamp(PECA_CORES[hairNome]);
    const helmRamp = helmet ? makeRamp(helmet.hex, helmet.metal) : null;
    const shield = anim !== 'death' && SHIELD_LOOKS[eq.escudo] || null;

    const bodyOut = new ImageData(W, H), headOut = new ImageData(W, H), extra = new ImageData(W, H), shieldOut = new ImageData(W, H), hairBack = new ImageData(W, H);
    const put = (img, x, y, c, a = 255) => { const i = (y * W + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = a; };
    const bd = body.data, hd = head.data;

    for (let row = 0; row < H / F; row++) for (let fx = 0; fx < W / F; fx++) {
      const ox = fx * F, oy = row * F;
      const bb = bbox(bd, W, ox, oy, F), hb = bbox(hd, W, ox, oy, F);
      /* ----- corpo: pele, roupa, cinto, calça, sapato ----- */
      if (bb) {
        const vertical = bb.h >= bb.w * 0.9;
        const headFirst = !hb || (hb.cx < bb.cx);
        const len = vertical ? bb.h : bb.w;
        const torsoN = Math.round(len * 0.5), shoeN = shoeRows;
        // centro das pernas (para achar as mãos)
        let sx = 0, sn = 0;
        for (let y = bb.y0; y < bb.y1; y++) for (let x = bb.x0; x < bb.x1; x++) {
          const p = vertical ? y - bb.y0 : (headFirst ? x - bb.x0 : bb.x1 - 1 - x);
          if (p >= torsoN && bd[(y * W + x) * 4 + 3]) { sx += vertical ? x : y; sn++; }
        }
        const cx = sn ? sx / sn : (vertical ? bb.cx : bb.cy);
        for (let y = bb.y0; y < bb.y1; y++) for (let x = bb.x0; x < bb.x1; x++) {
          const i = (y * W + x) * 4; if (!bd[i + 3]) continue;
          const k = skinIdx.get(rgbKey(bd[i], bd[i + 1], bd[i + 2]));
          if (k === undefined) { put(bodyOut, x, y, [bd[i], bd[i + 1], bd[i + 2]], bd[i + 3]); continue; }
          const p = vertical ? y - bb.y0 : (headFirst ? x - bb.x0 : bb.x1 - 1 - x);
          const side = Math.abs((vertical ? x : y) - cx);
          let ramp = skin;
          const legs = len - shoeN - torsoN - 1;                  // linhas de calça
          if (p < torsoN) {
            const hand = p >= torsoN - 2 && side > 3.2;
            // mangas de acordo com a roupa inicial (a armadura cobre os braços)
            const bareArm = !armor && (estilo === 'regata' ? side > 2.4 && p >= 1 : estilo === 'camisa' || estilo === 'manto' ? false : side > 3.2 && p >= 2);
            if (!hand && !bareArm) ramp = !armor && estilo === 'colete' && side <= 1.2 ? shirtRamp : torsoRamp;
            if (armor && armor.shoulder && p <= 1 && side > 2.2 && k >= 3) { put(bodyOut, x, y, hexRGB(armor.shoulder), 255); continue; }
          } else if (p === torsoN) ramp = side > 3.2 ? skin : (!armor && estilo === 'vestido' ? clothRamp : beltRamp);
          else if (p >= len - shoeN) ramp = shoeRamp;
          else if (skirt && (estilo === 'manto' || p - torsoN <= Math.ceil(legs * 0.6))) ramp = clothRamp;   // saia / manto
          else if (estilo === 'vestido') ramp = skin;
          else ramp = pantsRamp;
          put(bodyOut, x, y, ramp[k], bd[i + 3]);
        }
        /* ----- peças enviadas (calça, bota, camiseta) por cima do corpo -----
           A referência só tem a animação de andar: para cada quadro, usa o quadro de andar
           (mesma direção) cujo corpo mais se parece com o deste quadro, recortado no contorno do corpo. */
        if (vertical && !(anim === 'death' && fx >= 2)) {
          const wb = P.Unarmed_walk_body, wd = wb.data, WW = wb.width;
          let best = null;
          for (let wf = 0; wf < 6; wf++) {
            const wbb = bbox(wd, WW, wf * F, row * F, F); if (!wbb) continue;
            const bx = Math.round((bb.x0 + bb.x1) / 2 - ox - ((wbb.x0 + wbb.x1) / 2 - wf * F)), by = (bb.y1 - oy) - (wbb.y1 - row * F);
            for (let dy = by - 1; dy <= by + 1; dy++) for (let dx = bx - 1; dx <= bx + 1; dx++) {
              let inter = 0, uni = 0;
              for (let v = 0; v < F; v++) for (let u = 0; u < F; u++) {
                const a = wd[((row * F + v) * WW + wf * F + u) * 4 + 3] > 0;
                const X = ox + u + dx, Y = oy + v + dy;
                const b = X >= ox && X < ox + F && Y >= oy && Y < oy + F && bd[(Y * W + X) * 4 + 3] > 0;
                if (a && b) inter++; if (a || b) uni++;
              }
              const iou = uni ? inter / uni : 0;
              if (!best || iou > best.iou) best = { iou, wf, dx, dy };
            }
          }
          if (best && best.iou >= 0.55) {
            const near = (X, Y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x2 = X + i, y2 = Y + j; if (x2 >= ox && x2 < ox + F && y2 >= oy && y2 < oy + F && bd[(y2 * W + x2) * 4 + 3]) return true; } return false; };
            const camadas = ['calca'].concat(boot ? [] : ['bota']).concat(armor ? [] : ['camiseta']);
            for (const nome of camadas) {
              const L = this.pecas[nome], ld = L.data, LW = L.width;
              for (let v = 0; v < F; v++) for (let u = 0; u < F; u++) {
                const si = ((row * F + v) * LW + best.wf * F + u) * 4; if (!ld[si + 3]) continue;
                const X = ox + u + best.dx, Y = oy + v + best.dy;
                if (X < ox || X >= ox + F || Y < oy || Y >= oy + F || !near(X, Y)) continue;
                put(bodyOut, X, Y, [ld[si], ld[si + 1], ld[si + 2]]);
              }
            }
          }
        }
        /* ----- escudo (no braço livre) ----- */
        if (shield && vertical) {
          const sx0 = row === 0 ? bb.x1 - 4 : row === 1 ? Math.round(cx) - 1 : row === 2 ? Math.round(cx) - 4 : bb.x0 - 2;
          drawShield(shieldOut, W, sx0, bb.y0 + 2, shield, row === 3);
        }
      }
      /* ----- cabeça: pele, olhos, cabelo ou capacete ----- */
      if (hb) {
        let eyeTop = 1e9;
        for (let y = hb.y0; y < hb.y1; y++) for (let x = hb.x0; x < hb.x1; x++) {
          const i = (y * W + x) * 4; if (!hd[i + 3]) continue;
          const key = rgbKey(hd[i], hd[i + 1], hd[i + 2]);
          if (irisIdx.has(key) || key === rgbKey(210, 221, 232)) eyeTop = Math.min(eyeTop, y);
        }
        const back = eyeTop === 1e9;
        const L = hb.x0, R = hb.x1 - 1, Tp = hb.y0, B = hb.y1 - 1, w = R - L + 1;
        const facing = back ? 3 : row === 3 ? 0 : row;           // 0 frente, 1 esquerda, 2 direita, 3 costas
        const isBack = (x) => facing === 1 ? x > L + w * 0.5 : facing === 2 ? x < L + w * 0.5 : false;
        const hi = 0;                                            // sempre tem cabelo (masculino ou feminino)
        // cabeça deitada (quadros de morte): o desenho do cabelo não serve, então pinta o topo da cabeça
        const lying = hb.w > hb.h + 1 || (anim === 'death' && fx >= 2);
        const useSprite = hi >= 0 && !lying;
        const inHair = (x, y) => {
          if (hi < 0 || useSprite) return false;
          if (facing === 3) return y <= B - 3;
          if (y < eyeTop - 1) return true;
          return facing !== 0 && isBack(x) && y <= B - 3;
        };
        const helmLow = Tp + Math.round((B - Tp) * 0.62);
        const inHelm = (x, y) => {
          if (!helmet) return false;
          if (helmet.kind === 'full') return true;
          if (facing === 3) return y <= helmLow;
          if (y < eyeTop - 1) return true;
          if (facing !== 0 && isBack(x) && y <= helmLow) return true;
          if (helmet.kind === 'guard' && ((facing === 0 && (x <= L + 1 || x >= R - 1)) || (facing !== 0 && isBack(x))) && y < eyeTop + 3) return true;
          return false;
        };
        /* linha de baixo do capacete: o cabelo só aparece abaixo dela */
        const capLine = x => facing === 3 || (facing !== 0 && isBack(x)) ? helmLow : eyeTop - 2;
        for (let y = hb.y0; y < hb.y1; y++) for (let x = hb.x0; x < hb.x1; x++) {
          const i = (y * W + x) * 4; if (!hd[i + 3]) continue;
          const key = rgbKey(hd[i], hd[i + 1], hd[i + 2]);
          const k = skinIdx.get(key);
          if (helmet && inHelm(x, y)) {
            // visor do elmo fechado: faixa escura na altura dos olhos
            if (helmet.kind === 'full' && !back && y >= eyeTop && y <= eyeTop + 1 && x > L + 1 && x < R - 1) { put(headOut, x, y, [26, 20, 32]); continue; }
            const kk = k !== undefined ? k : (irisIdx.has(key) || eyeOther.has(key) ? 2 : 3);
            put(headOut, x, y, helmRamp[kk]); continue;
          }
          if (irisIdx.has(key)) { put(headOut, x, y, iris[irisIdx.get(key)]); continue; }
          if (k === undefined) { put(headOut, x, y, [hd[i], hd[i + 1], hd[i + 2]], hd[i + 3]); continue; }
          if (inHair(x, y) && (!helmet || helmet.kind !== 'full')) { put(headOut, x, y, hairRamp[k]); continue; }
          put(headOut, x, y, skin[k], hd[i + 3]);
        }
        /* ----- cabelo enviado (assets/heroi_base/pecas): o desenho do quadro 0 de andar da mesma
           direção, preso na cabeça (mesma distância do topo e do centro da cabeça) ----- */
        if (useSprite && !(helmet && helmet.kind === 'full')) {
          const Hh = this.pecas[hairNome], hdd = Hh.data, HW = Hh.width;
          const wh = P.Unarmed_walk_head, whb = bbox(wh.data, wh.width, 0, row * F, F);
          if (whb) {
            const dx = Math.round((hb.x0 + hb.x1) / 2 - ox - (whb.x0 + whb.x1) / 2), dy = (hb.y0 - oy) - (whb.y0 - row * F);
            for (let v = 0; v < F; v++) for (let u = 0; u < F; u++) {
              const si = ((row * F + v) * HW + u) * 4; if (!hdd[si + 3]) continue;
              const X = ox + u + dx, Y = oy + v + dy;
              if (X < ox || X >= ox + F || Y < oy || Y >= oy + F) continue;
              if (helmet && Y <= capLine(X)) continue;
              put(extra, X, Y, [hdd[si], hdd[si + 1], hdd[si + 2]]);
            }
          }
        }
        /* ----- pluma e topo do elmo ----- */
        const cxh = Math.round((L + R) / 2);
        if (helmet && helmet.plume && anim !== 'death') {
          const pl = makeRamp(helmet.plume);
          for (let d = 1; d <= 3; d++) { put(extra, cxh, Tp - d, pl[d === 3 ? 0 : 4]); put(extra, cxh - 1, Tp - d + 1, pl[d === 3 ? 0 : 3]); }
          put(extra, cxh + 1, Tp - 1, pl[0]); put(extra, cxh - 2, Tp, pl[0]);
        } else if (helmet && helmet.kind !== 'cap' && anim !== 'death') {
          put(extra, cxh, Tp - 1, helmRamp[0]); put(extra, cxh - 1, Tp - 1, helmRamp[0]);
        }
      }
    }

    /* ----- arma ----- */
    let swBack = null, swFront = null, swing = null;
    if (armed) {
      const wl = weaponLook(eq.arma);
      swBack = recolorWeapon(P[`Sword_${anim}_sword_back`], wl);
      swFront = recolorWeapon(P[`Sword_${anim}_sword_front`], wl);
      if (AV_ATTACKS.has(anim) && wl.swing !== false) swing = recolorSwing(P[`Sword_${anim}_swing`], wl.swing);
    }
    const red = (anim === 'hurt' || anim === 'death') ? P[`${set}_${anim}_red`] : null;

    // camadas, de trás para frente
    const layer = (img) => { if (!img) return; const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(img, 0, 0); octx.drawImage(c, 0, 0); };
    layer(hairBack); layer(swBack); layer(bodyOut); layer(shieldOut); layer(swFront); layer(headOut); layer(extra); layer(red); layer(swing);
    // quantos quadros cada direção tem de verdade (quadros vazios no fim são ignorados)
    const od = octx.getImageData(0, 0, W, H).data;
    out.rowFrames = [];
    for (let row = 0; row < H / F; row++) {
      let last = 0;
      for (let fx = 0; fx < W / F; fx++) {
        let any = false;
        for (let y = row * F; y < row * F + F && !any; y++) for (let x = fx * F; x < fx * F + F; x++) if (od[(y * W + x) * 4 + 3]) { any = true; break; }
        if (any) last = fx + 1;
      }
      out.rowFrames.push(last || W / F);
    }
    return out;
  },
};

/* cabelo: 'hN' -> índice N-1 na folha (ou -1 = careca) */
function hairIndex(id) { const n = /^h(\d+)$/.exec(id || ''); const i = n ? +n[1] - 1 : -1; return i >= 0 && i < HAIR_COUNT ? i : -1; }
/* tons de cinza de cada estilo (as três vistas), do mais escuro (contorno) ao mais claro (brilho).
   Assim estilos claros e escuros pintam qualquer cor por igual. */
function hairNormalize(img) {
  const out = [], d = img.data, W = img.width;
  for (let h = 0; h < HAIR_COUNT; h++) {
    const g = Math.floor(h / 8), col = h % 8, cnt = new Map(); let total = 0;
    for (let y = g * 96; y < g * 96 + 96; y++) for (let x = col * 16; x < col * 16 + 16; x++) {
      const i = (y * W + x) * 4; if (d[i + 3]) { cnt.set(d[i], (cnt.get(d[i]) || 0) + 1); total++; }
    }
    // equalização: cada tom vale a fração de pixels mais escuros que ele
    const lv = [...cnt.keys()].sort((a, b) => a - b), m = new Map(); let acc = 0;
    for (const v of lv) { const c = cnt.get(v); m.set(v, lv.length > 1 ? (acc + c / 2) / total : 0.6); acc += c; }
    out.push(m);
  }
  return out;
}
function hairTint(g, norm, ramp) {
  const l = norm.has(g) ? norm.get(g) : 0.6;
  const pos = clamp(l, 0, 1) * 5, i = Math.min(4, Math.floor(pos)), t = pos - i, a = ramp[i], b = ramp[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round);
}

/* caixa dos pixels visíveis de um quadro */
function bbox(d, W, ox, oy, F) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = oy; y < oy + F; y++) for (let x = ox; x < ox + F; x++) if (d[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  return { x0, y0, x1: x1 + 1, y1: y1 + 1, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
function recolorWeapon(src, wl) {
  if (!src) return null;
  const out = new ImageData(src.width, src.height), s = src.data, d = out.data;
  const blade = wl.blade ? makeRamp(wl.blade, true) : null, guard = wl.guard ? hexRGB(wl.guard) : null, outline = wl.outline ? hexRGB(wl.outline) : null;
  const bladeIdx = new Map(AV_SWORD.blade.map((c, i) => [rgbKey(...c), i]));
  const guardIdx = new Map(AV_SWORD.guard.map((c, i) => [rgbKey(...c), i]));
  const outKey = rgbKey(...AV_SWORD.outline);
  for (let i = 0; i < s.length; i += 4) {
    if (!s[i + 3]) continue;
    const key = rgbKey(s[i], s[i + 1], s[i + 2]);
    let c = [s[i], s[i + 1], s[i + 2]];
    if (blade && bladeIdx.has(key)) c = blade[bladeIdx.get(key)];
    else if (guard && guardIdx.has(key)) c = guardIdx.get(key) === 0 ? guard : guard.map(v => Math.round(v * 0.72));
    else if (outline && key === outKey) c = outline;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = s[i + 3];
  }
  return out;
}
function recolorSwing(src, hex) {
  if (!src) return null;
  const out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
  if (!hex) return out;
  const c = hexRGB(hex), d = out.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
  return out;
}
/* escudo pequeno 6x7: borda, cor e um brasão */
function drawShield(img, W, x0, y0, sh, behind) {
  const shape = ['.OOOO.', 'OAAAAO', 'OABBAO', 'OAAAAO', 'OAAAAO', '.OAAO.', '..OO..'];
  const rim = hexRGB(sh.rim), main = hexRGB(sh.main), mark = hexRGB(sh.mark), dark = main.map(v => Math.round(v * 0.75));
  for (let y = 0; y < shape.length; y++) for (let x = 0; x < 6; x++) {
    const ch = shape[y][x]; if (ch === '.') continue;
    let c = ch === 'O' ? rim : ch === 'B' ? (behind ? dark : mark) : (x >= 3 ? dark : main);
    const i = ((y0 + y) * W + x0 + x) * 4; if (i < 0 || i >= img.data.length) continue;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  }
}

/* nome antigo usado em outros arquivos */
const HeroSheet = { load() { HeroAvatar.load(); } };
