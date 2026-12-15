/* =========================================================
   05-logic.js — estado do jogo, herói, monstros, combate,
   inventário, missões e tutorial. Sem código de desenho aqui.
   ========================================================= */

const WEAPON_PROFILE = {
  none:      { range: 1.15, cd: 0.6 },
  sword:     { range: 1.45, cd: 0.55 },
  swordIron: { range: 1.5, cd: 0.6 },
  staff:     { range: 4.5, cd: 1.0, proj: 'orb' },
  bow:       { range: 6.0, cd: 0.75, proj: 'arrow' },
};
const ATK_TIME = 0.42;           // duração da animação de ataque do herói
const PLAYER_SPEED = 3.7 * T;   // px por segundo
const INV_SIZE = 40;   // 2 páginas de 20 espaços

const S = {
  name: 'Aventureiro', level: 1, xp: 0, gold: 0, look: null,
  inv: [], eq: { arma: null, armadura: null, capacete: null, botas: null, escudo: null, anel: null, amuleto: null },
  quests: {}, tut: 0, opened: {}, killed: 0,
  settings: { sound: true, minimap: true, tutorial: true },
  player: null, monsters: [], npcs: [], drops: [], projectiles: [], floaters: [], particles: [], slams: [],
  target: null, time: 0, regionId: -1, started: false, paused: false, dirty: true,
  flags: { moved: 0, hit: false, picked: false, potion: false },
};

/* ---------------- atributos ---------------- */
const EQUIP_SLOTS = ['arma', 'capacete', 'armadura', 'botas', 'escudo', 'anel', 'amuleto'];
function xpNeeded(lvl) { return Math.floor(20 * Math.pow(lvl, 1.45)); }
function stats() {
  let atk = 5 + (S.level - 1) * 2, def = 1 + (S.level - 1), maxHp = 60 + (S.level - 1) * 14;
  for (const slot of EQUIP_SLOTS) {
    const it = S.eq[slot] && ITEMS[S.eq[slot]];
    if (it) { atk += it.atk || 0; def += it.def || 0; maxHp += it.hp || 0; }
  }
  const w = S.eq.arma ? ITEMS[S.eq.arma].weapon : 'none';
  return { atk, def, maxHp, weapon: w, prof: WEAPON_PROFILE[w] };
}

/* ---------------- mensagens e efeitos ---------------- */
function log(text, cls = '') { UI.log(text, cls); }
function floater(x, y, text, color, size = 1) {
  S.floaters.push({ x: x + randf(-4, 4), y, text: String(text), color, t: 0, life: 1.1, size });
}
function burst(x, y, color, n = 10, spd = 50) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = randf(spd * .3, spd);
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, life: randf(.35, .7), color, size: chance(.3) ? 2 : 1 });
  }
}

/* ---------------- entidades ---------------- */
function makePlayer() {
  return {
    x: World.respawn.x, y: World.respawn.y, dir: 0, moving: false, animT: 0, atkT: 0, hurtT: 0,
    hp: 60, dead: false, deadT: 0, path: null, pending: null, chase: false, cd: 0, lastHurt: -99, lastCombat: -99, repathT: 0, stuck: 0,
  };
}
let monsterId = 0;
function makeMonster(sp) {
  const d = MONSTERS[sp.type];
  const x = sp.x * T + T / 2, y = sp.y * T + T - 4;
  return {
    id: ++monsterId, type: sp.type, d, x, y, sx: x, sy: y, hp: d.hp, maxHp: d.hp, state: 'idle', dir: 0, animT: Math.random(),
    cd: 0, wanderT: randf(1, 4), wx: x, wy: y, path: null, pathT: 0, hurtT: 0, atkT: 0, deadT: 0, respawnT: 0,
    provoked: false, slamT: 5, stuck: 0,
  };
}
function makeNpc(id) {
  const [tx, ty] = World.npcSpots[id];
  return { id, d: NPCS[id], x: tx * T + T / 2, y: ty * T + T - 3, dir: 0, animT: Math.random() * 3, bob: Math.random() * 6 };
}
function initEntities() {
  monsterId = 0;
  S.monsters = World.spawns.map(makeMonster);
  S.npcs = Object.keys(NPCS).map(makeNpc);
  S.drops = []; S.digs = []; S.digTimer = 4; S.projectiles = []; S.floaters = []; S.particles = []; S.slams = [];
  if (!S.player) S.player = makePlayer();
}

/* ---------------- inventário ---------------- */
function countItem(id) { return S.inv.reduce((n, s) => n + (s.id === id ? s.qty : 0), 0); }
function freeSlots() { return INV_SIZE - S.inv.length; }
function canAdd(id, qty = 1) {
  const it = ITEMS[id]; if (!it) return false;
  if (it.stack && S.inv.some(s => s.id === id)) return true;
  return freeSlots() >= (it.stack ? 1 : qty);
}
function addItem(id, qty = 1) {
  const it = ITEMS[id]; if (!it || qty <= 0) return false;
  if (!canAdd(id, qty)) return false;
  if (it.stack) {
    const s = S.inv.find(s => s.id === id);
    if (s) s.qty += qty; else S.inv.push({ id, qty });
  } else for (let i = 0; i < qty; i++) S.inv.push({ id, qty: 1 });
  onInventoryChange();
  return true;
}
function removeItem(id, qty = 1) {
  if (countItem(id) < qty) return false;
  for (let i = S.inv.length - 1; i >= 0 && qty > 0; i--) {
    const s = S.inv[i]; if (s.id !== id) continue;
    const take = Math.min(qty, s.qty); s.qty -= take; qty -= take;
    if (s.qty <= 0) S.inv.splice(i, 1);
  }
  onInventoryChange();
  return true;
}
function onInventoryChange() {
  updateCollectQuests();
  S.dirty = true; UI.refreshOpen();
}
function giveOrDrop(id, qty) {
  if (addItem(id, qty)) { log(`+${qty > 1 ? qty + ' ' : ''}${ITEMS[id].name}`, 'loot'); return; }
  spawnDrop(S.player.x, S.player.y + 6, { item: id, qty });
  log(`Mochila cheia: ${ITEMS[id].name} ficou no chão.`, 'info');
}

