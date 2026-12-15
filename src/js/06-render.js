/* =========================================================
   06-render.js — desenho do mundo no canvas
   ========================================================= */

const Game = {
  canvas: null, ctx: null, scale: 3, dpr: 1, camX: 0, camY: 0, vw: 0, vh: 0, shake: 0, dark: 0,
  darkCanvas: null, darkCtx: null, hover: null,
};

function resizeCanvas() {
  const c = Game.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight;
  Game.dpr = dpr;
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  // escala inteira do pixel art: ~16 tiles na menor dimensão
  Game.scale = clamp(Math.round(Math.min(w, h) / 260), 2, 4) * dpr;
  Game.vw = c.width / Game.scale; Game.vh = c.height / Game.scale;
  Game.ctx.imageSmoothingEnabled = false;
  if (!Game.darkCanvas) { [Game.darkCanvas, Game.darkCtx] = makeCanvas(1, 1); }
  Game.darkCanvas.width = c.width; Game.darkCanvas.height = c.height;
}
function worldToScreen(x, y) { // em pixels CSS
  return { x: (x - Game.camX) * Game.scale / Game.dpr, y: (y - Game.camY) * Game.scale / Game.dpr };
}
function screenToWorld(sx, sy) {
  return { x: sx * Game.dpr / Game.scale + Game.camX, y: sy * Game.dpr / Game.scale + Game.camY };
}
function updateCamera(dt, snap = false) {
  const p = S.player;
  const tx = p.x - Game.vw / 2, ty = p.y - 10 - Game.vh / 2;
  const k = snap ? 1 : 1 - Math.pow(0.0005, dt);
  Game.camX = lerp(Game.camX, tx, k); Game.camY = lerp(Game.camY, ty, k);
  Game.camX = clamp(Game.camX, 0, Math.max(0, MW * T - Game.vw));
  Game.camY = clamp(Game.camY, 0, Math.max(0, MH * T - Game.vh));
}

/* aparência do herói muda com o equipamento */
function heroLook() {
  const key = `hero-${S.eq.armadura}-${S.eq.capacete}`;
  if (!heroLook.cache) heroLook.cache = {};
  if (!heroLook.cache[key]) {
    const C = Object.assign({}, LOOKS.hero.C), o = Object.assign({}, LOOKS.hero.o);
    // couro: colete marrom sobre camisa escura · ferro: túnica azul com ombreiras de aço
    if (S.eq.armadura === 'armadura_couro') { o.vest = '#74462a'; C.tunic = '#45303c'; C.tunicD = '#2e2028'; C.pants = '#3a3348'; C.boots = '#2a2030'; C.belt = '#2a1a10'; }
    if (S.eq.armadura === 'armadura_ferro') { C.tunic = '#3d68a8'; C.tunicD = '#294c80'; C.pants = '#34405e'; C.boots = '#3a2a24'; o.pauldron = '#bcc8d8'; o.bareArms = false; }
    if (S.eq.capacete === 'capacete_couro') o.helmet = '#8a5a30';
    if (S.eq.capacete === 'capacete_ferro') o.helmet = '#b8c2d2';
    if (S.eq.capacete === 'elmo_guardiao') { o.fullHelm = '#6ab8c8'; o.plume = '#7ff6ff'; }
    heroLook.cache[key] = { key, C, o };
  }
  return heroLook.cache[key];
}

function decorSprite(d, t) {
  const img = sceneryFor(d);   // imagem do pacote, se houver
  if (img) return img;
  switch (d.kind) {
    case 'flora': return floraSprite(d.v, d.pal || 0);
    case 'stone': return stoneSprite(d.v);
    case 'oak': return oakSprite(d.v % 3);
    case 'pine': return pineSprite(d.v % 2);
    case 'bush': return bushSprite(d.v % 3);
    case 'rock': return rockSprite(d.v % 3);
    case 'crystal': return crystalSprite(d.v % 2);
    case 'stalag': return stalagmiteSprite();
    case 'pillar': return pillarSprite(d.v ? 1 : 0);
    case 'statue': return statueSprite();
    case 'house': return houseSprite(d.roof);
    case 'fence': return fenceSprite(d.v);
    case 'fountain': return fountainSprite(Math.floor(t * 4) % 2);
    case 'stall': return stallSprite(d.color);
    case 'lamp': return lampSprite();
    case 'tent': return tentSprite();
    case 'sign': return signSprite();
    case 'fire': return campfireSprite(Math.floor(t * 6) % 2);
    case 'shrine': return shrineSprite(Math.floor(t * 2) % 2);
    case 'deadtree': return deadTreeSprite();
    case 'grave': return gravestoneSprite();
    case 'castelo': return castleSprite();
    case 'torre': return towerSprite();
    case 'cacto': return cactusSprite(d.v || 0);
    case 'movel': return movelSprite(d, t);
  }
  return null;
}

