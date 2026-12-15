/* =========================================================
   08-game.js — entrada (teclado, mouse, toque), salvamento,
   tela de título e laço principal.
   ========================================================= */

/* ---------------- entrada ---------------- */
const Input = {
  keys: new Set(), touch: false, joy: { x: 0, y: 0, id: null },
  axisX() { let x = 0; const k = this.keys; if (k.has('a') || k.has('arrowleft')) x -= 1; if (k.has('d') || k.has('arrowright')) x += 1; return clamp(x + this.joy.x, -1, 1); },
  axisY() { let y = 0; const k = this.keys; if (k.has('w') || k.has('arrowup')) y -= 1; if (k.has('s') || k.has('arrowdown')) y += 1; return clamp(y + this.joy.y, -1, 1); },
};
const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

function enableTouchMode() {
  if (Input.touch) return;
  Input.touch = true; document.body.classList.add('touch'); UI.updateTutorial();
}

function setupInput() {
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter' && e.target.id === 'cr-name') $('cr-ok').click(); return; }
    if (Creator.isOpen) { if (e.key === 'Escape') $('cr-back').click(); return; }
    if (!S.started) return;
    Sfx.init();
    const k = e.key.toLowerCase();
    if (MOVE_KEYS.includes(k)) {
      e.preventDefault();
      if (UI.dialogOpen) UI.closeDialog();
      if (UI.open) UI.closeWin();
      Input.keys.add(k); return;
    }
    if (e.repeat && k !== ' ') return;
    if (UI.deathShown) { if (k === 'enter' || k === ' ') { e.preventDefault(); $('btn-respawn').click(); } return; }
    switch (k) {
      case ' ': e.preventDefault(); if (UI.dialogOpen) UI.dialogDefault(); else if (!UI.open) attackPressed(); break;
      case 'e': if (!UI.open) interactPressed(); break;
      case '1': if (!UI.open || UI.open === 'win-bag') usePotion(); break;
      case 'i': case 'b': UI.toggle('win-bag'); break;
      case 'q': case 'j': UI.toggle('win-quests'); break;
      case 'h': UI.toggle('win-help'); break;
      case 'm': S.settings.minimap = !S.settings.minimap; $('minimap-wrap').hidden = !S.settings.minimap; saveGame(); break;
      case 'tab': e.preventDefault(); cycleTarget(); break;
      case 'escape':
        if (UI.dialogOpen) UI.closeDialog();
        else if (UI.open) UI.closeWin();
        else if (S.target) { S.target = null; S.player.chase = false; }
        else UI.openWin('win-settings');
        break;
    }
  });
  window.addEventListener('keyup', e => Input.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => Input.keys.clear());

  const cv = Game.canvas;
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') enableTouchMode();
    if (!S.started || S.player.dead) return;
    Sfx.init();
    if (UI.dialogOpen) UI.closeDialog();
    if (UI.open) { UI.closeWin(); return; }
    const r = cv.getBoundingClientRect();
    const w = screenToWorld(e.clientX - r.left, e.clientY - r.top);
    handleWorldClick(w.x, w.y);
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !S.started) return;
    const r = cv.getBoundingClientRect();
    const w = screenToWorld(e.clientX - r.left, e.clientY - r.top);
    const hit = pickAt(w.x, w.y);
    Game.hover = hit && hit.mon ? hit.mon : null;
    cv.style.cursor = hit ? (hit.mon ? 'crosshair' : 'pointer') : 'default';
  });
  window.addEventListener('touchstart', enableTouchMode, { passive: true, once: true });
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) enableTouchMode();

  // joystick virtual
  const joy = $('joy'), knob = $('joy-knob');
  const R = 46;
  const moveJoy = e => {
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(dx, dy); if (l > R) { dx = dx / l * R; dy = dy / l * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / R, ny = dy / R;
    const dead = 0.18;
    Input.joy.x = Math.abs(nx) > dead ? nx : 0; Input.joy.y = Math.abs(ny) > dead ? ny : 0;
    if (Input.joy.x || Input.joy.y) { if (UI.dialogOpen) UI.closeDialog(); if (UI.open) UI.closeWin(); }
  };
  joy.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.init(); Input.joy.id = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
  joy.addEventListener('pointermove', e => { if (Input.joy.id === e.pointerId) moveJoy(e); });
  const endJoy = e => { if (Input.joy.id !== e.pointerId) return; Input.joy = { x: 0, y: 0, id: null }; knob.style.transform = ''; };
  joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);

  window.addEventListener('resize', () => { resizeCanvas(); updateCamera(0, true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { Input.keys.clear(); saveGame(); } });
  window.addEventListener('beforeunload', saveGame);
}

