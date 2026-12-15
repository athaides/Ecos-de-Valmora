/* =========================================================
   02o-leste-arte.js — arte das terras do leste: monstros
   recoloridos (a partir das folhas de sprites que já existem),
   castelo de Aurélia, torres da muralha e cactos.
   ========================================================= */

/* ---- folha de sprites recolorida (matiz, saturação e brilho) e opcionalmente maior ---- */
function tintCanvas(img, tint) {
  const [c, x] = makeCanvas(img.width, img.height);
  x.drawImage(img, 0, 0);
  if (!tint) return c;
  const [dh, ks, kv] = tint;
  const im = x.getImageData(0, 0, c.width, c.height), a = im.data;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    let r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + dh + 720) % 360;
    let s = mx ? d / mx : 0, v = mx;
    s = Math.min(1, s * ks); v = Math.min(1, v * kv);
    const C = v * s, X = C * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - C;
    [r, g, b] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
    a[i] = (r + m) * 255; a[i + 1] = (g + m) * 255; a[i + 2] = (b + m) * 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}
class TintedSheet {
  constructor(base, tint, scale = 1) { this.base = base; this.tint = tint; this.scale = scale; this.c = null; this.side = base.side; }
  ready() {
    if (!this.base.ready()) return false;
    if (!this.c) {
      this.c = {};
      for (const k of SHEET_ANIMS) { const e = this.base.a[k]; this.c[k] = { img: tintCanvas(e.img, this.tint), n: e.n }; }
    }
    return true;
  }
  get foot() { return { x: this.base.foot.x * this.scale, y: this.base.foot.y * this.scale }; }
  get top() { return this.base.top * this.scale; }
  frames(anim) { return this.base.frames(anim); }
  height() { return this.base.height() * this.scale; }
  draw(ctx, anim, frame, dir, x, y, alpha = 1) {
    const e = this.c && this.c[anim]; if (!e) return;
    const f = clamp(Math.floor(frame), 0, e.n - 1), row = this.base.rows[dir] || 0, k = this.scale, F = SHEET_F;
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(e.img, f * F, row * F, F, F, Math.round(x - this.base.foot.x * k), Math.round(y - this.base.foot.y * k), F * k, F * k);
    if (alpha < 1) ctx.globalAlpha = 1;
  }
}
/* cria as versões recoloridas pedidas em MONSTERS (campo tint e/ou sheetScale) */
function loadTintedSheets() {
  for (const [id, d] of Object.entries(MONSTERS)) {
    if (!d.tint && !d.sheetScale) continue;
    const base = MonSheets[d.sheet]; if (!base || !(base instanceof SpriteSheetSet)) continue;
    const key = d.sheet + '~' + id;
    MonSheets[key] = new TintedSheet(base, d.tint || null, d.sheetScale || 1);
    d.sheet = key;
  }
}