function shadow(ctx, x, y, w, a = 0.28) {
  ctx.fillStyle = `rgba(10,8,20,${a})`;
  ctx.beginPath(); ctx.ellipse(x, y - 1, w, w * 0.38, 0, 0, Math.PI * 2); ctx.fill();
}
function blit(ctx, s, x, y, scale = 1, alpha = 1) {
  if (!s) return;
  if (alpha < 1) ctx.globalAlpha = alpha;
  if (scale === 1) ctx.drawImage(s.c, Math.round(x - s.ax), Math.round(y - s.ay));
  else ctx.drawImage(s.c, Math.round(x - s.ax * scale), Math.round(y - s.ay * scale), Math.round(s.c.width * scale), Math.round(s.c.height * scale));
  if (alpha < 1) ctx.globalAlpha = 1;
}
const hurtCache = new Map();
function hurtVersion(s) {
  let h = hurtCache.get(s); if (!h) { h = { c: tinted(s.c, '#ffffff', 0.75), ax: s.ax, ay: s.ay }; hurtCache.set(s, h); } return h;
}

function monsterSprite(m) {
  const d = m.d, t = m.animT;
  const f = m.moving ? Math.floor(t * 8) % 4 : 0;
  const atk = m.atkT > 0 ? 1 : 0;
  switch (d.kind) {
    case 'slime': return slimeSprite(d.color, atk ? 2 : (m.moving ? Math.floor(t * 6) % 2 : Math.floor(t * 2) % 2));
    case 'wolf': if (m.dir === 1 || m.dir === 2) m.hdir = m.dir; return wolfSprite(f, m.hdir || 1);
    case 'goblin': return humanSprite('goblin', LOOKS.goblin.C, LOOKS.goblin.o, m.dir, f, atk, 'sword');
    case 'goblin_chefe': return humanSprite('goblin_chefe', LOOKS.goblin_chefe.C, LOOKS.goblin_chefe.o, m.dir, f, atk, 'axe');
    case 'skeleton': return humanSprite('skeleton', LOOKS.skeleton.C, LOOKS.skeleton.o, m.dir, f, atk, 'sword');
    case 'spider': return spiderSprite(m.moving ? Math.floor(t * 10) % 2 : 0);
    case 'golem': return golemSprite(f, atk);
  }
}

function drawBar(ctx, x, y, w, frac, col = '#e0504a') {
  ctx.fillStyle = '#1a1222'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 4);
  ctx.fillStyle = '#4a1a1a'; ctx.fillRect(x - w / 2, y, w, 2);
  ctx.fillStyle = col; ctx.fillRect(x - w / 2, y, Math.max(0, Math.round(w * frac)), 2);
}
function pixelText(ctx, text, x, y, color, size = 8, align = 'center') {
  ctx.font = `600 ${size}px "Pixelify Sans", "Courier New", monospace`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(2, size / 3.2); ctx.strokeStyle = '#120c18'; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}