function equipFromSlot(index) {
  const s = S.inv[index]; if (!s) return;
  const it = ITEMS[s.id];
  if (!it || !it.slot) { UI.toast('Esse item não pode ser equipado.'); return; }
  if (S.level < (it.lvl || 1)) { UI.toast(`Precisa do nível ${it.lvl} para usar ${it.name}.`); return; }
  const prev = S.eq[it.slot];
  S.inv.splice(index, 1);
  S.eq[it.slot] = s.id;
  if (prev) S.inv.splice(index, 0, { id: prev, qty: 1 });
  Sfx.click(); log(`Equipou ${it.name}.`, 'info');
  clampHp(); onInventoryChange();
}
function unequip(slot) {
  const id = S.eq[slot]; if (!id) return;
  if (freeSlots() < 1) { UI.toast('Mochila cheia. Venda algo antes.'); return; }
  S.eq[slot] = null; S.inv.push({ id, qty: 1 });
  Sfx.click(); log(`Guardou ${ITEMS[id].name} na mochila.`, 'info');
  clampHp(); onInventoryChange();
}
function clampHp() { const st = stats(); S.player.hp = Math.min(S.player.hp, st.maxHp); S.dirty = true; }

function usePotion(preferId) {
  const p = S.player; if (p.dead) return;
  const st = stats();
  if (p.hp >= st.maxHp) { UI.toast('Sua vida já está cheia.'); return; }
  let id = preferId;
  if (!id || !countItem(id)) {
    // escolhe a menor cura que resolve; se nenhuma resolve, a maior que houver
    const miss = st.maxHp - p.hp;
    const have = HEAL_ITEMS.filter(h => countItem(h)).sort((a, b) => ITEMS[a].use.heal - ITEMS[b].use.heal);
    id = have.find(h => ITEMS[h].use.heal >= miss) || have[have.length - 1];
  }
  if (!id || !countItem(id)) { UI.toast('Você não tem poções. A Duna vende na tenda dela!'); return; }
  const heal = ITEMS[id].use.heal;
  removeItem(id, 1);
  const before = p.hp; p.hp = Math.min(st.maxHp, p.hp + heal);
  floater(p.x, p.y - 26, '+' + Math.round(p.hp - before), '#7cf0a0', 1.1);
  burst(p.x, p.y - 10, '#ff8a9a', 12, 40);
  Sfx.potion(); S.flags.potion = true; S.dirty = true;
}
const HEAL_ITEMS = ['maca', 'pocao', 'pocao_media', 'pocao_grande', 'pocao_suprema'];
function useScroll(id) {
  const p = S.player; if (p.dead || !countItem(id)) return;
  removeItem(id, 1);
  burst(p.x, p.y - 10, '#9ad4ff', 20, 60);
  p.x = World.respawn.x; p.y = World.respawn.y; p.path = null; p.chase = false; S.target = null;
  updateCamera(0, true); burst(p.x, p.y - 10, '#9ad4ff', 20, 60);
  Sfx.magic(); log('O pergaminho levou você de volta à vila.', 'info'); S.dirty = true; saveGame();
}
function useItem(index) {
  const s = S.inv[index]; if (!s) return;
  const it = ITEMS[s.id];
  if (it.use && it.use.teleport) { useScroll(s.id); UI.closeWin(); }
  else if (it.use) usePotion(s.id); else if (it.slot) equipFromSlot(index);
}

/* ---------------- drops ---------------- */
function spawnDrop(x, y, o) {
  const a = Math.random() * Math.PI * 2, r = randf(4, 12);
  let dx = x + Math.cos(a) * r, dy = y + Math.sin(a) * r * .6;
  if (!boxFree(dx, dy, 2, 2)) { dx = x; dy = y; }
  S.drops.push(Object.assign({ x: dx, y: dy, t: 0, bounce: 0 }, o));
}
function pickupDrops() {
  const p = S.player;
  for (let i = S.drops.length - 1; i >= 0; i--) {
    const d = S.drops[i];
    if (d.t < 0.35 || dist(p.x, p.y, d.x, d.y) > 15) continue;
    if (d.gold) {
      S.gold += d.gold; floater(d.x, d.y - 10, `+${d.gold} ouro`, '#f7d36b', .9); Sfx.coin();
      S.drops.splice(i, 1); S.flags.picked = true; S.dirty = true;
    } else if (addItem(d.item, d.qty)) {
      log(`Pegou ${d.qty > 1 ? d.qty + 'x ' : ''}${ITEMS[d.item].name}.`, 'loot');
      floater(d.x, d.y - 10, ITEMS[d.item].name, '#ffffff', .8); Sfx.pickup();
      S.drops.splice(i, 1); S.flags.picked = true;
    } else if (!d.warned) { d.warned = true; UI.toast('Mochila cheia! Venda itens para a Duna ou o Tobias.'); }
  }
}

