/* =========================================================
   02j-ilha.js — Ilha Esmeralda (mapa do Tiled em assets/mapa/)
   e personagens de vista lateral (assets/ilha_personagens/).
   Para refazer a ilha depois de editar no Tiled:
     python ferramentas/importar_ilha.py <pasta do mapa_novo>
   ========================================================= */
const Island = {
  ground: null, objects: null, anim: null,
  load() {
    const u = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    const mk = (key, onload) => { if (!u[key]) return null; const im = new Image(); im.onload = onload; im.src = u[key]; return im; };
    this.ground = mk('mapa/ilha_chao.png', () => { this.groundOk = true; this.paintGround(); this.paintMinimap(); });
    this.objects = mk('mapa/ilha_objetos.png', () => { this.objectsOk = true; this.paintMinimap(); });
    this.anim = mk('mapa/ilha_anim.png', () => { this.animOk = true; });
  },
  /* pinta a ilha no chão do mundo; o cais é redesenhado por cima */
  paintGround() {
    if (!this.groundOk || !World.groundCanvas || typeof ILHA === 'undefined') return;
    const x = World.groundCanvas.getContext('2d');
    x.drawImage(this.ground, ILHA_OX * T, ILHA_OY * T);
    for (let cy = 0; cy < ILHA.h; cy++) for (let cx = 0; cx < ILHA.w; cx++)
      if (G(ILHA_OX + cx, ILHA_OY + cy) === GT.BRIDGE) drawTile(x, ILHA_OX + cx, ILHA_OY + cy);
  },
  paintMinimap() {
    if (!this.groundOk || !World.miniCanvas || typeof ILHA === 'undefined') return;
    const x = World.miniCanvas.getContext('2d'); x.imageSmoothingEnabled = true;
    x.drawImage(this.ground, ILHA_OX, ILHA_OY, ILHA.w, ILHA.h);
    if (this.objectsOk) x.drawImage(this.objects, ILHA_OX, ILHA_OY, ILHA.w, ILHA.h);
    for (let cy = 0; cy < ILHA.h; cy++) for (let cx = 0; cx < ILHA.w; cx++)
      if (G(ILHA_OX + cx, ILHA_OY + cy) === GT.BRIDGE) { x.fillStyle = '#a8743f'; x.fillRect(ILHA_OX + cx, ILHA_OY + cy, 1, 1); }
    x.imageSmoothingEnabled = false;
  },
  /* desenha uma coluna de objeto alto (árvore, arbusto, barraca) */
  drawStrip(ctx, d, alpha) {
    if (!this.objectsOk) return;
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(this.objects, d.col * T, d.top * T, T, d.h * T, (ILHA_OX + d.col) * T, (ILHA_OY + d.top) * T, T, d.h * T);
    if (alpha < 1) ctx.globalAlpha = 1;
  },
  /* tiles animados de 32 px (fogueiras e brilhos) */
  drawAnim(ctx, d, t) {
    if (!this.animOk) return;
    const frames = d.a >= 10 ? [10, 11, 12, 13, 14] : d.a >= 5 ? [5, 6, 7, 8, 9] : [0, 1, 2, 3, 3, 3, 3, 2, 1, 0];
    const f = frames[Math.floor(t * 10) % frames.length];
    ctx.drawImage(this.anim, (f % 5) * 32, Math.floor(f / 5) * 32, 32, 32, (ILHA_OX + d.cx) * T, (ILHA_OY + d.cy + 1) * T - 32, 32, 32);
  },
};

/* personagens de vista lateral (um quadro por coluna, olhando para a direita) */
class SideSheet {
  constructor(prefix, scale = 1) { this.prefix = prefix; this.scale = scale; this.side = true; this.a = {}; this.F = 32; this.foot = { x: 16, y: 30 }; this.top = 12; }
  load() {
    const urls = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    for (const anim of SHEET_ANIMS) {
      const url = urls[`${this.prefix}/${anim}.png`]; if (!url) continue;
      const e = this.a[anim] = { img: new Image(), n: 1, ok: false };
      e.img.onload = () => { e.n = Math.max(1, Math.floor(e.img.width / this.F)); e.ok = true; if (anim === 'idle') this.measure(e.img); };
      e.img.src = url;
    }
    return this;
  }
  measure(img) {
    try {
      const [, x] = makeCanvas(this.F, this.F); x.drawImage(img, 0, 0, this.F, this.F, 0, 0, this.F, this.F);
      const d = x.getImageData(0, 0, this.F, this.F).data;
      let minY = this.F, maxY = 0, minX = this.F, maxX = 0;
      for (let y = 0; y < this.F; y++) for (let X = 0; X < this.F; X++) if (d[(y * this.F + X) * 4 + 3] > 40) {
        minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, X); maxX = Math.max(maxX, X);
      }
      if (maxY > minY) { this.foot.y = maxY + 1; this.top = minY; this.foot.x = Math.round((minX + maxX + 1) / 2); }
    } catch (e) { }
  }
  ready() { return SHEET_ANIMS.every(k => this.a[k] && this.a[k].ok); }
  frames(anim) { return this.a[anim] ? this.a[anim].n : 1; }
  height() { return (this.foot.y - this.top) * this.scale; }
  /* dir: 1 = olhando para a esquerda (espelha); qualquer outro = direita */
  draw(ctx, anim, frame, dir, x, y, alpha = 1) {
    const e = this.a[anim]; if (!e) return;
    const f = clamp(Math.floor(frame), 0, e.n - 1), F = this.F, s = this.scale;
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (dir === 1) ctx.scale(-1, 1);
    ctx.drawImage(e.img, f * F, 0, F, F, Math.round(-this.foot.x * s), Math.round(-this.foot.y * s), F * s, F * s);
    ctx.restore();
    if (alpha < 1) ctx.globalAlpha = 1;
  }
}
function loadIslandCharacters() {
  for (let i = 1; i <= 9; i++) MonSheets['ilha' + i] = new SideSheet('ilha_personagens/c' + i, i === 2 ? 1.35 : 1).load();
}
