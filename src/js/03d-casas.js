/* =========================================================
   03d-casas.js — entrar nas casas.
   Cada casa com porta ganha um cômodo por dentro. Os cômodos
   ficam numa área do mapa que antes era mar (sudeste, longe de
   tudo) e, quando o herói está dentro, o resto do mapa fica
   preto. Para entrar: chegue na porta e aperte E (ou clique).
   Para sair: ande pela porta de baixo do cômodo.
   Os móveis são desenhados aqui mesmo (arte original).
   ========================================================= */

const CASAS_ZONA = { x: 131, y: 99, passoX: 14, passoY: 13, porLinha: 7 };

/* cômodos: 12 x 10 tiles, porta embaixo no meio (x 6). Móveis: [tipo, x, y, opções] */
const CASA_MODELOS = {
  cabana: {
    nome: 'Cabana da Ondina', chao: '#9a6a3c', parede: '#7d8a5a',
    moveis: [
      ['estante', 1, 2], ['estante', 2, 2], ['lareira', 4, 2], ['ervas', 6, 1], ['janela', 8, 1], ['ervas', 10, 1],
      ['cama', 10, 3, { cor: '#4a8a44' }], ['vaso', 9, 2], ['caldeirao', 4, 4], ['mesa', 6, 4], ['cadeira', 8, 4],
      ['tapete', 3, 6, { w: 4, h: 2, cor: '#7a4a9a' }], ['vaso', 1, 8], ['barril', 10, 7], ['caixote', 10, 8], ['vaso', 1, 5],
    ],
    morador: ['leitor', 8, 7],
  },
  familia: {
    nome: 'Casa da Vila', chao: '#a8743f', parede: '#b0604a',
    moveis: [
      ['janela', 2, 1], ['lareira', 5, 2], ['quadro', 7, 1], ['janela', 9, 1], ['armario', 1, 2], ['estante', 3, 2],
      ['cama', 9, 3, { cor: '#3d68a8' }], ['cama', 10, 3, { cor: '#b84040' }],
      ['tapete', 4, 4, { w: 4, h: 3, cor: '#b84040' }], ['mesa', 4, 5], ['cadeira', 3, 5], ['cadeira', 7, 5],
      ['vaso', 1, 8], ['barril', 10, 8], ['caixote', 1, 6],
    ],
    bau: [10, 6, 'c_casa_vila', { gold: 20, items: [['pocao', 1], ['erva', 3]] }],
    morador: ['conversa', 8, 7],
  },
  quarto: {
    nome: 'Casa da Cidadela', chao: '#8a5a30', parede: '#4a6a9a',
    moveis: [
      ['estante', 1, 2], ['estante', 2, 2], ['quadro', 4, 1], ['janela', 6, 1], ['janela', 9, 1],
      ['cama', 10, 3, { cor: '#7a4a9a' }], ['vaso', 8, 2], ['mesa', 2, 5], ['cadeira', 4, 5],
      ['tapete', 5, 4, { w: 4, h: 3, cor: '#3d68a8' }], ['armario', 10, 6], ['vaso', 1, 8], ['caixote', 10, 8],
    ],
    morador: ['leitor', 7, 6],
  },
  oficina: {
    nome: 'Casa da Cidadela', chao: '#9a7048', parede: '#8a7a5a',
    moveis: [
      ['janela', 3, 1], ['ervas', 6, 1], ['janela', 9, 1], ['armario', 1, 2], ['estante', 2, 2], ['lareira', 10, 2],
      ['balcao', 4, 4], ['barril', 1, 5], ['barril', 1, 6], ['caixote', 10, 5], ['caixote', 10, 6], ['caixote', 9, 6],
      ['cama', 1, 8, { cor: '#d0702a' }], ['tapete', 4, 6, { w: 4, h: 2, cor: '#4a8a44' }], ['vaso', 10, 8],
    ],
    morador: ['cliente', 5, 3],
  },
};

