/* =========================================================
   02e-sheets.js — monstros desenhados a partir de imagens (PNG).
   Cada monstro tem uma pasta em assets/monstros/<nome>/ com
   idle.png, walk.png, attack.png, hurt.png e death.png.
   Formato: quadros de 64x64, 4 linhas de direção.
   O pé do personagem é medido sozinho na primeira imagem.
   Se faltar alguma imagem, o monstro volta a ser desenhado em código.
   ========================================================= */
const SHEET_F = 64;
const SHEET_ANIMS = ['idle', 'walk', 'attack', 'hurt', 'death'];
/* ordem das linhas nos pacotes de monstros: frente, costas, esquerda, direita.
   No jogo: 0 baixo, 1 esquerda, 2 direita, 3 cima */
const MONSTER_ROWS = [0, 2, 3, 1];

class SpriteSheetSet {
  constructor(prefix, rows = MONSTER_ROWS) {
    this.prefix = prefix; this.rows = rows; this.a = {};
    this.foot = { x: 32, y: 44 }; this.top = 18;
  }
  load() {
    const urls = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    for (const anim of SHEET_ANIMS) {
      const url = urls[`${this.prefix}/${anim}.png`];
      if (!url) continue;
      const e = this.a[anim] = { img: new Image(), n: 1, ok: false };
      e.img.onload = () => {
        e.n = Math.max(1, Math.floor(e.img.width / SHEET_F)); e.ok = true;
        if (anim === 'idle') this.measure(e.img);
      };
      e.img.onerror = () => { e.ok = false; };
      e.img.src = url;
    }
    return this;
  }
  /* mede onde ficam o pé e o topo do personagem no primeiro quadro */
  measure(img) {
    try {
      const [, x] = makeCanvas(SHEET_F, SHEET_F);
      x.drawImage(img, 0, 0, SHEET_F, SHEET_F, 0, 0, SHEET_F, SHEET_F);
      const d = x.getImageData(0, 0, SHEET_F, SHEET_F).data;
      let minY = SHEET_F, maxY = 0, minX = SHEET_F, maxX = 0;
      for (let y = 0; y < SHEET_F; y++) for (let X = 0; X < SHEET_F; X++) if (d[(y * SHEET_F + X) * 4 + 3] > 40) {
        if (y < minY) minY = y; if (y > maxY) maxY = y; if (X < minX) minX = X; if (X > maxX) maxX = X;
      }
      if (maxY > minY) { this.foot.y = maxY + 1; this.top = minY; }
    } catch (e) { /* mantém valores padrão */ }
  }
  ready() { return SHEET_ANIMS.every(k => this.a[k] && this.a[k].ok); }
  frames(anim) { return this.a[anim] ? this.a[anim].n : 1; }
  height() { return this.foot.y - this.top; }
  draw(ctx, anim, frame, dir, x, y, alpha = 1) {
    const e = this.a[anim]; if (!e) return;
    const f = clamp(Math.floor(frame), 0, e.n - 1), row = this.rows[dir] || 0;
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(e.img, f * SHEET_F, row * SHEET_F, SHEET_F, SHEET_F, Math.round(x - this.foot.x), Math.round(y - this.foot.y), SHEET_F, SHEET_F);
    if (alpha < 1) ctx.globalAlpha = 1;
  }
}

const MonSheets = {};
function loadMonsterSheets() {
  for (const name of ['slime1', 'slime2', 'slime3', 'orc1', 'orc2', 'orc3', 'vampiro1', 'vampiro2', 'vampiro3'])
    MonSheets[name] = new SpriteSheetSet('monstros/' + name).load();
}
function monsterSheet(m) { const s = m.d.sheet && MonSheets[m.d.sheet]; return s && s.ready() ? s : null; }