function render() {
  const ctx = Game.ctx, sc = Game.scale, t = S.time, p = S.player;
  let shX = 0, shY = 0;
  if (Game.shake > 0) { shX = randf(-2, 2); shY = randf(-2, 2); }
  const camX = Math.round((Game.camX + shX) * sc) / sc, camY = Math.round((Game.camY + shY) * sc) / sc;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1216'; ctx.fillRect(0, 0, Game.canvas.width, Game.canvas.height);
  ctx.setTransform(sc, 0, 0, sc, -camX * sc, -camY * sc);
  ctx.imageSmoothingEnabled = false;

  const vx0 = camX - 48, vy0 = camY - 48, vx1 = camX + Game.vw + 48, vy1 = camY + Game.vh + 80;
  // ---- chão ----
  const gx = Math.max(0, Math.floor(camX)), gy = Math.max(0, Math.floor(camY));
  const gw = Math.min(MW * T - gx, Math.ceil(Game.vw) + 2), gh = Math.min(MH * T - gy, Math.ceil(Game.vh) + 2);
  ctx.drawImage(World.groundCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
  // brilho da água
  const wt = World.waterTiles;
  ctx.fillStyle = 'rgba(200,236,255,0.55)';
  for (let i = 0; i < wt.length; i += 2) {
    const tx = wt[i], ty = wt[i + 1], px = tx * T, py = ty * T;
    if (px < vx0 || px > vx1 || py < vy0 || py > vy1) continue;
    const ph = (t * 6 + tx * 5 + ty * 9) % 16;
    if (((tx * 3 + ty) & 3) === 0) ctx.fillRect(px + (ph | 0), py + 6 + ((tx + ty) % 5), 3, 1);
    if (((tx + ty * 5) & 3) === 1) ctx.fillRect(px + ((ph + 8) % 16 | 0), py + 11, 2, 1);
  }

  for (const c of World.chao || []) Vila.drawGround(ctx, c);
  // ---- marcas no chão: alvo, ataques do chefe ----
  for (const s of S.slams) {
    const k = Math.min(1, s.t / s.warn);
    ctx.fillStyle = `rgba(230,60,50,${s.done ? 0.45 : 0.16})`;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,90,70,0.9)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
    if (!s.done) { ctx.fillStyle = 'rgba(255,90,70,0.35)'; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * k, s.r * 0.62 * k, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  if (S.target && S.target.state !== 'dead') {
    const m = S.target, r = (m.d.boss ? 18 : m.d.scale ? 11 : 9) + Math.sin(t * 6) * 1;
    ctx.strokeStyle = m.d.aggro || m.provoked ? '#ff6a4a' : '#f0b54a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(m.x, m.y - 1, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // destino do clique
  if (p.path && p.path.length && !p.chase) {
    const [tx, ty] = p.path[p.path.length - 1];
    ctx.strokeStyle = 'rgba(240,181,74,0.8)'; ctx.lineWidth = 1;
    const r = 4 + Math.sin(t * 8);
    ctx.beginPath(); ctx.ellipse(tx * T + 8, ty * T + 10, r, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // ---- lista ordenada por profundidade ----
  const list = [];
  for (const d of World.decor) { const hw = d.w ? d.w / 2 + 8 : 40; if (d.x > vx0 - hw && d.x < vx1 + hw && d.y > vy0 && d.y < vy1 + 200) list.push(d); }
  for (const n of World.nodes) if (n.x > vx0 && n.x < vx1 && n.y > vy0 && n.y < vy1 && n.kind !== 'sign') list.push({ node: n, y: n.y });
  for (const m of S.monsters) if (m.state !== 'dead' || m.deadT < (m.d.sheet ? 1.4 : 0.6)) if (m.x > vx0 && m.x < vx1 && m.y > vy0 && m.y < vy1 + 20) list.push({ mon: m, y: m.y });
  for (const n of S.npcs) if (n.x > vx0 && n.x < vx1 && n.y > vy0 && n.y < vy1) list.push({ npc: n, y: n.y });
  for (const d of S.drops) if (d.x > vx0 && d.x < vx1 && d.y > vy0 && d.y < vy1) list.push({ drop: d, y: d.y - 2 });
  for (const g of S.digs || []) if (g.x > vx0 - 16 && g.x < vx1 + 16 && g.y > vy0 && g.y < vy1 + 16) list.push({ dig: g, y: g.y - 6 });
  list.push({ player: p, y: p.y });
  list.sort((a, b) => a.y - b.y);

  let heroHidden = false;
  for (const e of list) {
    if (e.kind === 'ilha') {
      // coluna de objeto alto da ilha: fica translúcida se esconder o herói
      let a = 1;
      if (Math.abs(p.x - e.x) < 12 && p.y < e.y - 2 && p.y > e.y - e.h * T + 6) { a = 0.5; heroHidden = true; }
      Island.drawStrip(ctx, e, a);
    } else if (e.kind === 'ilha_anim') {
      Island.drawAnim(ctx, e, t);
    } else if (e.kind === 'predio') {
      let a = 1;
      if (p.x > e.left + 8 && p.x < e.left + e.w - 8 && p.y < e.y - 4 && p.y > e.top + 12) { a = 0.55; heroHidden = true; }
      Vila.draw(ctx, e, a);
    } else if (e.kind === 'figurante') {
      if (Moradores.ready(e.spr)) Moradores.draw(ctx, e.spr, e.dir, t, e.seed, e.x, e.y - 2);
    } else if (e.kind === 'loja') {
      // loja em imagem (armaria por dentro / tenda): fica translúcida se o herói passar por trás
      const img = NpcArt.get(e.scene);
      if (img) {
        const w = img.width / ART_SCALE, h = img.height / ART_SCALE;
        let a = 1;
        if (p.x > e.left + 4 && p.x < e.left + w - 4 && p.y < e.y - 4 && p.y > e.top + 10) { a = 0.55; heroHidden = true; }
        NpcArt.drawScene(ctx, e.scene, e.left, e.top, a);
      }
    } else if (e.kind) {
      const s = decorSprite(e, t);
      // árvores e casas ficam translúcidas quando escondem o herói
      let a = 1;
      if (s && e.y > p.y && (e.kind === 'house' || ((s.h || s.c.height) > 26 && e.kind !== 'fence' && e.kind !== 'lamp'))) {
        const half = s.w ? s.w / 2 : s.c.width / 2, cx = s.w ? e.x : e.x - s.ax + half, top = e.y - (s.h || s.ay);
        if (Math.abs(p.x - cx) < half - 2 && p.y - 12 > top && p.y < e.y - 6) { a = s.w ? 0.5 : 0.55; heroHidden = true; }
      }
      if (e.kind === 'crystal' || e.kind === 'lamp' || e.kind === 'fire') {
        ctx.fillStyle = e.kind === 'crystal' ? ['rgba(79,209,232,0.18)', 'rgba(167,124,255,0.18)', 'rgba(255,90,80,0.18)', 'rgba(220,245,255,0.22)', 'rgba(120,230,90,0.18)'][e.v || 0] : 'rgba(255,210,122,0.16)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y - 6, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
      }
      blit(ctx, s, e.x, e.y, 1, a);
    } else if (e.node) {
      const n = e.node;
      if (n.kind === 'herb') {
        blit(ctx, herbSprite(!n.ready), n.x, n.y);
        if (n.ready && Math.sin(t * 3 + n.x) > 0.6) { ctx.fillStyle = '#c8fff4'; ctx.fillRect(n.x - 4 + ((t * 7) % 8 | 0), n.y - 14, 1, 1); }
      } else if (n.kind === 'chest') blit(ctx, chestSprite(S.opened[n.id] ? 1 : 0), n.x, n.y);
    } else if (e.dig) {
      drawDig(ctx, e.dig, t);
    } else if (e.drop) {
      const d = e.drop, bob = Math.sin(t * 4 + d.x) * 1.5 - (d.t < 0.3 ? (0.3 - d.t) * 40 : 0);
      shadow(ctx, d.x, d.y, 4, 0.22);
      if (d.gold) {
        ctx.drawImage(iconCanvas('_coin'), Math.round(d.x - 5), Math.round(d.y - 10 + bob), 10, 10);
      } else {
        ctx.fillStyle = 'rgba(255,240,180,0.25)'; ctx.beginPath(); ctx.arc(d.x, d.y - 6 + bob, 7, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(iconCanvas(d.item), Math.round(d.x - 6), Math.round(d.y - 13 + bob), 12, 12);
      }
    } else if (e.npc) {
      const n = e.npc;
      n.animT += 0;
      shadow(ctx, n.x, n.y, 6);
      const nsh = n.d.sheet && MonSheets[n.d.sheet];
      if (n.d.spr && Moradores.ready(n.d.spr)) Moradores.draw(ctx, n.d.spr, n.dir, t, n.bob, n.x, n.y);
      else if (n.d.art && NpcArt.has(n.d.art)) NpcArt.draw(ctx, n.d.art, n.dir, t, n.bob, n.x, n.y);
      else if (nsh && nsh.ready()) nsh.draw(ctx, 'idle', (t * 6 + n.bob) % nsh.frames('idle'), n.dir === 1 ? 1 : 2, n.x, n.y);
      else if (n.d.look) {
        const L = LOOKS[n.d.look];
        const idleF = (Math.floor((t + n.bob) * 1.2) % 6 === 0) ? 1 : 0;
        blit(ctx, humanSprite(n.d.look, L.C, L.o, n.dir, idleF), n.x, n.y);
      }
      const mk = npcMarker(n.id);
      const near = dist(p.x, p.y, n.x, n.y) < 4.5 * T;
      const nh = n.d.spr && Moradores.ready(n.d.spr) ? Moradores.height(n.d.spr) + 6 : 33;
      if (near || mk) pixelText(ctx, n.d.name, n.x, n.y - nh, '#f4e8c8', 6.5);
      if (mk) {
        const by = n.y - nh - 9 + Math.sin(t * 4) * 1.5;
        ctx.fillStyle = '#1a1222'; ctx.fillRect(n.x - 4, by - 9, 8, 10);
        ctx.fillStyle = mk === '?' ? '#6fd08c' : '#f0b54a'; ctx.fillRect(n.x - 3, by - 8, 6, 8);
        pixelText(ctx, mk, n.x, by - 1.5, '#1a1222', 8);
      }
    } else if (e.mon) {
      drawMonster(ctx, e.mon, t);
    } else if (e.player) {
      drawPlayer(ctx, p, t);
    }
  }

  // silhueta do herói por cima das copas, para ele nunca sumir atrás das árvores
  if (heroHidden && !p.dead) { ctx.globalAlpha = 0.45; drawPlayer(ctx, p, t); ctx.globalAlpha = 1; }

  // ---- projéteis ----
  for (const pr of S.projectiles) {
    if (pr.kind === 'orb') {
      ctx.fillStyle = 'rgba(127,246,255,0.35)'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d6fbff'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 2.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.ang || 0);
      ctx.fillStyle = '#d8d0b8'; ctx.fillRect(-6, -0.5, 9, 1); ctx.fillStyle = '#dfe6ef'; ctx.fillRect(3, -1, 2, 2); ctx.fillStyle = '#e05a4a'; ctx.fillRect(-7, -1, 2, 2);
      ctx.restore();
    }
  }
  // ---- partículas ----
  for (const q of S.particles) {
    ctx.globalAlpha = 1 - q.t / q.life; ctx.fillStyle = q.color; ctx.fillRect(q.x, q.y, q.size, q.size);
  }
  ctx.globalAlpha = 1;

  // ---- escuridão da caverna ----
  const inCave = regionAt(p.x, p.y) === 4;
  Game.dark = lerp(Game.dark, inCave ? 0.78 : 0, 0.06);
  if (Game.dark > 0.02) drawDarkness(camX, camY);

  // ---- textos flutuantes (por cima da escuridão) ----
  ctx.setTransform(sc, 0, 0, sc, -camX * sc, -camY * sc);
  Casas.drawMask(ctx);   // dentro de casa: o resto do mapa fica preto
  for (const f of S.floaters) {
    const a = f.t > f.life - 0.3 ? (f.life - f.t) / 0.3 : 1;
    ctx.globalAlpha = a;
    const pop = f.t < 0.12 ? 1 + (0.12 - f.t) * 3 : 1;
    pixelText(ctx, f.text, f.x, f.y, f.color, 8 * f.size * pop);
  }
  ctx.globalAlpha = 1;

  drawQuestArrow(ctx, camX, camY);
}

function drawPlayer(ctx, p, t) {
  const L = heroLook();
  const w = stats().weapon;
  shadow(ctx, p.x, p.y, 6);
  const weapon = w === 'none' ? null : w;
  // herói em imagens (assets/heroi): usado com espada ou sem arma
  // herói em camadas (assets/heroi_base): visual escolhido + peças equipadas
  if (HeroAvatar.ready()) { drawPlayerSheet(ctx, p); return; }
  if (p.dead) {
    // morte: ajoelha, cai e fica vermelho por um instante (como na folha de referência)
    const s0 = humanSprite(L.key, L.C, L.o, p.dir === 3 ? 0 : p.dir, 8, 0, weapon);
    const s = p.deadT < 0.9 ? redVersion(s0) : s0;
    ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y));
    if (p.deadT < 0.22) { ctx.scale(1, 0.82); ctx.drawImage(s.c, -s.ax, -s.ay); }
    else {
      const k = Math.min(1, (p.deadT - 0.22) * 6), side = p.dir === 2 ? -1 : 1;
      ctx.translate(0, -3); ctx.rotate(side * k * Math.PI / 2); ctx.drawImage(s.c, -s.ax, -s.ay + 3);
    }
    ctx.restore();
    return;
  }
  const f = p.moving ? Math.floor(p.animT * 9) % 4 : (Math.floor(p.animT * 1.6) % 2 ? 8 : 0);
  const phase = p.atkT > ATK_TIME * 0.66 ? 1 : p.atkT > ATK_TIME * 0.33 ? 2 : p.atkT > 0 ? 3 : 0;
  let s = humanSprite(L.key, L.C, L.o, p.dir, phase ? 0 : f, phase, weapon);
  if (p.hurtT > 0.05) s = redVersion(s);
  const kb = p.hurtT > 0 ? Math.sin(p.hurtT * 40) * 0.8 : 0;
  blit(ctx, s, p.x + kb, p.y);
  // rastro do golpe: lua crescente branca e azul
  if (phase >= 2 && (w === 'none' || w === 'sword' || w === 'swordIron')) {
    const ang = [Math.PI / 2, Math.PI, 0, -Math.PI / 2][p.dir];
    const k = 1 - p.atkT / (ATK_TIME * 0.66);
    const a0 = ang - 1.5 + k * 0.5, a1 = ang - 0.6 + k * 2.0;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(170,215,255,${0.75 - k * 0.6})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y - 9, 15, a0, a1); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.95 - k * 0.7})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p.x, p.y - 9, 15, a0 + 0.15, a1); ctx.stroke();
    ctx.lineCap = 'butt';
  }
}
function drawPlayerSheet(ctx, p) {
  const H = HeroAvatar;
  let anim, frame;
  if (p.dead) { anim = 'death'; frame = p.deadT * 10; }                                         // para no último quadro
  else if (p.atkT > 0) { anim = p.moving ? 'walk_attack' : 'attack'; frame = (1 - p.atkT / ATK_TIME) * H.frames(anim); }   // golpe andando ou parado
  else if (p.hurtT > 0) { anim = 'hurt'; frame = (1 - p.hurtT / 0.25) * H.frames('hurt'); }
  else if (p.moving) { anim = 'walk'; frame = (p.animT * 11) % H.frames('walk'); }
  else { anim = 'idle'; frame = (p.animT * 8) % H.frames('idle'); }
  const kb = !p.dead && p.hurtT > 0 ? Math.sin(p.hurtT * 40) * 0.8 : 0;
  H.draw(ctx, anim, frame, p.dir, p.x + kb, p.y);
}
const redCache = new Map();
function redVersion(s) {
  let r = redCache.get(s); if (!r) { r = { c: tinted(s.c, '#d6302c', 0.62), ax: s.ax, ay: s.ay }; redCache.set(s, r); } return r;
}

