/* =========================================================
   02l-moradores.js — moradores e figurantes no modelo de
   personagem dos pacotes da CraftPix (assets/moradores/).
   Cada folha é uma grade de quadros; as de 4 direções têm as
   linhas frente, esquerda, direita, costas.
   ========================================================= */
const MORADOR_SPRITES = {
  bento:    { fw: 64, fh: 64, frames: 6, rows: [0, 1, 2, 3], fps: 6 },
  lia:      { fw: 32, fh: 32, frames: 12, rows: [0, 1, 2, 3], fps: 8 },
  teo:      { fw: 32, fh: 32, frames: 12, rows: [0, 1, 2, 3], fps: 8 },
  lutador:  { fw: 32, fh: 32, frames: 12, rows: [0, 1, 2, 3], fps: 8 },
  mirela:   { fw: 48, fh: 52, frames: 5, fps: 4 },
  tobias:   { fw: 64, fh: 80, frames: 12, fps: 7 },     // mestre atrás do balcão
  duna:     { fw: 32, fh: 32, frames: 12, fps: 7 },
  conversa: { fw: 48, fh: 48, frames: 12, fps: 5 },
  cliente:  { fw: 32, fh: 32, frames: 12, fps: 6 },
  leitor:   { fw: 32, fh: 48, frames: 11, fps: 4 },
  yara:     { fw: 32, fh: 32, frames: 12, rows: [0, 1, 2, 3], fps: 8 },
  corvin:   { fw: 48, fh: 52, frames: 5, fps: 4 },
  elowen:   { fw: 48, fh: 52, frames: 5, fps: 4 },
  mago2:    { fw: 48, fh: 52, frames: 5, fps: 4 },
  mercadora: { fw: 32, fh: 32, frames: 12, fps: 6 },
  cocheiro: { fw: 32, fh: 32, frames: 12, fps: 6 },
  leitor2:  { fw: 32, fh: 32, frames: 1, fps: 1 },
  boneco1:  { fw: 32, fh: 32, frames: 16, grid: 4, fps: 8 },
  boneco2:  { fw: 32, fh: 32, frames: 16, grid: 4, fps: 8 },
  boneco3:  { fw: 32, fh: 32, frames: 16, grid: 4, fps: 8 },
};
const Moradores = {
  e: {},
  load() {
    const u = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    for (const [name, cfg] of Object.entries(MORADOR_SPRITES)) {
      const url = u[`moradores/${name}.png`]; if (!url) continue;
      const e = this.e[name] = Object.assign({ img: new Image(), ok: false, foot: { x: cfg.fw / 2, y: cfg.fh }, top: 0 }, cfg);
      e.img.onload = () => { e.ok = true; this.measure(e); };
      e.img.src = url;
    }
  },
  /* mede pé e topo no primeiro quadro */
  measure(e) {
    try {
      const [, x] = makeCanvas(e.fw, e.fh); x.drawImage(e.img, 0, 0, e.fw, e.fh, 0, 0, e.fw, e.fh);
      const d = x.getImageData(0, 0, e.fw, e.fh).data;
      let minY = e.fh, maxY = 0, minX = e.fw, maxX = 0;
      for (let y = 0; y < e.fh; y++) for (let X = 0; X < e.fw; X++) if (d[(y * e.fw + X) * 4 + 3] > 40) {
        minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, X); maxX = Math.max(maxX, X);
      }
      let hs = 0, hn = 0;   // centro da cabeça (linhas de cima), para o retrato
      for (let y = minY; y < Math.min(minY + 10, e.fh); y++) for (let X = 0; X < e.fw; X++) if (d[(y * e.fw + X) * 4 + 3] > 40) { hs += X; hn++; }
      e.headX = hn ? Math.round(hs / hn) : null;
      if (maxY > minY) { e.foot = { x: Math.round((minX + maxX + 1) / 2), y: maxY + 1 }; e.top = minY; e.left = minX; e.right = maxX + 1; }
    } catch (err) { }
  },
  ready(name) { const e = this.e[name]; return !!(e && e.ok); },
  height(name) { const e = this.e[name]; return e ? e.foot.y - e.top : 26; },
  frameRect(e, dir, t, seed) {
    const f = Math.floor((t + seed) * e.fps) % e.frames;
    if (e.grid) return [(f % e.grid) * e.fw, Math.floor(f / e.grid) * e.fh];
    const row = e.rows ? (e.rows[dir] || 0) : 0;
    return [f * e.fw, row * e.fh];
  },
  draw(ctx, name, dir, t, seed, x, y, alpha = 1) {
    const e = this.e[name]; if (!e || !e.ok) return false;
    const [sx, sy] = this.frameRect(e, dir, t, seed);
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(e.img, sx, sy, e.fw, e.fh, Math.round(x - e.foot.x), Math.round(y - e.foot.y), e.fw, e.fh);
    if (alpha < 1) ctx.globalAlpha = 1;
    return true;
  },
  /* retrato: o rosto do primeiro quadro, ampliado */
  portrait(c, name) {
    const e = this.e[name]; if (!e || !e.ok) return false;
    const h = Math.min(this.height(name), 22), w = h, sx = (e.headX != null ? e.headX : e.foot.x) - w / 2, sy = e.top - 1;
    c.width = c.height = 72;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 72, 72);
    x.drawImage(e.img, sx, sy, w, h, 0, 0, 72, 72);
    return true;
  },
};