/* o que está sob o clique? */
function pickAt(wx, wy) {
  let best = null, bd = 1e9;
  for (const m of S.monsters) {
    if (m.state === 'dead') continue;
    const sh = monsterSheet(m), sc = m.d.scale || (m.d.boss ? 2 : 1), hw = sh ? 10 : 9 * sc, hh = sh ? sh.height() : (m.d.boss ? 34 : 20) * (m.d.scale || 1);
    if (Math.abs(wx - m.x) < hw && wy > m.y - hh && wy < m.y + 4) { const d = dist(wx, wy, m.x, m.y - hh / 2); if (d < bd) { bd = d; best = { mon: m }; } }
  }
  if (best) return best;
  for (const n of S.npcs) if (Math.abs(wx - n.x) < 9 && wy > n.y - 28 && wy < n.y + 4) return { npc: n };
  for (const d of S.drops) if (dist(wx, wy, d.x, d.y - 5) < 9) return { drop: d };
  for (const it of interactables()) if (it.kind !== 'npc' && dist(wx, wy, it.x, it.y - 6) < 11) return { it };
  return null;
}
function handleWorldClick(wx, wy) {
  const p = S.player, hit = pickAt(wx, wy);
  if (hit && hit.mon) { selectTarget(hit.mon, true); p.path = null; return; }
  p.chase = false; p.pending = null;
  let tx = wx, ty = wy;
  if (hit && hit.npc) { p.pending = { kind: 'npc', ref: hit.npc, x: hit.npc.x, y: hit.npc.y, label: 'Falar', r: 2.4 }; tx = hit.npc.x; ty = hit.npc.y + T; }
  else if (hit && hit.it) { p.pending = hit.it; tx = hit.it.x; ty = hit.it.y + (hit.it.kind === 'chest' || hit.it.kind === 'sign' || hit.it.kind === 'porta' ? T : 0); }
  else if (hit && hit.drop) { tx = hit.drop.x; ty = hit.drop.y; }
  if (p.pending && dist(p.x, p.y, p.pending.x, p.pending.y) < (p.pending.r || 1.6) * T) { const a = p.pending; p.pending = null; interactWith(a); return; }
  const path = findPath(p.x / T, p.y / T, tx / T, ty / T, 8000);
  if (path === null) { UI.toast('Não dá para chegar lá.'); p.pending = null; return; }
  p.path = path;
  if (!path.length && p.pending) { const a = p.pending; p.pending = null; interactWith(a); }
}
function cycleTarget() {
  const p = S.player;
  const list = S.monsters.filter(m => m.state !== 'dead' && dist(p.x, p.y, m.x, m.y) < 8 * T).sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y));
  if (!list.length) { UI.toast('Nenhum monstro por perto.'); return; }
  const i = list.indexOf(S.target);
  selectTarget(list[(i + 1) % list.length], false);
}

