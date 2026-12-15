/* =========================================================
   02k-mercadores.js — mercadores e lojas desenhados a partir das
   imagens em assets/npc/:
     <nome>_frente.png, _frente2.png (e _frente3), _lado.png, _costas.png
     (as cenas antigas no mundo foram trocadas pelos prédios de 02n-vila.js)
     ilustra_interior.png e ilustra_tenda.png (topo da janela da loja)
   As imagens estão em 3x o tamanho do mundo e são desenhadas
   reduzidas, então ficam nítidas na tela.
   ========================================================= */
const ART_SCALE = 3;
const NpcArt = {
  imgs: {},
  load() {
    const u = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    for (const key of Object.keys(u)) {
      const m = key.match(/^npc\/(.+)\.png$/); if (!m) continue;
      const img = new Image(), e = this.imgs[m[1]] = { img, ok: false };
      img.onload = () => { e.ok = true; };
      img.src = u[key];
    }
  },
  get(name) { const e = this.imgs[name]; return e && e.ok ? e.img : null; },
  has(art) { return !!this.get(art + '_frente'); },
  /* escolhe a pose: de frente alterna entre as poses (parece vivo), de lado espelha */
  pose(art, dir, t, seed) {
    if (dir === 3) return { img: this.get(art + '_costas') || this.get(art + '_frente'), flip: false };
    if (dir === 1 || dir === 2) {
      const side = this.get(art + '_lado');
      if (side) return { img: side, flip: dir === 1 };
    }
    const list = [art + '_frente', art + '_frente2', art + '_frente3'].map(k => this.get(k)).filter(Boolean);
    const k = Math.floor((t + seed) / 2.6) % list.length;
    return { img: list[k], flip: false };
  },
  /* desenha com o pé em (x, y) do mundo */
  draw(ctx, art, dir, t, seed, x, y, alpha = 1) {
    const { img, flip } = this.pose(art, dir, t, seed); if (!img) return 0;
    const w = img.width / ART_SCALE, h = img.height / ART_SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    return h;
  },
  /* cena de loja no mundo (canto de cima à esquerda em x, y) */
  drawScene(ctx, name, x, y, alpha = 1) {
    const img = this.get(name); if (!img) return false;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(img, x, y, img.width / ART_SCALE, img.height / ART_SCALE);
    ctx.restore();
    return true;
  },
  url(name) { const u = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {}; return u[`npc/${name}.png`] || null; },
};