const Casas = {
  rooms: [],          // { id, modelo, x0, y0, w, h, porta: [tx, ty], fora: [px, py] }
  busy: false,

  /* posição do cômodo i na área reservada */
  slot(i) { return [CASAS_ZONA.x + (i % CASAS_ZONA.porLinha) * CASAS_ZONA.passoX, CASAS_ZONA.y + Math.floor(i / CASAS_ZONA.porLinha) * CASAS_ZONA.passoY]; },

  /* lista de casas com porta: [modelo, x e y do tile da porta (do lado de fora)] */
  casas() {
    const list = [['cabana', 29, 106], ['familia', 58, 79]];
    const cid = ['quarto', 'oficina', 'familia', 'quarto', 'oficina', 'quarto', 'familia', 'oficina'];
    let k = 0;
    for (const y of [50, 58, 69, 77]) for (const x of [171, 182]) list.push([cid[k++], x, y]);
    return list;
  },

  /* chão e paredes dos cômodos (chamado na geração do mapa, antes da solidez) */
  ground() {
    this.rooms = [];
    this.casas().forEach(([modelo, dx, dy], i) => {
      const [x0, y0] = this.slot(i), w = 12, h = 10;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        const wall = y <= y0 + 1 || y === y0 + h - 1 || x === x0 || x === x0 + w - 1;
        setG(x, y, wall ? GT.INWALL : GT.FLOOR);
      }
      setG(x0 + 6, y0 + h - 1, GT.FLOOR);                       // vão da porta
      this.rooms.push({ id: i, modelo, x0, y0, w, h, porta: [x0 + 6, y0 + h - 1], fora: [dx, dy] });
    });
  },
  regionOf(r) { return r.modelo === 'cabana' ? 20 : r.modelo === 'familia' && r.id === 1 ? 21 : 22; },
  roomAtTile(x, y) { for (const r of this.rooms) if (x >= r.x0 && x < r.x0 + r.w && y >= r.y0 && y < r.y0 + r.h) return r; return null; },
  roomAt(px, py) { return this.roomAtTile(Math.floor(px / T), Math.floor(py / T)); },
  isInterior(i) { return !!this.roomAtTile(i % MW, (i / MW) | 0); },

  /* móveis, moradores, baús e as portas */
  objects({ addDecor, reserve, chest, fig, occupied }) {
    const W = World;
    // casa da vila: abre uma passagem ao lado do barril para chegar na varanda
    W.solid[gi(60, 81)] = 0;
    for (const r of this.rooms) {
      const M = CASA_MODELOS[r.modelo], X = r.x0, Y = r.y0;
      for (const [tipo, mx, my, o = {}] of M.moveis) {
        const tx = X + mx, ty = Y + my, info = MOVEIS[tipo];
        const tiles = [];
        if (info.solid !== false) for (let dy = 0; dy < (info.th || 1); dy++) for (let dx = 0; dx < (info.tw || 1); dx++) tiles.push([tx + dx, ty - dy]);
        const d = addDecor('movel', tx, ty, Object.assign({ tipo, tiles, solid: info.solid !== false, seed: tx * 7 + ty }, o));
        if (info.tw === 2) d.x = (tx + 1) * T;
        if (info.tw === 3) d.x = tx * T + T * 1.5;
        if (tipo === 'tapete') { d.x = tx * T + 2; d.y = ty * T + 2; d.w2 = o.w; d.h2 = o.h; }
        if (info.parede) d.y = (Y + 2) * T - 1;                 // fica na parede (atrás de tudo do chão)
        if (info.solid === false) for (let dy = 0; dy < (o.h || 1); dy++) for (let dx = 0; dx < (o.w || 1); dx++) occupied[gi(tx + dx, ty + dy)] = 1;
      }
      if (M.morador) fig(M.morador[0], X + M.morador[1], Y + M.morador[2], 0);
      if (M.bau && r.id === 1) chest(M.bau[2], X + M.bau[0], Y + M.bau[1], M.bau[3]);
      reserve(X, Y, X + r.w - 1, Y + r.h - 1);
      // porta de fora (entrar)
      const [fx, fy] = r.fora;
      W.nodes.push({ kind: 'porta', room: r.id, x: fx * T + 8, y: fy * T + 15 });
    }
  },

  /* entrar e sair, com a tela escurecendo */
  go(x, y, dir) {
    if (this.busy) return;
    this.busy = true;
    const f = document.getElementById('fade'); const p = S.player;
    p.path = null; p.pending = null; S.target = null; p.chase = false;
    if (f) f.classList.add('on');
    Sfx.click();
    setTimeout(() => {
      p.x = x; p.y = y; p.dir = dir; p.moving = false;
      updateCamera(0, true); S.dirty = true;
      if (f) f.classList.remove('on');
      setTimeout(() => { this.busy = false; }, 250);
    }, 230);
  },
  enter(room) {
    const r = this.rooms[room]; if (!r) return;
    this.go((r.porta[0]) * T + 8, (r.porta[1] - 1) * T + 10, 3);
    log(`Você entrou: ${CASA_MODELOS[r.modelo].nome}.`, '');
  },
  exit(r) { this.go(r.fora[0] * T + 8, (r.fora[1] + 1) * T + 10, 0); },

  /* sair andando pela porta de baixo */
  update() {
    const p = S.player; if (!p || p.dead || this.busy) return;
    const r = this.roomAt(p.x, p.y);
    if (r && p.y > (r.porta[1]) * T + 7 && Math.abs(p.x - (r.porta[0] * T + 8)) < 10) this.exit(r);
  },

  /* fora do cômodo fica tudo preto */
  drawMask(ctx) {
    const p = S.player; const r = this.roomAt(p.x, p.y); if (!r) return;
    const x0 = r.x0 * T, y0 = r.y0 * T, x1 = (r.x0 + r.w) * T, y1 = (r.y0 + r.h) * T, B = 4000;
    ctx.fillStyle = '#07090c';
    ctx.fillRect(x0 - B, y0 - B, 2 * B + (x1 - x0), B);      // cima
    ctx.fillRect(x0 - B, y1, 2 * B + (x1 - x0), B);          // baixo
    ctx.fillRect(x0 - B, y0, B, y1 - y0);                    // esquerda
    ctx.fillRect(x1, y0, B, y1 - y0);                        // direita
    // luz da porta
    ctx.fillStyle = 'rgba(255,236,170,0.18)';
    ctx.fillRect(r.porta[0] * T + 2, y1 - 3, 12, 3);
  },
};

