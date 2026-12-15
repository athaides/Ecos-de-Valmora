/* =========================================================
   02t-texturas.js — texturas do chão (assets/texturas/texturas.png).
   Atlas de quadrados 16x16 recortados da imagem de referência:
   grama, grama de floresta, flores, trilha, areia, água, plantação,
   terra, calçamento de pedra e tábuas de madeira.
   Cada tile do mapa escolhe uma variação pelo hash da posição.
   ========================================================= */

const TEX_IDX = {"grass": [0, 1, 2, 3], "grass2": [4, 5, 6, 7], "forest": [8, 9, 10, 11], "flowers": [12, 13, 14], "path": [15, 16, 17, 18], "sand": [19, 20, 21, 22], "water": [23, 24, 25, 26, 27, 28, 29, 30, 31, 32], "farm": [33, 34], "dirt": [35, 36], "plaza": [37, 38, 39, 40, 41, 42, 43, 44, 45], "wood": [46, 47, 48, 49, 50, 51]};

const Tex = {
  ready: false, img: null, data: null,
  load(cb) {
    const u = typeof ASSET_URLS !== 'undefined' && ASSET_URLS['texturas/texturas.png'];
    if (!u) { cb(); return; }
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      this.img = c; this.data = x.getImageData(0, 0, c.width, c.height); this.ready = true; cb();
    };
    im.onerror = () => cb();
    im.src = u;
  },
  pick(kind, tx, ty) { const l = TEX_IDX[kind]; return l[Math.floor(hash2(tx, ty, 311) * l.length) % l.length]; },
  blit(x, kind, tx, ty, px, py) { const i = this.pick(kind, tx, ty); x.drawImage(this.img, i * 16, 0, 16, 16, px, py, 16, 16); return i; },
  /* cor de um pixel de uma textura (para as bordas da trilha) */
  pixel(kind, tx, ty, i, j) {
    const k = this.pick(kind, tx, ty), o = ((j * this.img.width) + k * 16 + i) * 4, d = this.data.data;
    return `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`;
  },
  /* desenha o tile; devolve false para os tipos que não têm textura */
  drawTile(x, p, t, tx, ty, px, py) {
    switch (t) {
      case GT.GRASS: this.blit(x, 'grass', tx, ty, px, py); return true;
      case GT.GRASS2: this.blit(x, 'grass2', tx, ty, px, py); return true;
      case GT.FOREST: this.blit(x, 'forest', tx, ty, px, py); return true;
      case GT.FLOWERS: this.blit(x, 'flowers', tx, ty, px, py); return true;
      case GT.FARM: this.blit(x, 'farm', tx, ty, px, py); return true;
      case GT.SAND: this.blit(x, 'sand', tx, ty, px, py); return true;
      case GT.PLAZA: this.blit(x, 'plaza', tx, ty, px, py); return true;
      case GT.PATH: case GT.DIRT: {
        this.blit(x, t === GT.DIRT ? 'dirt' : 'path', tx, ty, px, py);
        // a grama do vizinho invade um pouco a borda da trilha
        const notPath = (a, b) => { const g = G(a, b); return g !== GT.PATH && g !== GT.PLAZA && g !== GT.BRIDGE && g !== GT.DIRT && g !== GT.SAND; };
        const kindOf = (a, b) => { const g = G(a, b); return g === GT.FOREST ? 'forest' : g === GT.GRASS2 ? 'grass2' : g === GT.FLOWERS ? 'flowers' : g === GT.GRASS ? 'grass' : null; };
        const edge = (a, b) => notPath(a, b) && kindOf(a, b);
        const up = edge(tx, ty - 1), dn = edge(tx, ty + 1), lf = edge(tx - 1, ty), rt = edge(tx + 1, ty);
        for (let i = 0; i < 16; i++) {
          const j = (hash2(tx * 16 + i, ty, 8) * 3) | 0;
          for (let k = 0; k < j; k++) {
            if (up) p(px + i, py + k, 1, 1, this.pixel(up, tx, ty - 1, i, 16 - j + k));
            if (dn) p(px + i, py + 15 - k, 1, 1, this.pixel(dn, tx, ty + 1, i, k));
            if (lf) p(px + k, py + i, 1, 1, this.pixel(lf, tx - 1, ty, 16 - j + k, i));
            if (rt) p(px + 15 - k, py + i, 1, 1, this.pixel(rt, tx + 1, ty, k, i));
          }
        }
        return true;
      }
      case GT.WATER: {
        this.blit(x, 'water', tx, ty, px, py);
        const land = (a, b) => G(a, b) !== GT.WATER && G(a, b) !== GT.BRIDGE;
        if (land(tx, ty - 1)) { p(px, py, T, 2, '#2a5f94'); p(px, py + 2, T, 1, '#bfe6f8'); }
        if (land(tx, ty + 1)) p(px, py + 14, T, 2, '#d8f0fb');
        if (land(tx - 1, ty)) p(px, py, 1, T, '#d8f0fb');
        if (land(tx + 1, ty)) p(px + 15, py, 1, T, '#d8f0fb');
        World.waterTiles.push(tx, ty);
        return true;
      }
      case GT.BRIDGE: {
        this.blit(x, 'wood', tx, ty, px, py);
        const lb = G(tx - 1, ty) !== GT.BRIDGE, rb = G(tx + 1, ty) !== GT.BRIDGE;
        if (lb) { p(px, py, 3, T, '#5e3c1e'); p(px, py, 1, T, '#3a2414'); }
        if (rb) { p(px + 13, py, 3, T, '#5e3c1e'); p(px + 15, py, 1, T, '#3a2414'); }
        return true;
      }
    }
    return false;
  },
};
