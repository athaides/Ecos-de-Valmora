/* =========================================================
   Prédios da vila importados do Tiled (ferraria, guilda, casa)
   Imagens em assets/vila/, colisão em VILA_PREDIOS (02m-vila-dados.js,
   gerado por ferramentas/importar_predios.py).
   ========================================================= */
const Vila = {
  imgs: {},
  load() {
    if (typeof ASSET_URLS === 'undefined') return;
    for (const nome of Object.keys(VILA_PREDIOS)) {
      for (const suf of ['', '_pecas', '_chao']) {
        const url = ASSET_URLS['vila/' + nome + suf + '.png']; if (!url) continue;
        const im = new Image(); im.src = url; this.imgs[nome + suf] = im;
      }
    }
  },
  ok(k) { const im = this.imgs[k]; return im && im.complete && im.naturalWidth > 0; },
  // chão (piso de pedra) — desenhado antes de tudo, junto do terreno
  drawGround(ctx, e) { if (this.ok(e.nome + '_chao')) ctx.drawImage(this.imgs[e.nome + '_chao'], e.left, e.top); },
  draw(ctx, e, alpha) {
    if (!this.ok(e.nome)) return false;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.drawImage(this.imgs[e.nome], e.left, e.top);
    if (this.ok(e.nome + '_pecas')) ctx.drawImage(this.imgs[e.nome + '_pecas'], e.left, e.top);
    ctx.restore(); return true;
  },
};