function drawMonster(ctx, m, t) {
  const d = m.d;
  const sh = monsterSheet(m);
  if (sh) {
    // monstro em imagens: escolhe a animação pelo estado
    let anim, frame, alpha = m.state === 'return' ? 0.55 : 1;
    if (m.state === 'dead') { anim = 'death'; frame = m.deadT * 11; if (m.deadT > 0.9) alpha = Math.max(0, 1 - (m.deadT - 0.9) / 0.5); }
    else if (m.atkT > 0) { anim = 'attack'; frame = (1 - m.atkT / (m.atkDur || 0.5)) * sh.frames('attack'); }
    else if (m.hurtT > 0) { anim = 'hurt'; frame = (1 - m.hurtT / 0.18) * sh.frames('hurt'); }
    else if (m.moving) { anim = 'walk'; frame = (m.animT * 10) % sh.frames('walk'); }
    else { anim = 'idle'; frame = (m.animT * 7) % sh.frames('idle'); }
    shadow(ctx, m.x, m.y, d.elite ? 9 : 6);
    const sdir = sh.side ? (m.dir === 1 || m.dir === 2 ? (m.hdir = m.dir) : (m.hdir || 2)) : m.dir;
    sh.draw(ctx, anim, frame, sdir, m.x, m.y, alpha);
    if (m.state === 'dead') return;
    drawMonsterLabel(ctx, m, m.y - sh.height() - 3);
    return;
  }
  const s0 = monsterSprite(m);
  if (!s0) return;
  const sc = d.scale || 1;
  let alpha = m.state === 'return' ? 0.55 : 1;
  if (m.state === 'dead') alpha = Math.max(0, 1 - m.deadT / 0.6);
  shadow(ctx, m.x, m.y, (d.boss ? 15 : d.kind === 'wolf' ? 8 : 6) * sc);
  const s = m.hurtT > 0.06 ? hurtVersion(s0) : s0;
  if (d.boss) { ctx.fillStyle = `rgba(127,246,255,${0.12 + Math.sin(t * 3) * 0.05})`; ctx.beginPath(); ctx.ellipse(m.x, m.y - 18, 22, 22, 0, 0, Math.PI * 2); ctx.fill(); }
  blit(ctx, s, m.x, m.y, sc, alpha);
  if (m.state === 'dead') return;
  drawMonsterLabel(ctx, m, m.y - s.ay * sc - 4);
}
function drawMonsterLabel(ctx, m, top) {
  const d = m.d;
  const show = m.hp < m.maxHp || S.target === m || d.boss || d.elite;
  if (show) drawBar(ctx, m.x, top, d.boss ? 34 : d.elite ? 24 : 16, m.hp / m.maxHp, d.boss ? '#ff8a3a' : '#e0504a');
  const pl = S.player;
  if (S.target === m || d.boss || d.elite || Game.hover === m) {
    void pl;
    const danger = d.lvl - S.level;
    const col = danger >= 3 ? '#ff6a5a' : danger >= 1 ? '#ffc96a' : '#e8f0e0';
    pixelText(ctx, `${d.name} · Nv ${d.lvl}`, m.x, top - 3, col, 6);
  }
}

