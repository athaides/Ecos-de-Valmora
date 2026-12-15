/* =========================================================
   05b-escavacao.js — pontos de escavação.
   Montinhos de terra revirada (arte original em
   assets/escavacao/ponto_escavacao.png: 4 quadros 16x16 + buraco)
   aparecem de tempos em tempos fora das zonas seguras. O jogador
   chega perto, aperta Interagir (E) ou clica, e cava um prêmio.
   Não entram no save: aparecem de novo a cada sessão.
   ========================================================= */

const DIG = {
  MAX: 10,          // pontos ao mesmo tempo no mapa
  EVERY: 18,        // segundos entre um ponto novo e outro
  LIFE: 300,        // segundos até o ponto sumir sozinho
  NEAR: [7, 26],    // distância (em tiles) do herói onde costuma aparecer
};

const DigArt = {
  img: null,
  load() {
    const u = typeof ASSET_URLS !== 'undefined' && ASSET_URLS['escavacao/ponto_escavacao.png'];
    if (!u) return;
    const im = new Image(); im.onload = () => { this.img = im; }; im.src = u;
  },
  /* quadro 0..3 = montinho animado, 4 = buraco */
  draw(ctx, f, x, y, alpha = 1) {
    if (!this.img) { ctx.fillStyle = '#5a3a20'; ctx.fillRect(Math.round(x - 5), Math.round(y - 3), 10, 4); return; }
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.img, f * 16, 0, 16, 16, Math.round(x - 8), Math.round(y - 14), 16, 16);
    ctx.globalAlpha = 1;
  },
};

/* o que pode sair do buraco: [peso, função que dá o prêmio] */
function digLoot() {
  const lv = S.level;
  const table = [
    [34, () => ({ gold: randi(3, 7) + lv * 2 })],
    [20, () => ({ item: 'erva', qty: randi(1, 3) })],
    [14, () => ({ item: lv >= 8 ? 'pocao_media' : 'pocao', qty: 1 })],
    [10, () => ({ item: 'cristal', qty: 1 })],
    [8,  () => ({ item: 'osso', qty: 1 })],
    [6,  () => ({ item: 'pergaminho', qty: 1 })],
    [5,  () => ({ gold: randi(20, 35) + lv * 4, rare: true })],
    [3,  () => ({ item: 'lingote_ouro', qty: 1, rare: true })],
  ].filter(([, f]) => { const r = f(); return !r.item || ITEMS[r.item]; });
  let tot = 0; for (const [w] of table) tot += w;
  let r = Math.random() * tot;
  for (const [w, f] of table) { r -= w; if (r <= 0) return f(); }
  return table[0][1]();
}

/* escolhe um lugar livre, fora da vila/cidadela e que o herói consegue alcançar */
function findDigSpot() {
  const p = S.player; if (!p) return null;
  const px = Math.floor(p.x / T), py = Math.floor(p.y / T);
  for (let tries = 0; tries < 40; tries++) {
    const a = Math.random() * Math.PI * 2, d = randf(DIG.NEAR[0], DIG.NEAR[1]);
    const X = Math.round(px + Math.cos(a) * d), Y = Math.round(py + Math.sin(a) * d);
    if (!inMap(X, Y) || isSolidTile(X, Y)) continue;
    if (isSolidTile(X - 1, Y) || isSolidTile(X + 1, Y) || isSolidTile(X, Y - 1) || isSolidTile(X, Y + 1)) continue;
    if (isSafeRegion(World.region[gi(X, Y)])) continue;
    const wx = X * T + 8, wy = Y * T + 12;
    if (World.nodes.some(n => dist(n.x, n.y, wx, wy) < 2 * T) || S.digs.some(g => dist(g.x, g.y, wx, wy) < 4 * T)) continue;
    const path = findPath(p.x / T, p.y / T, X + 0.5, Y + 0.5, 2500);
    if (!path) continue;
    return { x: wx, y: wy };
  }
  return null;
}

function updateDigs(dt) {
  if (!S.digs) S.digs = [];
  for (let i = S.digs.length - 1; i >= 0; i--) {
    const g = S.digs[i]; g.t += dt;
    if (g.dug ? g.t > 8 : g.t > DIG.LIFE) S.digs.splice(i, 1);
  }
  if (!S.player || S.player.dead) return;
  S.digTimer = (S.digTimer || 4) - dt;
  if (S.digTimer <= 0) {
    S.digTimer = DIG.EVERY * randf(0.7, 1.3);
    const alive = S.digs.filter(g => !g.dug).length;
    if (alive < DIG.MAX) { const spot = findDigSpot(); if (spot) S.digs.push({ x: spot.x, y: spot.y, t: 0, dug: false, seed: Math.random() * 10 }); }
  }
}

function digAt(g) {
  if (g.dug) return;
  const loot = digLoot();
  if (loot.item && !canAdd(loot.item, loot.qty)) { UI.toast('Mochila cheia! Libere espaço antes de cavar.'); return; }
  g.dug = true; g.t = 0;
  burst(g.x, g.y - 4, '#9a6a3c', 14, 55); burst(g.x, g.y - 4, '#5a3a20', 8, 40);
  Game.shake = Math.max(Game.shake, 0.08);
  if (loot.gold) {
    S.gold += loot.gold; Sfx.coin();
    floater(g.x, g.y - 18, `+${loot.gold} ouro`, '#f7d36b', loot.rare ? 1.1 : 0.9);
    log(loot.rare ? `Você desenterrou um pote com ${loot.gold} de ouro!` : `Você cavou e achou ${loot.gold} de ouro.`, 'loot');
  } else {
    addItem(loot.item, loot.qty); Sfx.pickup();
    const nm = ITEMS[loot.item].name;
    floater(g.x, g.y - 18, `+${loot.qty > 1 ? loot.qty + ' ' : ''}${nm}`, loot.rare ? '#f7d36b' : '#ffffff', loot.rare ? 1.05 : 0.85);
    log(`Você cavou e achou ${loot.qty > 1 ? loot.qty + 'x ' : ''}${nm}.`, 'loot');
  }
  if (loot.rare) { burst(g.x, g.y - 8, '#f7d36b', 18, 70); UI.toast('Achado raro!'); }
  S.dirty = true;
}

function drawDig(ctx, g, t) {
  if (g.dug) { DigArt.draw(ctx, 4, g.x, g.y, g.t > 6 ? Math.max(0, 1 - (g.t - 6) / 2) : 1); return; }
  // aparece crescendo do chão e pisca um pouco antes de sumir
  const born = Math.min(1, g.t / 0.5);
  const fading = g.t > DIG.LIFE - 10 ? (Math.sin(g.t * 10) > 0 ? 0.45 : 1) : 1;
  const f = Math.floor(t * 4 + g.seed) % 4;
  DigArt.draw(ctx, f, g.x, g.y, born * fading);
}