/* ---------------- salvamento (LocalStorage) ---------------- */
function saveGame() {
  if (!S.started || !S.player) return;
  const p = S.player;
  const data = {
    v: 1, savedAt: Date.now(), name: S.name, look: S.look, level: S.level, xp: S.xp, gold: S.gold,
    hp: Math.ceil(p.hp), x: Math.round(p.x), y: Math.round(p.y),
    inv: S.inv, eq: S.eq, quests: S.quests, tut: S.tut, opened: S.opened, settings: S.settings, killed: S.killed,
    flags: { hit: S.flags.hit, picked: S.flags.picked, potion: S.flags.potion, moved: Math.min(9999, S.flags.moved) },
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* armazenamento indisponível: segue sem salvar */ }
}
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
/* lê o save e corrige qualquer valor ausente ou inválido */
function loadSave() {
  let d;
  try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; d = JSON.parse(raw); } catch (e) { return null; }
  if (!d || typeof d !== 'object') return null;
  const num = (v, def, min = 0, max = 1e9) => (typeof v === 'number' && isFinite(v)) ? clamp(Math.floor(v), min, max) : def;
  const out = {
    name: typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 14) : 'Aventureiro', look: sanitizeLook(d.look),
    level: num(d.level, 1, 1, 99), xp: num(d.xp, 0), gold: num(d.gold, 0), hp: num(d.hp, 60, 1),
    x: num(d.x, World.respawn.x, 0, MW * T), y: num(d.y, World.respawn.y, 0, MH * T),
    inv: [], eq: { arma: null, armadura: null, capacete: null, botas: null, escudo: null, anel: null, amuleto: null }, quests: {}, tut: num(d.tut, 0, 0, TUTORIAL.length),
    opened: {}, settings: { sound: true, minimap: true, tutorial: true }, killed: num(d.killed, 0),
    flags: { hit: false, picked: false, potion: false, moved: 0 },
  };
  if (Array.isArray(d.inv)) for (const s of d.inv) {
    if (!s || !ITEMS[s.id]) continue;
    const q = num(s.qty, 1, 1, 9999);
    if (ITEMS[s.id].stack) { const ex = out.inv.find(x => x.id === s.id); if (ex) { ex.qty += q; continue; } out.inv.push({ id: s.id, qty: q }); }
    else out.inv.push({ id: s.id, qty: 1 });
    if (out.inv.length >= INV_SIZE) break;
  }
  if (d.eq && typeof d.eq === 'object') for (const slot of EQUIP_SLOTS) { const id = d.eq[slot]; if (ITEMS[id] && ITEMS[id].slot === slot) out.eq[slot] = id; }
  if (d.quests && typeof d.quests === 'object') for (const q of QUESTS) {
    const st = d.quests[q.id];
    if (st && ['active', 'ready', 'done'].includes(st.s)) out.quests[q.id] = { s: st.s, p: num(st.p, 0, 0, q.count) };
  }
  if (!out.quests.q1) out.quests.q1 = { s: 'active', p: 0 };
  if (d.opened && typeof d.opened === 'object') for (const k in d.opened) if (d.opened[k] === true) out.opened[k] = true;
  if (d.settings && typeof d.settings === 'object') for (const k of ['sound', 'minimap', 'tutorial']) if (typeof d.settings[k] === 'boolean') out.settings[k] = d.settings[k];
  if (d.flags && typeof d.flags === 'object') { out.flags.hit = !!d.flags.hit; out.flags.picked = !!d.flags.picked; out.flags.potion = !!d.flags.potion; out.flags.moved = num(d.flags.moved, 0); }
  // posição inválida (dentro de parede) volta para a vila
  if (!boxFree(out.x, out.y)) { out.x = World.respawn.x; out.y = World.respawn.y; }
  return out;
}

/* ---------------- início de jogo ---------------- */
function applyState(st) {
  Object.assign(S, { look: sanitizeLook(st.look), name: st.name, level: st.level, xp: st.xp, gold: st.gold, inv: st.inv, eq: st.eq, quests: st.quests, tut: st.tut, opened: st.opened, settings: st.settings, killed: st.killed, flags: st.flags });
  S.player = makePlayer();
  S.player.x = st.x; S.player.y = st.y;
  S.player.hp = Math.min(st.hp, stats().maxHp);
  // corrige xp acima do necessário (ex.: save editado)
  while (S.xp >= xpNeeded(S.level)) { S.xp -= xpNeeded(S.level); S.level++; }
  updateCollectQuests();
}
function newGameState(name, look) {
  return {
    look: sanitizeLook(look), name: name || 'Aventureiro', level: 1, xp: 0, gold: 0, hp: 60, x: World.respawn.x, y: World.respawn.y + 6,
    inv: [], eq: { arma: null, armadura: null, capacete: null, botas: null, escudo: null, anel: null, amuleto: null }, quests: { q1: { s: 'active', p: 0 } }, tut: 0,
    opened: {}, settings: { sound: true, minimap: true, tutorial: true }, killed: 0, flags: { hit: false, picked: false, potion: false, moved: 0 },
  };
}
function startGame(st, isNew) {
  initEntities();
  applyState(st);
  Sfx.on = S.settings.sound;
  S.started = true; S.regionId = -1; S.dirty = true;
  $('title-screen').hidden = true; $('creator-screen').hidden = true; $('hud').hidden = false;
  TitleBG.stop();
  $('minimap-wrap').hidden = !S.settings.minimap;
  updateCamera(0, true);
  UI.updateTutorial(); UI.updateHUD();
  if (isNew) { UI.log(`Bem-vindo a Valmora, ${S.name}!`, 'info'); UI.log('Siga a seta dourada para encontrar o Guardião Bento.', 'quest'); }
  else UI.log(`Bem-vindo de volta, ${S.name}! Progresso carregado.`, 'info');
  saveGame();
}