/* ---------- chão e parede por dentro ---------- */
function drawInteriorTile(p, tx, ty, px, py, ctx) {
  const r = Casas.roomAtTile(tx, ty), M = r ? CASA_MODELOS[r.modelo] : CASA_MODELOS.familia;
  const g = World.ground[gi(tx, ty)];
  if (g === GT.FLOOR) {
    const base = M.chao, dk = shade(base, -0.22), lt = shade(base, 0.14);
    if (Tex.ready) Tex.blit(ctx, 'wood', tx, ty, px, py);
    else {
    p(px, py, T, T, base);
    for (let y = 0; y < 16; y += 4) {
      p(px, py + y + 3, T, 1, dk);
      const off = ((ty * 4 + y) * 7 + tx * 5) % 16;
      p(px + off, py + y, 1, 3, dk);
      p(px + ((off + 6) % 16), py + y + 1, 3, 1, lt);
    }
    }
    // sombra da parede de cima
    if (World.ground[gi(tx, ty - 1)] === GT.INWALL) p(px, py, T, 3, 'rgba(20,12,8,0.35)');
    if (World.ground[gi(tx - 1, ty)] === GT.INWALL) p(px, py, 2, T, 'rgba(20,12,8,0.25)');
    // capacho na porta
    if (r && tx === r.porta[0] && ty === r.porta[1]) { p(px + 2, py + 5, 12, 8, '#7a3a2a'); p(px + 3, py + 6, 10, 6, '#a8543a'); }
    return;
  }
  // parede: frente (papel de parede + rodapé) quando tem chão embaixo, senão topo de madeira escura
  const face = World.ground[gi(tx, ty + 1)] === GT.FLOOR;
  if (face) {
    const c = M.parede, dk = shade(c, -0.2), lt = shade(c, 0.15);
    p(px, py, T, T, c);
    for (let x = 0; x < 16; x += 4) p(px + x, py, 1, T, (tx + x) % 8 < 4 ? dk : lt);
    p(px, py, T, 2, shade(c, -0.35));
    p(px, py + 12, T, 4, '#5e3c1e'); p(px, py + 12, T, 1, '#8a5a30');
  } else {
    p(px, py, T, T, '#3a2618'); p(px + 1, py + 1, 14, 14, '#4f3520');
    if ((tx + ty) % 2 === 0) p(px + 3, py + 3, 10, 1, '#6e4a2a');
  }
}