/* ---- castelo de Aurélia (22 x 14,5 tiles) ---- */
function castleSprite() {
  return Spr.get('castelo', () => {
    const W = 352, H = 232, [c, x] = makeCanvas(W, H), p = P(x);
    const ST = ['#3a3446', '#8f8676', '#b9b09d', '#d8d0bf', '#ece6d8'];   // contorno, sombra, meio, luz, brilho
    const RF = ['#1f2c58', '#2c4680', '#3d5fa8', '#5a80c8', '#86a8e0'];
    const wallBlock = (x0, y0, w, h, light = true) => {
      p(x0, y0, w, h, ST[0]);
      p(x0 + 1, y0 + 1, w - 2, h - 2, light ? ST[3] : ST[2]);
      for (let yy = y0 + 1; yy < y0 + h - 1; yy += 6) {
        p(x0 + 1, yy, w - 2, 1, ST[1]);
        const off = ((yy - y0) / 6) % 2 ? 0 : 6;
        for (let xx = x0 + 1 + off; xx < x0 + w - 1; xx += 12) p(xx, yy, 1, 6, ST[1]);
      }
      p(x0 + 1, y0 + 1, 2, h - 2, ST[4]); p(x0 + w - 3, y0 + 1, 2, h - 2, ST[1]);
      p(x0 + 1, y0 + h - 4, w - 2, 3, ST[1]);
    };
    const merlons = (x0, y0, w) => { for (let xx = x0; xx < x0 + w - 4; xx += 8) { p(xx, y0 - 6, 6, 7, ST[0]); p(xx + 1, y0 - 5, 4, 6, ST[3]); p(xx + 1, y0 - 5, 4, 1, ST[4]); } };
    const roof = (cx, y0, h, w) => {
      for (let i = 0; i < h; i++) {
        const half = Math.max(1, Math.round((i + 1) / h * w / 2));
        p(cx - half - 1, y0 + i, half * 2 + 2, 1, RF[0]);
        p(cx - half, y0 + i, half, 1, i % 4 === 3 ? RF[1] : RF[3]);
        p(cx, y0 + i, half, 1, i % 4 === 3 ? RF[0] : RF[2]);
        if (i > 2) p(cx - half, y0 + i, 1, 1, RF[4]);
      }
      p(cx - w / 2 - 2, y0 + h, w + 4, 3, RF[0]); p(cx - w / 2 - 1, y0 + h, w + 2, 2, RF[1]);
      p(cx, y0 - 9, 1, 9, '#4a3a2a'); p(cx + 1, y0 - 9, 7, 4, '#c23a3a'); p(cx + 1, y0 - 9, 7, 1, '#e86a5a');
    };
    const window_ = (x0, y0, lit) => { p(x0, y0, 6, 9, ST[0]); p(x0 + 1, y0 + 2, 4, 7, lit ? '#ffd36b' : '#2a2440'); p(x0 + 2, y0 + 1, 2, 1, ST[0]); if (lit) p(x0 + 1, y0 + 2, 2, 2, '#fff2b8'); };
    const tower = (cx, top, bottom, w, roofH) => {
      wallBlock(cx - w / 2, top, w, bottom - top);
      merlons(cx - w / 2, top, w);
      roof(cx, top - roofH - 2, roofH, w + 6);
      for (let yy = top + 10; yy < bottom - 18; yy += 22) window_(cx - 3, yy, (yy / 22 | 0) % 2 === 0);
    };
    // torres de trás e torre central
    tower(120, 58, 170, 34, 30); tower(232, 58, 170, 34, 30);
    tower(176, 48, 150, 38, 32);
    // corpo do palácio
    wallBlock(126, 74, 100, 96); merlons(126, 74, 100);
    for (let xx = 136; xx < 220; xx += 16) { window_(xx, 88, xx % 32 === 8); window_(xx, 114, xx % 32 !== 8); }
    // muralha da frente
    wallBlock(30, 142, 292, 84); merlons(30, 142, 292);
    for (let xx = 44; xx < 140; xx += 18) window_(xx, 160, false);
    for (let xx = 218; xx < 312; xx += 18) window_(xx, 160, false);
    // estandartes
    for (const bx of [104, 236]) { p(bx, 150, 14, 38, '#3a1a20'); p(bx + 1, 150, 12, 36, '#b8323a'); p(bx + 1, 150, 12, 3, '#e05a5a'); p(bx + 4, 162, 6, 6, '#f0c050'); p(bx + 1, 186, 6, 4, '#b8323a'); p(bx + 7, 186, 6, 2, '#b8323a'); }
    // portão
    p(150, 166, 52, 60, ST[0]); p(152, 168, 48, 58, ST[2]);
    for (let i = 0; i < 24; i++) { const half = Math.round(Math.sqrt(Math.max(0, 1 - ((24 - i) / 24) ** 2)) * 18); p(176 - half, 176 + i, half * 2, 1, '#1a1622'); }
    p(158, 200, 36, 26, '#1a1622');
    for (let xx = 160; xx < 194; xx += 6) p(xx, 178, 2, 48, '#5a5466');
    for (let yy = 184; yy < 226; yy += 8) p(158, yy, 36, 2, '#5a5466');
    p(148, 160, 56, 6, ST[0]); p(149, 161, 54, 4, ST[3]); merlons(148, 160, 56);
    // torres da frente (cantos)
    tower(26, 112, 226, 44, 44); tower(326, 112, 226, 44, 44);
    // degraus
    p(160, 226, 32, 6, ST[1]); p(162, 226, 28, 2, ST[4]);
    return { c: outlined(c), ax: W / 2, ay: H };
  });
}

/* ---- torre da muralha da cidade (fica em cima de um tile de muro) ---- */
function towerSprite() {
  return Spr.get('torre_muralha', () => {
    const [c, x] = makeCanvas(24, 44), p = P(x);
    p(2, 14, 20, 30, '#3a3446'); p(3, 15, 18, 28, '#d8d0bf'); p(3, 15, 2, 28, '#ece6d8'); p(19, 15, 2, 28, '#a89f8c');
    for (let y = 20; y < 42; y += 6) p(3, y, 18, 1, '#b9b09d');
    p(3, 40, 18, 3, '#a89f8c');
    for (let xx = 1; xx < 22; xx += 6) { p(xx, 9, 5, 6, '#3a3446'); p(xx + 1, 10, 3, 5, '#d8d0bf'); }
    p(1, 13, 22, 3, '#3a3446'); p(2, 13, 20, 2, '#b9b09d');
    p(10, 24, 4, 7, '#2a2440'); p(11, 25, 2, 3, '#ffd36b');
    p(11, 0, 1, 9, '#4a3a2a'); p(12, 0, 6, 4, '#3d6fb0'); p(12, 0, 6, 1, '#86a8e0');
    return { c: outlined(c), ax: 12, ay: 44 };
  });
}

/* ---- cacto (usado se a imagem do pacote faltar) ---- */
function cactusSprite(v) {
  return Spr.get('cacto:' + (v % 2), () => {
    const [c, x] = makeCanvas(16, 24), p = P(x);
    p(6, 4, 4, 20, '#3f7a35'); p(7, 4, 1, 19, '#6fae4c');
    if (v % 2) { p(2, 9, 4, 3, '#3f7a35'); p(2, 6, 3, 4, '#3f7a35'); p(10, 12, 4, 3, '#3f7a35'); p(11, 8, 3, 5, '#3f7a35'); }
    else { p(10, 10, 4, 3, '#3f7a35'); p(11, 6, 3, 5, '#3f7a35'); }
    p(6, 3, 4, 2, '#e86a8a');
    return { c: outlined(c), ax: 8, ay: 24 };
  });
}