function setupTitle() {
  const save = loadSave();
  drawTitleHero.save = save;
  let armNew = false;
  if (save) {
    $('btn-continue').hidden = false;
    $('btn-continue').textContent = `Continuar: ${save.name} · Nível ${save.level}`;
  }
  $('btn-continue').addEventListener('click', () => { Sfx.init(); Sfx.click(); const sv = loadSave(); if (sv) startGame(sv, false); else Creator.open('new'); });
  $('btn-new').addEventListener('click', () => {
    Sfx.init(); Sfx.click();
    if (save && !armNew) { armNew = true; $('btn-new').textContent = 'Isso apaga o progresso atual. Clique de novo.'; $('btn-new').classList.add('danger'); return; }
    Creator.open('new');
  });
}

/* ---------------- laço principal ---------------- */
let lastTs = 0, hudT = 0, saveT = 0, miniT = 0;
function checkRegion() {
  const r = regionAt(S.player.x, S.player.y);
  if (r === S.regionId) return;
  S.regionId = r;
  $('region-name').textContent = REGIONS[r].name;
  UI.banner(REGIONS[r].name, REGIONS[r].sub, '', 2000);
}
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)); lastTs = ts;
  try {
    if (S.started) {
      const paused = !!UI.open || UI.dialogOpen || UI.deathShown || Creator.isOpen;
      S.time += dt;
      if (!paused) {
        updatePlayer(dt);
        for (const m of S.monsters) updateMonster(m, dt);
        updateProjectiles(dt); updateSlams(dt);
        for (const n of S.npcs) { if (dist(n.x, n.y, S.player.x, S.player.y) < 3 * T) faceToward(n, S.player.x, S.player.y); else n.dir = 0; }
      }
      updateEffects(paused ? 0 : dt);
      if (!paused) { updateDigs(dt); Casas.update(); }
      Game.shake = Math.max(0, Game.shake - dt);
      updateCamera(dt);
      checkRegion();
      updateTutorial();
      hudT -= dt; if (hudT <= 0 || S.dirty) { UI.updateHUD(); hudT = 0.2; if (S.dirty && UI.open === 'win-bag') UI.renderBag(); S.dirty = false; }
      miniT -= dt; if (miniT <= 0) { renderMinimap(); miniT = 0.15; }
      saveT -= dt; if (saveT <= 0) { saveGame(); saveT = 8; }
      UI.updatePrompt();
    } else {
      // câmera passeando pela vila atrás da tela de título
      S.time += dt;
      Game.camX = 64 * T - Game.vw / 2 + Math.sin(S.time * 0.15) * 40;
      Game.camY = 66 * T - Game.vh / 2 + Math.cos(S.time * 0.12) * 20;
      for (const m of S.monsters) { m.animT += dt; }
    }
    render();
  } catch (err) {
    console.error(err);
    if (!frame.errShown) { frame.errShown = true; UI.toast('Ocorreu um erro inesperado. O jogo tenta continuar.'); }
  }
  requestAnimationFrame(frame);
}

function boot() {
  // 1) tela de carregamento com o fundo animado aparece primeiro
  Loader.patch();
  TitleBG.load(); TitleBG.start();
  Loader.set(0.05, 'Preparando o mundo…');
  // 2) o trabalho pesado roda depois que a tela foi desenhada
  setTimeout(() => Tex.load(() => {
    Game.canvas = $('game'); Game.ctx = Game.canvas.getContext('2d');
    generateWorld();
    Loader.set(0.25, 'Carregando personagens e cenários…');
    HeroSheet.load();
    loadMonsterSheets();
    loadIslandCharacters(); loadTintedSheets();
    Island.load();
    NpcArt.load();
    Moradores.load(); Vila.load();
    Scenery.load();
    ItemIcons.load();
    DigArt.load();
    applyUiSkin();
    initEntities();
    S.player = makePlayer();
    resizeCanvas();
    UI.init();
    setupInput();
    setupTitle();
    updateCamera(0, true);
    requestAnimationFrame(frame);
    window.__valmora = { S, World, Game }; // útil para depuração no console
    // 3) quando tudo carregou, mostra a tela inicial
    Loader.waitAll(() => {
      $('loading-screen').hidden = true;
      const ts = $('title-screen'); ts.hidden = false; ts.classList.add('fade');
    });
  }), 60);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