function drawDarkness(camX, camY) {
  const dc = Game.darkCtx, W = Game.darkCanvas.width, H = Game.darkCanvas.height, sc = Game.scale;
  dc.setTransform(1, 0, 0, 1, 0, 0);
  dc.globalCompositeOperation = 'source-over';
  dc.clearRect(0, 0, W, H);
  dc.fillStyle = `rgba(8,5,16,${Game.dark})`; dc.fillRect(0, 0, W, H);
  dc.globalCompositeOperation = 'destination-out';
  const hole = (wx, wy, r, k = 1) => {
    const x = (wx - camX) * sc, y = (wy - camY) * sc, R = r * sc;
    if (x < -R || y < -R || x > W + R || y > H + R) return;
    const g = dc.createRadialGradient(x, y, R * 0.15, x, y, R);
    g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    dc.fillStyle = g; dc.beginPath(); dc.arc(x, y, R, 0, Math.PI * 2); dc.fill();
  };
  const p = S.player;
  hole(p.x, p.y - 8, 6.5 * T + Math.sin(S.time * 3) * 2, 1);
  for (const d of World.decor) if (d.glow) hole(d.x, d.y - 8, 3 * T, 0.8);
  for (const pr of S.projectiles) if (pr.kind === 'orb') hole(pr.x, pr.y, 1.6 * T, 0.8);
  const ctx = Game.ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(Game.darkCanvas, 0, 0);
}

