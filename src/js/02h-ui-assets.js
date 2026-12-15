/* =========================================================
   02h-ui-assets.js — ícones de itens (assets/icones/<id_do_item>.png)
   e visual da interface (assets/ui/: janela, faixa do título e
   painel de madeira). Para trocar o ícone de um item, salve um PNG
   com o id do item (ex.: icones/pocao.png) e rode node build.js.
   ========================================================= */
const ItemIcons = {
  imgs: {},
  load() {
    const urls = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    let pending = 0;
    for (const key of Object.keys(urls)) {
      const m = key.match(/^icones\/(.+)\.png$/); if (!m) continue;
      const img = new Image(), e = this.imgs[m[1]] = { img, ok: false };
      pending++;
      img.onload = () => { e.ok = true; if (--pending === 0 && typeof UI !== 'undefined' && UI.drawButtonIcons) { UI.drawButtonIcons(); UI.refreshOpen(); } };
      img.src = urls[key];
    }
  },
  get(id) { const e = this.imgs[id]; return e && e.ok ? e.img : null; },
  url(id) { const urls = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {}; return urls[`icones/${id}.png`] || null; },
};

/* liga o visual do pacote de interface, se as imagens existirem */
function applyUiSkin() {
  const u = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
  const need = ['ui/janela.png', 'ui/janela_topo.png', 'ui/painel.png'];
  if (!need.every(k => u[k])) return;
  const root = document.documentElement.style;
  root.setProperty('--ui-janela', `url("${u['ui/janela.png']}")`);
  root.setProperty('--ui-topo', `url("${u['ui/janela_topo.png']}")`);
  root.setProperty('--ui-painel', `url("${u['ui/painel.png']}")`);
  document.body.classList.add('skin');
}