/* ---------- móveis (pixel art original) ---------- */
const MOVEIS = {
  cama: { th: 2 }, mesa: { tw: 2 }, cadeira: {}, estante: {}, armario: {}, lareira: {}, vaso: {}, barril: {}, caixote: {},
  caldeirao: {}, balcao: { tw: 3 },
  janela: { solid: false, parede: true }, quadro: { solid: false, parede: true }, ervas: { solid: false, parede: true },
  tapete: { solid: false },
};
function movelSprite(d, t) {
  const tipo = d.tipo, anim = (tipo === 'lareira' || tipo === 'caldeirao') ? Math.floor(t * 6) % 3 : 0;
  const key = `movel:${tipo}:${d.cor || ''}:${d.w2 || ''}x${d.h2 || ''}:${anim}`;
  return Spr.get(key, () => {
    const mk = (w, h) => { const [c, x] = makeCanvas(w, h); return [c, P(x), x]; };
    const wood = '#8a5a30', woodD = '#5e3c1e', woodL = '#b07a44';
    switch (tipo) {
      case 'cama': {
        const [c, p] = mk(16, 30), cor = d.cor || '#3d68a8';
        p(0, 0, 16, 6, woodD); p(1, 1, 14, 4, wood); p(2, 1, 12, 1, woodL);
        p(1, 6, 14, 6, '#e8e4d8'); p(2, 7, 12, 4, '#f6f2e8'); p(3, 10, 10, 1, '#c8c2b4');
        p(1, 12, 14, 15, cor); p(1, 12, 14, 2, shade(cor, 0.25)); p(1, 18, 14, 1, shade(cor, -0.2)); p(2, 22, 12, 1, shade(cor, -0.12));
        p(0, 12, 1, 16, shade(cor, -0.3)); p(15, 12, 1, 16, shade(cor, -0.3));
        p(0, 27, 16, 3, woodD); p(1, 27, 14, 1, wood);
        return { c: outlined(c), ax: 9, ay: 31 };
      }
      case 'mesa': {
        const [c, p] = mk(30, 16);
        p(0, 0, 30, 9, wood); p(0, 0, 30, 1, woodL); for (let x = 4; x < 30; x += 7) p(x, 1, 1, 8, woodD);
        p(0, 9, 30, 3, woodD); p(2, 12, 3, 4, woodD); p(25, 12, 3, 4, woodD);
        // em cima: uma vela e uma tigela
        p(8, 2, 6, 3, '#e8e4d8'); p(9, 3, 4, 1, '#c8a040');
        p(20, 0, 2, 5, '#f0e6c0'); p(20, -1, 2, 1, '#ffb040');
        return { c: outlined(c), ax: 16, ay: 17 };
      }
      case 'cadeira': {
        const [c, p] = mk(10, 14);
        p(1, 0, 8, 6, wood); p(2, 1, 6, 1, woodL); p(2, 3, 6, 1, woodD);
        p(0, 6, 10, 3, woodL); p(0, 8, 10, 1, woodD); p(1, 9, 2, 5, woodD); p(7, 9, 2, 5, woodD);
        return { c: outlined(c), ax: 6, ay: 15 };
      }
      case 'estante': {
        const [c, p] = mk(16, 30);
        p(0, 0, 16, 30, woodD); p(1, 1, 14, 28, '#3a2618');
        const cores = ['#b84040', '#3d68a8', '#4a8a44', '#d0a030', '#7a4a9a', '#d8d4c8'];
        for (let s = 0; s < 3; s++) {
          const y = 2 + s * 9;
          for (let x = 2, k = (d.seed || 0) + s; x < 14; k++) { const w = 1 + (k % 2); const hgt = 5 + (k % 3); p(x, y + 7 - hgt, w, hgt, cores[k % cores.length]); x += w + (k % 4 === 0 ? 1 : 0); }
          p(1, y + 7, 14, 2, wood); p(1, y + 7, 14, 1, woodL);
        }
        return { c: outlined(c), ax: 9, ay: 31 };
      }
      case 'armario': {
        const [c, p] = mk(16, 26);
        p(0, 0, 16, 26, woodD); p(1, 1, 14, 3, wood); p(1, 1, 14, 1, woodL);
        p(1, 5, 6, 19, wood); p(9, 5, 6, 19, wood); p(2, 6, 4, 1, woodL); p(10, 6, 4, 1, woodL);
        p(6, 13, 1, 3, '#e3b445'); p(9, 13, 1, 3, '#e3b445');
        return { c: outlined(c), ax: 9, ay: 27 };
      }
      case 'lareira': {
        const [c, p] = mk(22, 30);
        const st = '#8e8a98', stD = '#625e6c', stL = '#a8a4b2';
        p(0, 4, 22, 26, st); for (let y = 6; y < 30; y += 4) for (let x = (y / 4 % 2) * 3; x < 22; x += 6) p(x, y, 5, 3, stL);
        p(0, 2, 22, 4, woodD); p(0, 2, 22, 1, woodL);                // cornija
        p(4, 12, 14, 18, '#1e1418'); p(5, 13, 12, 1, stD);            // boca
        p(6, 26, 10, 2, '#4a2e18'); p(7, 25, 8, 1, '#6e4a2a');        // lenha
        const fl = [[8, 18, 6], [7, 20, 8], [9, 17, 4]][anim];
        p(fl[0], fl[1], fl[2], 26 - fl[1], '#e0602a'); p(fl[0] + 1, fl[1] + 2, fl[2] - 2, 24 - fl[1], '#f0b040'); p(fl[0] + 2, fl[1] + 4, Math.max(1, fl[2] - 4), 22 - fl[1], '#fff0a0');
        p(6, 0, 2, 2, '#c8b89a'); p(14, 0, 3, 2, '#4a8a44');            // enfeites
        return { c: outlined(c), ax: 12, ay: 31 };
      }
      case 'caldeirao': {
        const [c, p] = mk(16, 14);
        p(1, 4, 14, 9, '#2a2430'); p(0, 3, 16, 3, '#3a3440'); p(1, 3, 14, 1, '#5a5464');
        p(2, 4, 12, 2, '#5ad06a'); p(3, 4, 4, 1, '#a8f0a0');
        const b = [[4, 1], [9, 0], [12, 2]][anim]; p(b[0], b[1], 2, 2, '#7ae08a'); p(b[0] + 4 - anim, b[1] + 1, 1, 1, '#a8f0a0');
        p(2, 13, 2, 1, '#2a2430'); p(12, 13, 2, 1, '#2a2430');
        return { c: outlined(c), ax: 9, ay: 15 };
      }
      case 'balcao': {
        const [c, p] = mk(46, 18);
        p(0, 0, 46, 5, woodL); p(0, 0, 46, 1, '#d09a5e'); p(0, 5, 46, 13, wood);
        for (let x = 2; x < 46; x += 11) { p(x, 7, 9, 9, woodD); p(x + 1, 8, 7, 1, wood); }
        p(6, -0, 4, 3, '#c8b89a'); p(30, 0, 6, 2, '#e3b445'); p(38, 0, 3, 3, '#b84040');
        return { c: outlined(c), ax: 24, ay: 19 };
      }
      case 'vaso': {
        const [c, p] = mk(12, 18);
        p(2, 10, 8, 8, '#b0603a'); p(1, 9, 10, 2, '#c87a4a'); p(3, 12, 1, 5, '#d08a5a');
        p(5, 2, 2, 8, '#3a7a3c'); p(1, 3, 4, 3, '#4aa060'); p(7, 1, 4, 3, '#4aa060'); p(3, 0, 3, 3, '#62b257'); p(6, 5, 5, 3, '#3a8a44'); p(0, 6, 4, 2, '#3a8a44');
        return { c: outlined(c), ax: 7, ay: 19 };
      }
      case 'barril': {
        const [c, p] = mk(12, 14);
        p(1, 0, 10, 14, wood); p(0, 2, 12, 10, wood); p(2, 0, 8, 2, '#3a2618'); p(3, 0, 6, 1, woodD);
        p(0, 3, 12, 1, '#6a6e78'); p(0, 10, 12, 1, '#6a6e78'); p(3, 2, 1, 11, woodL);
        return { c: outlined(c), ax: 7, ay: 15 };
      }
      case 'caixote': {
        const [c, p] = mk(14, 13);
        p(0, 0, 14, 13, wood); p(0, 0, 14, 1, woodL); p(0, 6, 14, 1, woodD); p(0, 12, 14, 1, woodD);
        p(0, 0, 1, 13, woodD); p(13, 0, 1, 13, woodD); for (let i = 1; i < 12; i++) p(i, i, 2, 1, woodD);
        return { c: outlined(c), ax: 8, ay: 14 };
      }
      case 'janela': {
        const [c, p] = mk(14, 13);
        p(0, 0, 14, 12, woodD); p(1, 1, 12, 10, '#9fd8f0'); p(1, 1, 12, 3, '#c8ecfa'); p(2, 6, 3, 1, '#e8f8ff');
        p(6, 1, 2, 10, woodD); p(1, 5, 12, 1, woodD); p(0, 11, 14, 2, woodL);
        return { c: outlined(c), ax: 8, ay: 17 };
      }
      case 'quadro': {
        const [c, p] = mk(14, 11);
        p(0, 0, 14, 11, '#c8a040'); p(1, 1, 12, 9, '#9fd8f0'); p(1, 6, 12, 4, '#4a8a44'); p(3, 4, 4, 3, '#3a7a3c'); p(9, 2, 2, 2, '#fff0a0');
        return { c: outlined(c), ax: 8, ay: 18 };
      }
      case 'ervas': {
        const [c, p] = mk(16, 11);
        p(0, 0, 16, 1, woodD);
        for (const [x, cor] of [[1, '#4a8a44'], [6, '#7a9a3a'], [11, '#5ab06a']]) { p(x + 1, 1, 1, 2, '#c8b89a'); p(x, 3, 4, 6, cor); p(x + 1, 9, 2, 2, shade(cor, -0.2)); p(x + 1, 4, 1, 3, shade(cor, 0.3)); }
        return { c: outlined(c), ax: 9, ay: 16 };
      }
      case 'tapete': {
        const w = (d.w2 || 3) * T - 4, h = (d.h2 || 2) * T - 4, cor = d.cor || '#b84040';
        const [c, p] = mk(w, h);
        p(0, 0, w, h, shade(cor, -0.25)); p(2, 2, w - 4, h - 4, cor); p(4, 4, w - 8, h - 8, shade(cor, 0.15));
        for (let x = 6; x < w - 6; x += 6) p(x, h / 2 - 1, 3, 2, '#e8d8a0');
        for (let x = 1; x < w; x += 3) { p(x, -0, 1, 1, '#e8d8a0'); p(x, h - 1, 1, 1, '#e8d8a0'); }
        return { c, ax: 0, ay: 0 };
      }
    }
    const [c] = mk(1, 1); return { c, ax: 0, ay: 0 };
  });
}