/* seta dourada que aponta para o objetivo atual */
function drawQuestArrow(ctx, camX, camY) {
  const q = trackedQuest(); if (!q || S.player.dead || Casas.roomAt(S.player.x, S.player.y)) return;
  const pos = questMarkerPos(q); if (!pos) return;
  const sc = Game.scale, t = S.time;
  const sx = (pos.x - camX), sy = (pos.y - camY);
  const margin = 18;
  ctx.setTransform(sc, 0, 0, sc, 0, 0);
  const onScreen = sx > margin && sx < Game.vw - margin && sy > margin + 20 && sy < Game.vh - margin;
  if (onScreen) {
    const isNpc = S.npcs.some(n => n.x === pos.x && n.y === pos.y);
    if (isNpc) return; // NPCs já mostram ! e ?
    const y = sy - 30 + Math.sin(t * 5) * 2;
    ctx.fillStyle = '#1a1222'; ctx.beginPath(); ctx.moveTo(sx - 6, y - 7); ctx.lineTo(sx + 6, y - 7); ctx.lineTo(sx, y + 2); ctx.fill();
    ctx.fillStyle = '#f0b54a'; ctx.beginPath(); ctx.moveTo(sx - 4, y - 6); ctx.lineTo(sx + 4, y - 6); ctx.lineTo(sx, y); ctx.fill();
    return;
  }
  // bússola: a seta gira ao redor do herói apontando para o objetivo
  const cx = S.player.x - camX, cy = S.player.y - 10 - camY;
  const ang = Math.atan2(sy - cy, sx - cx);
  const R = 30 + Math.sin(t * 5) * 1.5;
  const ax = cx + Math.cos(ang) * R, ay = cy + Math.sin(ang) * R * 0.85;
  const pulse = 1 + Math.sin(t * 5) * 0.12;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#1a1222'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0b54a'; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -5); ctx.lineTo(-1.5, 0); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
  ctx.restore();
  const dTiles = Math.round(dist(S.player.x, S.player.y, pos.x, pos.y) / T);
  pixelText(ctx, `${dTiles}m`, ax + Math.cos(ang) * 12, ay + Math.sin(ang) * 10 + 3, '#f0b54a', 6.5);
}