/* ---------------- XP e níveis ---------------- */
function gainXP(n) {
  S.xp += n;
  floater(S.player.x, S.player.y - 34, `+${n} XP`, '#c8b8ff', .85);
  while (S.xp >= xpNeeded(S.level)) {
    S.xp -= xpNeeded(S.level); S.level++;
    const st = stats(); S.player.hp = st.maxHp;
    UI.banner(`Nível ${S.level}!`, `Vida ${st.maxHp} · Ataque ${st.atk} · Defesa ${st.def}`, 'level', 2800);
    log(`Você subiu para o nível ${S.level}! Vida e força aumentaram.`, 'xp');
    burst(S.player.x, S.player.y - 12, '#f7d36b', 30, 90); burst(S.player.x, S.player.y - 12, '#ffffff', 14, 60);
    Sfx.level();
  }
  S.dirty = true;
}

/* ---------------- combate ---------------- */
function rollDamage(atk, def, critChance = 0.08) {
  const crit = chance(critChance);
  let d = atk * randf(0.85, 1.15) - def * 0.5;
  if (crit) d *= 1.7;
  return { dmg: Math.max(1, Math.round(d)), crit };
}
function inRangeOf(p, m, rangeTiles) { return dist(p.x, p.y - 4, m.x, m.y - 4) <= rangeTiles * T + (m.d.scale ? 6 : 0) + (m.d.boss ? 10 : 0); }
function faceToward(e, tx, ty) {
  const dx = tx - e.x, dy = ty - e.y;
  if (Math.abs(dx) > Math.abs(dy)) e.dir = dx < 0 ? 1 : 2; else e.dir = dy < 0 ? 3 : 0;
}
function selectTarget(m, chase = true) {
  if (!m || m.state === 'dead') return;
  S.target = m; S.player.chase = chase; S.player.pending = null; S.dirty = true;
}
function nearestMonster(maxTiles = 7) {
  let best = null, bd = maxTiles * T;
  for (const m of S.monsters) {
    if (m.state === 'dead') continue;
    const d = dist(S.player.x, S.player.y, m.x, m.y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
function attackPressed() {
  const p = S.player; if (p.dead) return;
  if (!S.target || S.target.state === 'dead') {
    const m = nearestMonster(7);
    if (!m) { UI.toast('Nenhum monstro por perto.'); return; }
    selectTarget(m, true);
  } else { p.chase = true; p.path = null; }
}
function playerAttack(m) {
  const p = S.player, st = stats();
  p.cd = st.prof.cd; p.atkT = ATK_TIME; p.lastCombat = S.time;
  faceToward(p, m.x, m.y);
  const r = rollDamage(st.atk, m.d.def);
  if (st.prof.proj) {
    S.projectiles.push({ x: p.x + (p.dir === 1 ? -8 : p.dir === 2 ? 8 : 0), y: p.y - 12, target: m, dmg: r.dmg, crit: r.crit, kind: st.prof.proj, speed: st.prof.proj === 'arrow' ? 260 : 180, t: 0 });
    st.prof.proj === 'orb' ? Sfx.magic() : Sfx.swing();
  } else {
    Sfx.swing();
    hitMonster(m, r.dmg, r.crit);
  }
}
function hitMonster(m, dmg, crit) {
  if (m.state === 'dead' || m.state === 'return') {
    if (m.state === 'return') floater(m.x, m.y - 20, 'imune', '#9db1aa', .8);
    return;
  }
  m.hp -= dmg; m.hurtT = 0.18; m.provoked = true; S.flags.hit = true;
  if (m.state !== 'chase') { m.state = 'chase'; m.path = null; }
  floater(m.x, m.y - (m.d.boss ? 40 : 22), crit ? `${dmg}!` : dmg, crit ? '#ffd23a' : '#ffffff', crit ? 1.35 : 1);
  burst(m.x, m.y - 8, crit ? '#ffd23a' : '#ffffff', crit ? 10 : 5, 45);
  crit ? Sfx.crit() : Sfx.hit();
  if (m.hp <= 0) killMonster(m);
  S.dirty = true;
}
function killMonster(m) {
  m.hp = 0; m.state = 'dead'; m.deadT = 0; m.respawnT = m.d.respawn;
  log(`Você derrotou ${m.d.name}! +${m.d.xp} XP`, 'xp');
  burst(m.x, m.y - 8, m.d.color || '#d8d0c0', 18, 70);
  spawnDrop(m.x, m.y, { gold: randi(m.d.gold[0], m.d.gold[1]) });
  for (const [id, pr] of m.d.drops) if (chance(pr)) spawnDrop(m.x, m.y, { item: id, qty: 1 });
  gainXP(m.d.xp);
  S.killed++;
  questKill(m.type);
  if (S.target === m) { S.target = null; S.player.chase = false; }
  if (m.d.boss) UI.banner('Vitória!', `${m.d.name} foi derrotado`, 'quest', 3500);
}
function hurtPlayer(amount, src) {
  const p = S.player; if (p.dead) return;
  p.hp -= amount; p.hurtT = 0.25; p.lastHurt = S.time; p.lastCombat = S.time;
  floater(p.x, p.y - 28, '-' + amount, '#ff6a5a', 1.05);
  Sfx.hurt(); S.dirty = true;
  if (src && (!S.target || S.target.state === 'dead')) { S.target = src; }
  if (p.hp <= 0) {
    p.hp = 0; p.dead = true; p.deadT = 0; p.path = null; p.chase = false; S.target = null;
    log('Você desmaiou...', 'dmg');
  }
}
function respawnPlayer() {
  const p = S.player, st = stats();
  const lost = Math.floor(S.gold * 0.1);
  S.gold -= lost;
  const rp = respawnPoint(p.x, p.y);
  p.dead = false; p.hp = st.maxHp; p.x = rp.x; p.y = rp.y; p.dir = 0; p.path = null; p.pending = null;
  for (const m of S.monsters) if (m.state === 'chase') { m.state = 'return'; m.path = null; }
  S.slams = [];
  log(lost ? `Você acordou na vila e perdeu ${lost} de ouro.` : 'Você acordou na vila.', 'info');
  burst(p.x, p.y - 12, '#f0b54a', 20, 60);
  S.dirty = true; saveGame();
}

/* ---------------- IA dos monstros ---------------- */
function monsterBlocked(nx, ny) { return isSafeRegion(regionAt(nx, ny)); } // não entram na vila nem na cidadela
/* altar mais perto de onde o herói caiu */
function respawnPoint(x, y) {
  const list = World.respawns || [World.respawn];
  let best = list[0], bd = 1e18;
  for (const r of list) { const d = (r.x - x) ** 2 + (r.y - y) ** 2; if (d < bd) { bd = d; best = r; } }
  return best;
}
function stepToward(m, tx, ty, speed, dt) {
  const dx = tx - m.x, dy = ty - m.y, l = Math.hypot(dx, dy);
  if (l < 1) return true;
  const s = Math.min(l, speed * dt);
  const mx = dx / l * s, my = dy / l * s;
  const moved = moveBox(m, mx, my, m === S.player ? null : monsterBlocked);
  if (Math.abs(dx) > Math.abs(dy)) m.dir = dx < 0 ? 1 : 2; else m.dir = dy < 0 ? 3 : 0;
  m.moving = true;
  if (!moved) m.stuck += dt; else m.stuck = Math.max(0, m.stuck - dt);
  return false;
}
function followPath(e, speed, dt) {
  if (!e.path || !e.path.length) return true;
  const [tx, ty] = e.path[0];
  const cx = tx * T + T / 2, cy = ty * T + T / 2 + 2;
  if (dist(e.x, e.y, cx, cy) < 3) { e.path.shift(); return !e.path.length; }
  stepToward(e, cx, cy, speed, dt);
  return false;
}
function updateMonster(m, dt) {
  const d = m.d, p = S.player;
  m.animT += dt; m.hurtT = Math.max(0, m.hurtT - dt); m.atkT = Math.max(0, m.atkT - dt); m.cd -= dt; m.moving = false;
  if (m.state === 'dead') {
    m.deadT += dt; m.respawnT -= dt;
    if (m.respawnT <= 0 && dist(p.x, p.y, m.sx, m.sy) > 6 * T) {
      Object.assign(m, { x: m.sx, y: m.sy, hp: m.maxHp, state: 'idle', provoked: false, path: null, slamT: 5 });
    }
    return;
  }
  const speed = d.speed * T;
  const dP = dist(m.x, m.y, p.x, p.y) / T;
  const fromHome = dist(m.x, m.y, m.sx, m.sy) / T;
  const playerSafe = p.dead || isSafeRegion(regionAt(p.x, p.y));

  if (m.state === 'return') {
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.5 * dt);
    if (!m.path) m.path = findPath(m.x / T, m.y / T, m.sx / T, m.sy / T, 2500) || [];
    if (followPath(m, speed * 1.3, dt) || m.stuck > 1.5) {
      if (fromHome < 1 || m.stuck > 1.5) { m.x = m.sx; m.y = m.sy; m.state = 'idle'; m.hp = m.maxHp; m.provoked = false; m.path = null; m.stuck = 0; }
      else m.path = null;
    }
    return;
  }
  if (m.state === 'idle' || m.state === 'wander') {
    const sees = !playerSafe && ((d.aggro > 0 && dP < d.aggro) || m.provoked);
    if (sees) { m.state = 'chase'; m.path = null; floater(m.x, m.y - (d.boss ? 44 : 24), '!', '#ff8a5a', 1.2); return; }
    if (m.state === 'idle') {
      m.wanderT -= dt;
      if (m.wanderT <= 0) {
        for (let k = 0; k < 6; k++) {
          const wx = m.sx + randf(-3, 3) * T, wy = m.sy + randf(-3, 3) * T;
          if (boxFree(wx, wy) && regionAt(wx, wy) !== 0) { m.wx = wx; m.wy = wy; m.state = 'wander'; break; }
        }
        m.wanderT = randf(2, 5);
      }
    } else {
      if (stepToward(m, m.wx, m.wy, speed * 0.45, dt) || m.stuck > 0.6) { m.state = 'idle'; m.stuck = 0; }
    }
    return;
  }
  // ---- perseguindo ----
  if (playerSafe || fromHome > d.leash) { m.state = 'return'; m.path = null; if (S.target === m && !p.dead) log(`${d.name} desistiu e voltou.`, 'info'); return; }
  if (d.boss) updateBossSlam(m, dt, dP);
  const reach = d.range + (d.scale ? .2 : 0) + (d.boss ? .5 : 0);
  if (dP > reach) {
    m.pathT -= dt;
    if (m.stuck > 0.4 || (m.path && m.pathT <= 0)) {
      m.path = findPath(m.x / T, m.y / T, p.x / T, p.y / T, 900, (x, y) => World.region[gi(x, y)] === 0);
      m.pathT = 0.6; m.stuck = 0;
    }
    if (m.path && m.path.length) followPath(m, speed, dt);
    else { m.path = null; stepToward(m, p.x, p.y, speed, dt); }
  } else {
    faceToward(m, p.x, p.y);
    if (m.cd <= 0) {
      m.cd = d.cd; m.atkT = d.sheet ? 0.5 : 0.25; m.atkDur = m.atkT;
      const st = stats();
      const r = rollDamage(d.atk, st.def, 0.04);
      hurtPlayer(r.dmg, m);
    }
  }
  // separação simples para não empilharem
  for (const o of S.monsters) {
    if (o === m || o.state === 'dead') continue;
    const dd = dist(m.x, m.y, o.x, o.y);
    if (dd < 10 && dd > 0.01) moveBox(m, (m.x - o.x) / dd * 20 * dt, (m.y - o.y) / dd * 20 * dt, monsterBlocked);
  }
}
function updateBossSlam(m, dt, dP) {
  m.slamT -= dt;
  if (m.slamT <= 0 && dP < 5) {
    m.slamT = randf(6, 8);
    S.slams.push({ x: m.x, y: m.y - 4, r: 2.6 * T, t: 0, warn: 1.25, owner: m });
    floater(m.x, m.y - 50, 'Vai bater o chão!', '#ff8a5a', 1);
  }
}
function updateSlams(dt) {
  const p = S.player;
  for (let i = S.slams.length - 1; i >= 0; i--) {
    const s = S.slams[i]; s.t += dt;
    if (s.t >= s.warn && !s.done) {
      s.done = true; Sfx.slam(); burst(s.x, s.y, '#c8b8a0', 30, 110);
      if (!p.dead && s.owner.state !== 'dead' && dist(p.x, p.y, s.x, s.y) < s.r) {
        const r = rollDamage(s.owner.d.atk * 1.9, stats().def, 0); hurtPlayer(r.dmg, s.owner);
      }
      Game.shake = 0.35;
    }
    if (s.t > s.warn + 0.35) S.slams.splice(i, 1);
  }
}

/* ---------------- herói ---------------- */
function updatePlayer(dt) {
  const p = S.player, st = stats();
  p.animT += dt; p.atkT = Math.max(0, p.atkT - dt); p.hurtT = Math.max(0, p.hurtT - dt); p.cd -= dt;
  if (p.dead) { p.deadT += dt; if (p.deadT > 1.4 && !UI.deathShown) UI.showDeath(); return; }

  // regeneração fora de combate
  const safe = isSafeRegion(regionAt(p.x, p.y));
  if (S.time - p.lastCombat > 4 && p.hp < st.maxHp) {
    const before = Math.floor(p.hp);
    p.hp = Math.min(st.maxHp, p.hp + st.maxHp * (safe ? 0.12 : 0.035) * dt);
    if (Math.floor(p.hp) !== before) S.dirty = true;
  }

  const ix = Input.axisX(), iy = Input.axisY();
  let moving = false;
  const ox = p.x, oy = p.y;
  if (ix || iy) {
    p.path = null; p.pending = null; p.chase = false;
    const l = Math.hypot(ix, iy) || 1;
    const sp = PLAYER_SPEED * Math.min(1, l);
    moveBox(p, ix / l * sp * dt, iy / l * sp * dt);
    if (Math.abs(ix) > Math.abs(iy)) p.dir = ix < 0 ? 1 : 2; else p.dir = iy < 0 ? 3 : 0;
    moving = true;
  } else if (p.chase && S.target && S.target.state !== 'dead') {
    const m = S.target;
    if (!inRangeOf(p, m, st.prof.range * 0.92)) {
      p.repathT -= dt;
      if (!p.path || p.repathT <= 0) { p.path = findPath(p.x / T, p.y / T, m.x / T, m.y / T, 3000); p.repathT = 0.4; }
      if (p.path && p.path.length) { followPath(p, PLAYER_SPEED, dt); moving = true; }
      else { stepToward(p, m.x, m.y, PLAYER_SPEED, dt); moving = true; }
    } else p.path = null;
  } else if (p.path && p.path.length) {
    followPath(p, PLAYER_SPEED, dt); moving = true;
    if (!p.path.length) p.path = null;
  }
  p.moving = moving && (Math.abs(p.x - ox) + Math.abs(p.y - oy) > 0.01);
  if (p.moving) S.flags.moved += Math.hypot(p.x - ox, p.y - oy);

  // ação pendente (falar, coletar, abrir) ao chegar perto
  if (p.pending) {
    const t = p.pending;
    if (dist(p.x, p.y, t.x, t.y) < (t.r || 1.6) * T) { p.path = null; const a = t; p.pending = null; interactWith(a); }
    else if (!p.path) p.pending = null;
  }

  // ataque automático no alvo
  const m = S.target;
  if (m && m.state !== 'dead') {
    if (inRangeOf(p, m, st.prof.range) && p.cd <= 0) playerAttack(m);
    if (dist(p.x, p.y, m.x, m.y) > 14 * T) { S.target = null; p.chase = false; }
  } else if (m) S.target = null;

  pickupDrops();
}

/* ---------------- projéteis, efeitos, nós ---------------- */
function updateProjectiles(dt) {
  for (let i = S.projectiles.length - 1; i >= 0; i--) {
    const pr = S.projectiles[i]; pr.t += dt;
    const m = pr.target;
    if (!m || m.state === 'dead' || pr.t > 2) { S.projectiles.splice(i, 1); continue; }
    const tx = m.x, ty = m.y - (m.d.boss ? 18 : 8);
    const dx = tx - pr.x, dy = ty - pr.y, l = Math.hypot(dx, dy);
    pr.ang = Math.atan2(dy, dx);
    if (l < 6) { hitMonster(m, pr.dmg, pr.crit); S.projectiles.splice(i, 1); continue; }
    pr.x += dx / l * pr.speed * dt; pr.y += dy / l * pr.speed * dt;
    if (pr.kind === 'orb' && chance(.6)) S.particles.push({ x: pr.x, y: pr.y, vx: randf(-10, 10), vy: randf(-10, 10), t: 0, life: .3, color: '#7ff6ff', size: 1 });
  }
}
function updateEffects(dt) {
  for (let i = S.floaters.length - 1; i >= 0; i--) { const f = S.floaters[i]; f.t += dt; f.y -= 22 * dt; if (f.t > f.life) S.floaters.splice(i, 1); }
  for (let i = S.particles.length - 1; i >= 0; i--) { const q = S.particles[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 120 * dt; if (q.t > q.life) S.particles.splice(i, 1); }
  for (let i = S.drops.length - 1; i >= 0; i--) { const d = S.drops[i]; d.t += dt; if (d.t > 120) S.drops.splice(i, 1); }
  for (const n of World.nodes) if (!n.ready && (n.kind === 'herb' || n.kind === 'crystal')) { n.timer -= dt; if (n.timer <= 0) n.ready = true; }
}

/* ---------------- interação ---------------- */
function interactables() {
  const out = [];
  for (const n of S.npcs) out.push({ kind: 'npc', ref: n, x: n.x, y: n.y, label: 'Falar', r: 2.4 });
  for (const n of World.nodes) {
    if (n.kind === 'herb' && n.ready) out.push({ kind: 'herb', ref: n, x: n.x, y: n.y, label: 'Colher' });
    else if (n.kind === 'crystal' && n.ready) out.push({ kind: 'crystal', ref: n, x: n.x, y: n.y + 6, label: 'Minerar' });
    else if (n.kind === 'chest' && !S.opened[n.id]) out.push({ kind: 'chest', ref: n, x: n.x, y: n.y, label: 'Abrir' });
    else if (n.kind === 'sign') out.push({ kind: 'sign', ref: n, x: n.x, y: n.y, label: 'Ler' });
  }
  for (const n of World.nodes) if (n.kind === 'porta') out.push({ kind: 'porta', ref: n, x: n.x, y: n.y, label: 'Entrar' });
  for (const g of S.digs || []) if (!g.dug) out.push({ kind: 'dig', ref: g, x: g.x, y: g.y, label: 'Cavar' });
  return out;
}
function nearestInteractable() {
  const p = S.player; let best = null, bd = 1e9;
  for (const it of interactables()) {
    const d = dist(p.x, p.y, it.x, it.y);
    if (d < (it.r || 1.6) * T && d < bd) { bd = d; best = it; }
  }
  return best;
}
function interactPressed() {
  if (S.player.dead) return;
  if (UI.dialogOpen) { UI.dialogDefault(); return; }
  const it = nearestInteractable();
  if (it) interactWith(it);
  else UI.toast('Nada para interagir aqui. Chegue perto de alguém ou de algo brilhante.');
}
function interactWith(it) {
  const p = S.player;
  faceToward(p, it.x, it.y);
  if (it.kind === 'npc') { faceToward(it.ref, p.x, p.y); talkTo(it.ref.id); }
  else if (it.kind === 'herb' || it.kind === 'crystal') {
    const n = it.ref; if (!n.ready) return;
    if (!addItem(n.item, 1)) { UI.toast('Mochila cheia!'); return; }
    n.ready = false; n.timer = n.kind === 'herb' ? 35 : 50;
    floater(n.x, n.y - 16, '+1 ' + ITEMS[n.item].name, '#9ff0e0', .85);
    burst(n.x, n.y - 6, n.kind === 'herb' ? '#7ff0e0' : '#a8e8ff', 10, 40);
    Sfx.pickup(); S.flags.picked = true;
  } else if (it.kind === 'chest') {
    const n = it.ref; S.opened[n.id] = true;
    S.gold += n.loot.gold; floater(n.x, n.y - 20, `+${n.loot.gold} ouro`, '#f7d36b');
    for (const [id, q] of n.loot.items) giveOrDrop(id, q);
    burst(n.x, n.y - 6, '#f7d36b', 18, 60); Sfx.coin();
    log('Você abriu um baú!', 'loot'); S.dirty = true; saveGame();
  } else if (it.kind === 'porta') {
    Casas.enter(it.ref.room);
  } else if (it.kind === 'dig') {
    digAt(it.ref);
  } else if (it.kind === 'sign') {
    UI.dialog({ name: 'Placa', look: null, text: it.ref.text, options: [{ label: 'Ok', act: () => UI.closeDialog() }] });
  }
}

/* ---------------- missões ---------------- */
function questState(id) {
  const q = QUEST_BY_ID[id], st = S.quests[id];
  if (st) return st.s;
  if (!q.req || (S.quests[q.req] && S.quests[q.req].s === 'done')) return 'available';
  return 'locked';
}
function startQuest(id) {
  const q = QUEST_BY_ID[id];
  S.quests[id] = { s: 'active', p: 0 };
  log(`Nova missão: ${q.title}`, 'quest');
  UI.banner(q.title, 'Nova missão', 'quest', 2200);
  updateCollectQuests(); Sfx.click(); S.dirty = true; saveGame();
}
function questKill(type) {
  for (const q of QUESTS) {
    const st = S.quests[q.id];
    if (!st || st.s !== 'active' || q.type !== 'kill') continue;
    const targets = Array.isArray(q.target) ? q.target : [q.target];
    if (!targets.includes(type)) continue;
    st.p = Math.min(q.count, st.p + 1);
    log(`${q.title}: ${st.p}/${q.count}`, 'quest');
    if (st.p >= q.count) { st.s = 'ready'; log(`Objetivo cumprido! Volte para ${NPCS[q.giver].name}.`, 'quest'); Sfx.quest(); UI.banner('Objetivo cumprido', `Volte para ${NPCS[q.giver].name}`, 'quest', 2400); }
  }
  S.dirty = true;
}
function updateCollectQuests() {
  for (const q of QUESTS) {
    const st = S.quests[q.id];
    if (!st || st.s === 'done' || q.type !== 'collect') continue;
    const was = st.s;
    st.p = Math.min(q.count, countItem(q.target));
    st.s = st.p >= q.count ? 'ready' : 'active';
    if (was === 'active' && st.s === 'ready') { log(`Você tem ${q.count} ${ITEMS[q.target].name}. Volte para ${NPCS[q.giver].name}.`, 'quest'); Sfx.quest(); }
  }
}
function completeQuest(id) {
  const q = QUEST_BY_ID[id];
  if (q.type === 'collect' && !removeItem(q.target, q.count)) return;
  S.quests[id] = { s: 'done', p: q.count };
  S.gold += q.reward.gold;
  log(`Missão concluída: ${q.title}! +${q.reward.xp} XP, +${q.reward.gold} ouro`, 'quest');
  UI.banner('Missão concluída!', q.title, 'quest', 2600);
  Sfx.quest();
  gainXP(q.reward.xp);
  for (const [it, qt] of q.reward.items || []) giveOrDrop(it, qt);
  S.dirty = true; saveGame();
}
/* missão para a seta e o rastreador: a primeira em andamento */
function trackedQuest() {
  return QUESTS.find(q => { const s = S.quests[q.id]; return s && (s.s === 'ready' || s.s === 'active'); })
    || QUESTS.find(q => questState(q.id) === 'available');
}
function questMarkerPos(q) {
  if (!q) return null;
  const s = questState(q.id);
  const npcPos = id => { const n = S.npcs.find(n => n.id === id); return n ? { x: n.x, y: n.y } : null; };
  if (s === 'available' || s === 'ready' || q.type === 'talk') return npcPos(s === 'available' ? q.giver : (q.type === 'talk' ? q.target : q.giver));
  if (q.type === 'collect') {
    const p = S.player; let best = null, bd = 1e9;
    for (const n of World.nodes) if (n.item === q.target && n.ready) { const d = dist(p.x, p.y, n.x, n.y); if (d < bd) { bd = d; best = n; } }
    return best ? { x: best.x, y: best.y } : { x: 20 * T, y: 72 * T };
  }
  const targets = Array.isArray(q.target) ? q.target : [q.target];
  const p = S.player; let best = null, bd = 1e9;
  for (const m of S.monsters) if (targets.includes(m.type)) { const d = dist(p.x, p.y, m.sx, m.sy); if (d < bd) { bd = d; best = m; } }
  return best ? { x: best.state === 'dead' ? best.sx : best.x, y: best.state === 'dead' ? best.sy : best.y } : null;
}
function npcMarker(npcId) {
  for (const q of QUESTS) {
    const s = questState(q.id);
    if (s === 'active' && q.type === 'talk' && q.target === npcId) return '?';
    if (s === 'ready' && q.giver === npcId) return '?';
  }
  for (const q of QUESTS) if (q.giver === npcId && questState(q.id) === 'available' && q.id !== 'q1') return '!';
  return '';
}

/* ---------------- diálogos ---------------- */
function talkTo(npcId) {
  const npc = NPCS[npcId];
  const shopOpt = npc.shop ? [{ label: 'Ver loja', act: () => { UI.closeDialog(); UI.openShop(npc.shop); } }] : [];
  if (npc.travel) for (const tr of npc.travel) shopOpt.push({ label: `${tr.label} (${tr.price} de ouro)`, gold: true, act: () => travelTo(tr) });
  const bye = { label: 'Tchau', act: () => UI.closeDialog() };
  // 1) entregar missão pronta (ou missão de conversa)
  for (const q of QUESTS) {
    const s = questState(q.id);
    const deliver = (s === 'ready' && q.giver === npcId) || (s === 'active' && q.type === 'talk' && q.target === npcId);
    if (deliver) {
      UI.dialog({ name: npc.name, look: npc.look, sheet: npc.sheet, art: npc.art, spr: npc.spr, text: q.done, options: [{ label: 'Receber recompensa', gold: true, act: () => { completeQuest(q.id); talkTo(npcId); } }] });
      return;
    }
  }
  // 2) oferecer nova missão
  for (const q of QUESTS) {
    if (q.giver !== npcId || questState(q.id) !== 'available') continue;
    UI.dialog({ name: npc.name, look: npc.look, sheet: npc.sheet, art: npc.art, spr: npc.spr, text: q.offer || q.goal, options: [
      { label: 'Aceitar missão', gold: true, act: () => { startQuest(q.id); UI.closeDialog(); } },
      ...shopOpt, { label: 'Agora não', act: () => UI.closeDialog() }] });
    return;
  }
  // 3) lembrar missão em andamento
  for (const q of QUESTS) {
    if (q.giver !== npcId || questState(q.id) !== 'active') continue;
    const st = S.quests[q.id];
    UI.dialog({ name: npc.name, look: npc.look, sheet: npc.sheet, art: npc.art, spr: npc.spr, text: `${q.goal} (${st.p}/${q.count})`, options: [...shopOpt, bye] });
    return;
  }
  // 4) fala comum
  const lines = NPC_IDLE[npcId] || ['Olá!'];
  UI.dialog({ name: npc.name, look: npc.look, sheet: npc.sheet, art: npc.art, spr: npc.spr, text: lines[(Math.random() * lines.length) | 0], options: [...shopOpt, bye] });
}

/* ---------------- carroça (viagem rápida) ---------------- */
function travelTo(tr) {
  UI.closeDialog();
  if (S.gold < tr.price) { UI.toast('Ouro insuficiente para a viagem.'); return; }
  S.gold -= tr.price; Sfx.coin();
  const p = S.player; p.x = tr.x * T; p.y = tr.y * T; p.path = null; p.chase = false; p.pending = null; S.target = null;
  for (const m of S.monsters) if (m.state === 'chase') { m.state = 'return'; m.path = null; }
  updateCamera(0, true); S.dirty = true; saveGame();
  log(`Viagem de carroça: ${tr.label.replace('Ir para ', '')}.`, 'loot');
}

/* ---------------- loja ---------------- */
function buyItem(id) {
  const it = ITEMS[id];
  if (S.gold < it.price) { UI.toast('Ouro insuficiente.'); return; }
  if (!canAdd(id, 1)) { UI.toast('Mochila cheia.'); return; }
  S.gold -= it.price; addItem(id, 1); Sfx.coin(); log(`Comprou ${it.name} por ${it.price} de ouro.`, 'loot'); S.dirty = true;
}
function sellSlot(index) {
  const s = S.inv[index]; if (!s) return;
  const it = ITEMS[s.id];
  if (!it.sell) { UI.toast('Ninguém compra isso.'); return; }
  removeItem(s.id, 1); S.gold += it.sell; Sfx.coin(); log(`Vendeu ${it.name} por ${it.sell} de ouro.`, 'loot'); S.dirty = true;
}

/* ---------------- tutorial ---------------- */
const TUTORIAL = [
  { k: 'move', text: 'Ande com <kbd>W A S D</kbd>, com as setas ou clicando no chão.', touch: 'Arraste o controle redondo à esquerda para andar.', done: () => S.flags.moved > 3 * T },
  { k: 'talk', text: 'Fale com o <b>Guardião Bento</b> (siga a seta dourada). Clique nele ou chegue perto e aperte <kbd>E</kbd>.', touch: 'Fale com o <b>Guardião Bento</b> (siga a seta dourada). Toque nele.', done: () => questState('q1') === 'done' },
  { k: 'equip', text: 'Abra a mochila com <kbd>I</kbd>, clique na <b>Espada Curta</b> e em <b>Equipar</b>.', touch: 'Toque em <b>Mochila</b>, escolha a <b>Espada Curta</b> e toque em <b>Equipar</b>.', done: () => !!S.eq.arma },
  { k: 'attack', text: 'Vá para a floresta a oeste e ataque um slime: clique nele ou aperte <kbd>Espaço</kbd>.', touch: 'Vá para a floresta a oeste e toque em <b>Atacar</b> perto de um slime.', done: () => S.flags.hit },
  { k: 'loot', text: 'Monstros derrotados deixam ouro e itens. Passe por cima para pegar.', touch: 'Monstros derrotados deixam ouro e itens. Passe por cima para pegar.', done: () => S.flags.picked },
  { k: 'potion', text: 'Vida baixa? Aperte <kbd>1</kbd> para beber uma poção.', touch: 'Vida baixa? Toque no botão de <b>Poção</b>.', done: () => S.flags.potion },
  { k: 'quest', text: 'Derrote 3 slimes e volte ao Guardião Bento para concluir a missão.', touch: 'Derrote 3 slimes e volte ao Guardião Bento para concluir a missão.', done: () => questState('q2') === 'done' },
];
function updateTutorial() {
  if (!S.settings.tutorial || S.tut >= TUTORIAL.length) return;
  // pula etapas já cumpridas (ex.: o jogador já bebeu poção antes)
  let changed = false;
  while (S.tut < TUTORIAL.length && TUTORIAL[S.tut].done()) { S.tut++; changed = true; }
  if (changed) {
    Sfx.click();
    if (S.tut >= TUTORIAL.length) { UI.banner('Tutorial concluído!', 'O mundo é seu. Boa aventura!', 'quest', 2600); S.settings.tutorial = false; saveGame(); }
    UI.updateTutorial();
  }
}