function renderMinimap() {
  const c = $('minimap'); if (!c || !S.settings.minimap) return;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  // o mundo ficou grande: o minimapa mostra só a área em volta do herói
  const V = Math.min(MW, 96), Vh = Math.min(MH, V * c.height / c.width), k = c.width / V;
  // dentro de casa, o marcador fica na porta da casa
  const room = Casas.roomAt(S.player.x, S.player.y);
  const p = room ? { x: room.fora[0] * T + 8, y: (room.fora[1] + 1) * T } : S.player;
  const ox = clamp(p.x / T - V / 2, 0, MW - V), oy = clamp(p.y / T - Vh / 2, 0, MH - Vh);
  x.fillStyle = '#10131c'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(World.miniCanvas, ox, oy, V, Vh, 0, 0, c.width, c.height);
  const X = wx => (wx / T - ox) * k, Y = wy => (wy / T - oy) * k;
  x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1;
  x.strokeRect(X(Game.camX) + .5, Y(Game.camY) + .5, Game.vw / T * k, Game.vh / T * k);
  for (const n of S.npcs) { x.fillStyle = npcMarker(n.id) ? '#f0b54a' : '#e8e2d0'; x.fillRect(X(n.x) - 1, Y(n.y) - 1, 2, 2); }
  for (const m of S.monsters) if (m.d.boss && m.state !== 'dead') { x.fillStyle = '#ff6a4a'; x.fillRect(X(m.x) - 2, Y(m.y) - 2, 4, 4); }
  const q = trackedQuest(), pos = q && questMarkerPos(q);
  if (pos) {
    x.fillStyle = '#f0b54a';
    const bx = clamp(X(pos.x), 4, c.width - 4), by = clamp(Y(pos.y), 4, c.height - 4);
    x.beginPath(); x.moveTo(bx, by - 4); x.lineTo(bx + 3, by); x.lineTo(bx, by + 4); x.lineTo(bx - 3, by); x.fill();
  }
  x.fillStyle = '#1a1222'; x.fillRect(X(p.x) - 2.5, Y(p.y) - 2.5, 5, 5);
  x.fillStyle = '#ffffff'; x.fillRect(X(p.x) - 1.5, Y(p.y) - 1.5, 3, 3);
}
