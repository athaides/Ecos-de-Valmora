/* =========================================================
   07-ui.js — HUD e janelas (DOM). O canvas só desenha o mundo.
   ========================================================= */

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function itemAttrs(it) {
  const a = [];
  if (it.atk) a.push(`Ataque +${it.atk}`);
  if (it.def) a.push(`Defesa +${it.def}`);
  if (it.hp) a.push(`Vida +${it.hp}`);
  if (it.use && it.use.heal) a.push(`Cura ${it.use.heal}`);
  if (it.use && it.use.teleport) a.push('Volta para a vila');
  if (it.weapon) { const pr = WEAPON_PROFILE[it.weapon]; a.push(pr.range > 3 ? `Alcance ${Math.round(pr.range)} m` : 'Corpo a corpo'); }
  return a.join(' · ');
}
const SLOT_NAMES = { arma: 'Arma', armadura: 'Armadura', capacete: 'Capacete', escudo: 'Escudo', anel: 'Anel', amuleto: 'Amuleto', botas: 'Botas' };

const UI = {
  open: null, dialogOpen: false, deathShown: false, sel: null, shop: null, shopTab: 'buy', bannerT: null, wipeArm: false,
  last: {},

  init() {
    this.drawButtonIcons();
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.closeWin(); }));
    document.querySelectorAll('[data-collapse]').forEach(b => b.addEventListener('click', () => {
      const el = $(b.dataset.collapse); el.classList.toggle('collapsed'); b.textContent = el.classList.contains('collapsed') ? '+' : '–';
    }));
    $('btn-attack').addEventListener('click', () => { Sfx.init(); attackPressed(); });
    $('btn-interact').addEventListener('click', () => { Sfx.init(); interactPressed(); });
    $('btn-potion').addEventListener('click', () => { Sfx.init(); usePotion(); });
    $('btn-bag').addEventListener('click', () => this.toggle('win-bag'));
    $('btn-quests').addEventListener('click', () => this.toggle('win-quests'));
    $('btn-settings').addEventListener('click', () => this.toggle('win-settings'));
    $('tut-skip').addEventListener('click', () => { S.settings.tutorial = false; this.updateTutorial(); saveGame(); this.toast('Tutorial desligado. Dá para ligar de novo em Opções.'); });
    $('btn-respawn').addEventListener('click', () => { this.hideDeath(); respawnPlayer(); });
    // toast
    const t = document.createElement('div'); t.id = 'toast'; t.className = 'panel'; t.hidden = true; $('hud').appendChild(t);
  },

  /* ícones dos botões da barra (usa as imagens dos pacotes quando existem) */
  drawButtonIcons() {
    const alias = { _sword: 'espada_curta' };
    document.querySelectorAll('canvas[data-icon]').forEach(c => {
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
      const id = c.dataset.icon, img = (alias[id] && ItemIcons.get(alias[id])) || iconCanvas(id);
      x.drawImage(img, 0, 0, c.width, c.height);
    });
  },

  /* ---------------- HUD ---------------- */
  updateHUD() {
    const st = stats(), p = S.player, L = this.last;
    const hp = Math.ceil(p.hp), need = xpNeeded(S.level);
    const set = (id, v, prop = 'textContent') => { if (L[id] !== v) { L[id] = v; $(id)[prop] = v; } };
    set('pc-name', S.name); set('pc-level', S.level);
    set('hp-text', `${hp}/${st.maxHp}`); set('xp-text', `${S.xp}/${need} XP`);
    set('gold', S.gold); set('st-atk', st.atk); set('st-def', st.def);
    const hw = (100 * p.hp / st.maxHp).toFixed(1) + '%', xw = (100 * S.xp / need).toFixed(1) + '%';
    if (L.hw !== hw) { L.hw = hw; $('hp-fill').style.width = hw; }
    if (L.xw !== xw) { L.xw = xw; $('xp-fill').style.width = xw; }
    const pc = HEAL_ITEMS.reduce((n, h) => n + countItem(h), 0);
    set('potion-count', pc);
    $('btn-potion').disabled = pc === 0;
    // alvo
    const m = S.target, tf = $('target-frame');
    if (m && m.state !== 'dead') {
      tf.hidden = false;
      set('tg-name', m.d.name); set('tg-lvl', 'Nv ' + m.d.lvl);
      set('tg-text', `${Math.max(0, Math.ceil(m.hp))}/${m.maxHp}`);
      $('tg-fill').style.width = (100 * Math.max(0, m.hp) / m.maxHp).toFixed(1) + '%';
      tf.classList.toggle('boss', !!(m.d.boss || m.d.elite));
    } else tf.hidden = true;
    this.renderTracker();
  },
  renderTracker() {
    const items = QUESTS.filter(q => { const s = questState(q.id); return s === 'active' || s === 'ready'; }).slice(0, 3);
    const avail = QUESTS.filter(q => questState(q.id) === 'available' && q.id !== 'q1');
    let html = items.map(q => {
      const st = S.quests[q.id], ready = st.s === 'ready' || (q.type === 'talk');
      const goal = st.s === 'ready' ? `Volte para ${NPCS[q.giver].name}.` : q.goal;
      const prog = q.type === 'talk' ? '' : `<span class="tp"> ${st.p}/${q.count}</span>`;
      return `<div class="trk ${st.s === 'ready' ? 'ready' : ''}"><b>${esc(q.title)}${prog}</b><span>${esc(goal)}</span></div>`;
    }).join('');
    if (!items.length && avail.length) html = `<div class="trk"><b>Nova missão disponível</b><span>Procure quem tem um <b style="display:inline;color:var(--brass)">!</b> na cabeça: ${esc(NPCS[avail[0].giver].name)}.</span></div>`;
    if (!items.length && !avail.length) html = `<div class="trk"><b>Livre para explorar</b><span>Todas as missões disponíveis foram concluídas.</span></div>`;
    if (this.last.tracker !== html) { this.last.tracker = html; $('tracker-list').innerHTML = html; }
  },

  log(text, cls = '') {
    const box = $('log-list'); if (!box) return;
    const el = document.createElement('p'); el.className = cls; el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 40) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  },
  toast(text) {
    const t = $('toast'); if (!t) return;
    t.textContent = text; t.hidden = false;
    clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.hidden = true; }, 2200);
  },
  banner(title, sub, cls = '', ms = 2200) {
    const b = $('banner');
    b.className = cls; b.querySelector('.b1').textContent = title; b.querySelector('.b2').textContent = sub || '';
    void b.offsetWidth; b.classList.add('show');
    clearTimeout(this.bannerT); this.bannerT = setTimeout(() => b.classList.remove('show'), ms);
  },
  updateTutorial() {
    const box = $('tutorial');
    if (!S.settings.tutorial || S.tut >= TUTORIAL.length || !S.started) { box.hidden = true; return; }
    const step = TUTORIAL[S.tut];
    $('tut-step').textContent = `${S.tut + 1}/${TUTORIAL.length}`;
    $('tut-text').innerHTML = Input.touch ? step.touch : step.text;
    box.hidden = false;
    box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  },
  updatePrompt() {
    const pr = $('prompt'), lbl = $('interact-label'), btn = $('btn-interact');
    const it = (S.player.dead || this.open || this.dialogOpen) ? null : nearestInteractable();
    if (!it) { pr.hidden = true; if (this.last.il !== 'Interagir') { this.last.il = 'Interagir'; lbl.textContent = 'Interagir'; btn.classList.remove('hot'); } return; }
    const name = it.kind === 'npc' ? `${it.label} com ${it.ref.d.name}` : it.kind === 'herb' ? 'Colher erva' : it.kind === 'crystal' ? 'Minerar cristal' : it.kind === 'chest' ? 'Abrir baú' : it.kind === 'dig' ? 'Cavar aqui' : it.kind === 'porta' ? 'Entrar na casa' : 'Ler placa';
    const sp = worldToScreen(it.x, it.y - (it.kind === 'npc' ? 30 : 18));
    pr.style.left = sp.x + 'px'; pr.style.top = sp.y + 'px';
    const html = Input.touch ? esc(name) : `<b>E</b>${esc(name)}`;
    if (this.last.ph !== html) { this.last.ph = html; pr.innerHTML = html; }
    pr.hidden = false;
    if (this.last.il !== it.label) { this.last.il = it.label; lbl.textContent = it.label; btn.classList.add('hot'); }
  },

  /* ---------------- janelas ---------------- */
  toggle(id) { Sfx.init(); Sfx.click(); if (this.open === id) this.closeWin(); else this.openWin(id); },
  openWin(id) {
    if (this.open) $(this.open).hidden = true;
    this.closeDialog();
    this.open = id; this.sel = null; this.wipeArm = false;
    $(id).hidden = false;
    this.refreshOpen();
  },
  closeWin() {
    if (this.open) $(this.open).hidden = true;
    if (this.open === 'win-shop') this.shop = null;
    this.open = null;
  },
  refreshOpen() {
    if (this.open === 'win-bag') this.renderBag();
    else if (this.open === 'win-quests') this.renderQuests();
    else if (this.open === 'win-shop') this.renderShop();
    else if (this.open === 'win-settings') this.renderSettings();
    else if (this.open === 'win-help') this.renderHelp();
  },

  /* mochila com as peças do pacote de interface (silhueta de equipamento + grade com páginas) */
  renderBag() {
    const u = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    const win = $('win-bag');
    if (!u['ui/equip_painel.png'] || !u['ui/mochila_painel.png']) { win.classList.remove('bag-art'); return this.renderBagSimple(); }
    win.classList.add('bag-art');
    const s = window.innerWidth >= 560 && window.innerHeight >= 560 ? 3 : 2, P = v => Math.round(v * s) + 'px';
    const pages = Math.ceil(INV_SIZE / 20);
    this.bagPage = clamp(this.bagPage || 0, 0, pages - 1);
    const st = stats();
    const EQ_POS = { capacete: [24, 5], armadura: [24, 21], botas: [24, 37], escudo: [9, 21], arma: [41, 21], anel: [9, 53], amuleto: [41, 53] };
    let eq = '';
    for (const [slot, [x, y]] of Object.entries(EQ_POS)) {
      const id = S.eq[slot];
      eq += `<button class="art-slot ${this.sel === 'eq:' + slot ? 'sel' : ''}" data-eq="${slot}" title="${SLOT_NAMES[slot]}${id ? ': ' + esc(ITEMS[id].name) : ' (vazio)'}" style="left:${P(x)};top:${P(y)};width:${P(16)};height:${P(16)}">${id ? `<img src="${iconURL(id)}" alt="">` : ''}</button>`;
    }
    let grid = '';
    for (let k = 0; k < 20; k++) {
      const i = this.bagPage * 20 + k, it = S.inv[i], x = 10 + 16 * (k % 5), y = 17 + 16 * Math.floor(k / 5);
      grid += it
        ? `<button class="art-slot ${this.sel === i ? 'sel' : ''}" data-i="${i}" title="${esc(ITEMS[it.id].name)}" style="left:${P(x)};top:${P(y)};width:${P(14)};height:${P(14)}"><img src="${iconURL(it.id)}" alt="">${it.qty > 1 ? `<span class="q">${it.qty}</span>` : ''}</button>`
        : `<span class="art-slot" aria-hidden="true" style="left:${P(x)};top:${P(y)};width:${P(14)};height:${P(14)}"></span>`;
    }
    const arrows = pages > 1 ? `<button class="art-btn" data-page="-1" aria-label="Página anterior" style="left:${P(1)};top:${P(42)};width:${P(8)};height:${P(14)}"></button><button class="art-btn" data-page="1" aria-label="Próxima página" style="left:${P(91)};top:${P(42)};width:${P(8)};height:${P(14)}"></button>` : '';
    $('bag-body').innerHTML = `
      <div class="bag-art-wrap" style="width:${P(166)}">
        <div class="bag-row">
          <div class="eq-art" style="width:${P(65)};height:${P(74)};margin-top:${P(14)};background-image:url('${u['ui/equip_painel.png']}')">${eq}</div>
          <div class="inv-art" style="width:${P(99)};height:${P(102)};background-image:url('${u['ui/mochila_painel.png']}')">
            <span class="art-title" style="left:${P(7)};top:${P(2)};height:${P(10)};font-size:${P(7)}">Mochila</span>
            <span class="art-title art-page" style="left:${P(48)};top:${P(2)};height:${P(10)};font-size:${P(5)}">pág. ${this.bagPage + 1}/${pages}</span>
            <button class="art-btn" data-close-bag aria-label="Fechar" style="left:${P(82)};top:${P(3)};width:${P(10)};height:${P(10)}"></button>
            ${arrows}${grid}
          </div>
        </div>
        <div class="art-info">
          <div class="art-stats">
            <span>Nível <b>${S.level}</b></span><span>Vida <b>${Math.ceil(S.player.hp)}/${st.maxHp}</b></span>
            <span>Ataque <b>${st.atk}</b></span><span>Defesa <b>${st.def}</b></span><span>Ouro <b>${S.gold}</b></span>
            <span>Itens <b>${S.inv.length}/${INV_SIZE}</b></span>
          </div>
          <div class="detail" id="bag-detail">${this.detailHTML()}</div>
        </div>
      </div>`;
    const body = $('bag-body');
    body.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.sel = +b.dataset.i; this.renderBag(); }));
    body.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.sel = 'eq:' + b.dataset.eq; this.renderBag(); }));
    body.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.bagPage = (this.bagPage + (+b.dataset.page) + pages) % pages; this.sel = null; this.renderBag(); }));
    body.querySelector('[data-close-bag]').addEventListener('click', () => { Sfx.click(); this.closeWin(); });
    this.bindDetailButtons();
  },
  bindDetailButtons() {
    $('bag-body').querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.act;
      if (a === 'use') { const i = this.sel; useItem(i); if (!S.inv[i]) this.sel = null; }
      else if (a === 'equip') { equipFromSlot(this.sel); this.sel = null; }
      else if (a === 'unequip') { unequip(this.sel.slice(3)); this.sel = null; }
      if (this.open === 'win-bag') this.renderBag();
    }));
  },
  /* versão simples (sem imagens do pacote) */
  renderBagSimple() {
    const st = stats();
    let eq = '';
    for (const slot of EQUIP_SLOTS) {
      const id = S.eq[slot], it = id && ITEMS[id];
      eq += `<button class="eq-slot" data-eq="${slot}"><span class="ico">${it ? `<img src="${iconURL(id)}" alt="">` : ''}</span>
        <span class="nm"><small>${SLOT_NAMES[slot]}</small>${it ? esc(it.name) : '<span class="muted">vazio</span>'}</span></button>`;
    }
    let grid = '';
    for (let i = 0; i < INV_SIZE; i++) {
      const s = S.inv[i];
      grid += s ? `<button class="slot ${this.sel === i ? 'sel' : ''}" data-i="${i}" title="${esc(ITEMS[s.id].name)}"><img src="${iconURL(s.id)}" alt="">${s.qty > 1 ? `<span class="q">${s.qty}</span>` : ''}</button>`
               : `<div class="slot" aria-hidden="true"></div>`;
    }
    $('bag-body').innerHTML = `
      <div class="bag-layout">
        <div>
          <h3>Equipado</h3>
          <div class="eq-slots">${eq}</div>
          <dl class="stats">
            <dt>Nível</dt><dd>${S.level}</dd><dt>Vida</dt><dd>${Math.ceil(S.player.hp)}/${st.maxHp}</dd>
            <dt>Ataque</dt><dd>${st.atk}</dd><dt>Defesa</dt><dd>${st.def}</dd><dt>Ouro</dt><dd>${S.gold}</dd>
          </dl>
        </div>
        <div style="min-width:0">
          <h3>Mochila <span class="muted" style="text-transform:none;letter-spacing:0">(${S.inv.length}/${INV_SIZE})</span></h3>
          <div class="grid">${grid}</div>
          <div class="detail" id="bag-detail">${this.detailHTML()}</div>
        </div>
      </div>`;
    $('bag-body').querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.sel = +b.dataset.i; this.renderBag(); }));
    $('bag-body').querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.sel = 'eq:' + b.dataset.eq; this.renderBag(); }));
    this.bindDetailButtons();
  },
  detailHTML() {
    if (this.sel === null || this.sel === undefined) return '<p>Clique em um item para ver detalhes, usar ou equipar.</p>';
    let id, equipped = false;
    if (typeof this.sel === 'string') { id = S.eq[this.sel.slice(3)]; equipped = true; if (!id) return '<p>Nada equipado aqui. Escolha um item da mochila e toque em Equipar.</p>'; }
    else { const s = S.inv[this.sel]; if (!s) return '<p>Clique em um item para ver detalhes.</p>'; id = s.id; }
    const it = ITEMS[id];
    const lvlOk = S.level >= (it.lvl || 1);
    let btns = '';
    if (equipped) btns = `<button class="btn" data-act="unequip">Desequipar</button>`;
    else if (it.use) btns = `<button class="btn gold" data-act="use">Usar</button>`;
    else if (it.slot) btns = `<button class="btn gold" data-act="equip" ${lvlOk ? '' : 'disabled'}>Equipar</button>`;
    return `<div class="dt">${esc(it.type)}</div><div class="dn">${esc(it.name)}</div>
      ${itemAttrs(it) ? `<div class="attrs">${itemAttrs(it)}</div>` : ''}
      <p>${esc(it.desc)}</p>
      ${!lvlOk && it.slot ? `<div class="warn">Requer nível ${it.lvl}. Você está no nível ${S.level}.</div>` : ''}
      ${it.sell ? `<div class="muted" style="font-size:12px">Valor de venda: ${it.sell} ouro</div>` : ''}
      <div class="btns">${btns}</div>`;
  },

  renderQuests() {
    const order = { ready: 0, active: 1, available: 2, done: 3, locked: 4 };
    const qs = QUESTS.map(q => ({ q, s: questState(q.id) })).filter(x => x.s !== 'locked').sort((a, b) => order[a.s] - order[b.s]);
    const lockedN = QUESTS.filter(q => questState(q.id) === 'locked').length;
    const label = { ready: 'Pronta para entregar', active: 'Em andamento', available: 'Disponível', done: 'Concluída' };
    const html = qs.map(({ q, s }) => {
      const st = S.quests[q.id] || { p: 0 };
      const rw = `Recompensa: ${q.reward.xp} XP · ${q.reward.gold} ouro${(q.reward.items || []).map(([i, n]) => ` · ${n > 1 ? n + 'x ' : ''}${ITEMS[i].name}`).join('')}`;
      let body = `<p>${esc(q.goal)}</p>`;
      if (s === 'available') body = `<p>Fale com <b>${esc(NPCS[q.giver].name)}</b> para começar.</p>`;
      if (s === 'ready') body = `<p>Objetivo cumprido! Volte para <b>${esc(NPCS[q.giver].name)}</b>.</p>`;
      const prog = (s === 'active' || s === 'ready') && q.type !== 'talk' ? `<div class="prog"><i style="width:${100 * st.p / q.count}%"></i></div><p class="tp" style="color:var(--brass)">${st.p}/${q.count}</p>` : '';
      return `<article class="qcard ${s}"><h4>${esc(q.title)}<em>${label[s]}</em></h4>${body}${prog}<div class="rw">${esc(rw)}</div></article>`;
    }).join('');
    $('quests-body').innerHTML = `<div class="qlist">${html}</div>${lockedN ? `<p class="hint">${lockedN} missão(ões) ainda bloqueada(s). Conclua as atuais para liberar.</p>` : ''}`;
  },

  openShop(shopId) { this.shop = shopId; this.shopTab = 'buy'; this.openWin('win-shop'); },
  renderShop() {
    const sh = SHOPS[this.shop]; if (!sh) return;
    $('shop-title').textContent = sh.title;
    let rows = '';
    if (this.shopTab === 'buy') {
      rows = sh.sells.map(id => {
        const it = ITEMS[id], lvlOk = S.level >= (it.lvl || 1);
        return `<div class="shop-row"><span class="ico"><img src="${iconURL(id)}" alt=""></span>
          <div class="info">${esc(it.name)}<small>${itemAttrs(it)}${it.lvl > 1 ? ` · ${lvlOk ? '' : '<span style="color:var(--bad)">'}Nível ${it.lvl}${lvlOk ? '' : '</span>'}` : ''}</small></div>
          <span class="pr">${it.price}</span>
          <button class="btn" data-buy="${id}" ${S.gold >= it.price ? '' : 'disabled'}>Comprar</button></div>`;
      }).join('');
    } else {
      rows = S.inv.map((s, i) => {
        const it = ITEMS[s.id];
        return `<div class="shop-row"><span class="ico"><img src="${iconURL(s.id)}" alt=""></span>
          <div class="info">${esc(it.name)}${s.qty > 1 ? ` x${s.qty}` : ''}<small>${esc(it.type)}</small></div>
          <span class="pr">${it.sell || '—'}</span>
          <button class="btn" data-sell="${i}" ${it.sell ? '' : 'disabled'}>Vender 1</button></div>`;
      }).join('') || '<p class="muted">Sua mochila está vazia.</p>';
    }
    $('shop-body').innerHTML = `
      ${sh.art && NpcArt.url(sh.art) ? `<img class="shop-art" src="${NpcArt.url(sh.art)}" alt="">` : ''}
      <div class="tabs"><button class="tab ${this.shopTab === 'buy' ? 'on' : ''}" data-tab="buy">Comprar</button><button class="tab ${this.shopTab === 'sell' ? 'on' : ''}" data-tab="sell">Vender</button></div>
      <div class="shop-gold"><span class="coin"></span>${S.gold} ouro</div>
      ${rows}
      <p class="hint">Itens equipados não aparecem para venda. Desequipe na mochila se quiser vender.</p>`;
    $('shop-body').querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.shopTab = b.dataset.tab; this.renderShop(); }));
    $('shop-body').querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => { buyItem(b.dataset.buy); this.renderShop(); }));
    $('shop-body').querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => { sellSlot(+b.dataset.sell); this.renderShop(); }));
  },

  renderSettings() {
    const tg = (key, on) => `<button class="toggle ${on ? 'on' : ''}" data-set="${key}" role="switch" aria-checked="${on}"></button>`;
    $('settings-body').innerHTML = `
      <div class="set-row"><span>Som</span>${tg('sound', S.settings.sound)}</div>
      <div class="set-row"><span>Minimapa</span>${tg('minimap', S.settings.minimap)}</div>
      <div class="set-row"><span>Tutorial</span>${tg('tutorial', S.settings.tutorial && S.tut < TUTORIAL.length)}</div>
      <div class="set-row"><span>Visual do herói</span><button class="btn" id="set-look">Mudar visual</button></div>
      <div class="set-row"><span>Controles</span><button class="btn" id="set-help">Ver controles</button></div>
      <div class="set-row"><span>Progresso <small class="muted">· salvo automaticamente</small></span><button class="btn" id="set-save">Salvar agora</button></div>
      <div class="set-row"><span>Começar do zero</span><button class="btn danger" id="set-wipe">${this.wipeArm ? 'Clique de novo para confirmar' : 'Apagar progresso'}</button></div>
      <p class="hint">Multiplayer ainda não existe nesta versão: o jogo é individual e o progresso fica salvo neste navegador.</p>`;
    $('settings-body').querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.set;
      if (k === 'tutorial') {
        const on = !(S.settings.tutorial && S.tut < TUTORIAL.length);
        S.settings.tutorial = on; if (on) { S.tut = 0; }
        this.updateTutorial();
      } else S.settings[k] = !S.settings[k];
      Sfx.on = S.settings.sound; Sfx.click();
      $('minimap-wrap').hidden = !S.settings.minimap;
      saveGame(); this.renderSettings();
    }));
    $('set-help').addEventListener('click', () => this.openWin('win-help'));
    $('set-look').addEventListener('click', () => { Sfx.click(); this.closeWin(); Creator.open('edit'); });
    $('set-save').addEventListener('click', () => { saveGame(); this.toast('Progresso salvo.'); });
    $('set-wipe').addEventListener('click', () => {
      if (!this.wipeArm) { this.wipeArm = true; this.renderSettings(); return; }
      wipeSave(); location.reload();
    });
  },
  renderHelp() {
    $('help-body').innerHTML = `
      <div class="keys">
        <kbd>W A S D</kbd><span>Andar (ou setas do teclado)</span>
        <kbd>Clique</kbd><span>Andar até o lugar, atacar monstro ou falar com NPC</span>
        <kbd>Espaço</kbd><span>Atacar o monstro mais próximo</span>
        <kbd>E</kbd><span>Interagir: falar, colher, abrir baú, ler placa</span>
        <kbd>1</kbd><span>Beber poção</span>
        <kbd>I</kbd><span>Mochila e equipamentos</span>
        <kbd>Q</kbd><span>Diário de missões</span>
        <kbd>M</kbd><span>Mostrar ou esconder o minimapa</span>
        <kbd>Tab</kbd><span>Trocar de alvo</span>
        <kbd>Esc</kbd><span>Fechar janela, cancelar alvo ou abrir opções</span>
      </div>
      <p class="hint">No celular: arraste o controle redondo para andar, toque nos monstros e NPCs, e use os botões grandes à direita.</p>
      <p class="hint">Dica: a seta dourada sempre aponta para o próximo objetivo. Fora de combate, sua vida volta sozinha.</p>`;
  },

  /* ---------------- diálogo ---------------- */
  dialog({ name, look, sheet, art, spr, text, options }) {
    this.closeWin();
    this.dialogOpen = true; this.dlgOpts = options;
    $('dialog').hidden = false;
    $('dlg-name').textContent = name; $('dlg-text').textContent = text;
    const pc = $('dlg-portrait'), artImg = !spr && art && NpcArt.get(art + '_frente');
    pc.width = pc.height = artImg ? 72 : 24;
    const x = pc.getContext('2d'); x.imageSmoothingEnabled = !!artImg; x.clearRect(0, 0, pc.width, pc.height);
    const psh = sheet && MonSheets[sheet];
    if (spr && Moradores.portrait(pc, spr)) { pc.hidden = false; }
    else if (artImg) { const sw = artImg.width, sh = Math.min(artImg.height, sw * 0.95); x.drawImage(artImg, 0, 0, sw, sh, (72 - 72 * sw / sh) / 2, 4, 72 * sw / sh, 72); pc.hidden = false; }
    else if (psh && psh.ready()) { const e = psh.a.idle; const F = psh.F; x.drawImage(e.img, 0, 0, F, F, (24 - F) / 2 | 0, 24 - psh.foot.y, F, F); pc.hidden = false; }
    else if (look) { const L = LOOKS[look]; const s = humanSprite(look, L.C, L.o, 0, 0); x.drawImage(s.c, 3, 2, s.c.width, s.c.height, 0, 0, s.c.width, s.c.height); pc.hidden = false; }
    else { x.drawImage(signSprite().c, 4, 4); }
    const box = $('dlg-opts'); box.innerHTML = '';
    options.forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'btn' + (o.gold ? ' gold' : ''); b.textContent = o.label;
      b.addEventListener('click', () => { Sfx.click(); o.act(); });
      box.appendChild(b);
      if (i === 0) setTimeout(() => { if (!Input.touch) b.focus({ preventScroll: true }); }, 0);
    });
  },
  dialogDefault() { if (this.dlgOpts && this.dlgOpts[0]) { Sfx.click(); this.dlgOpts[0].act(); } },
  closeDialog() { if (!this.dialogOpen) return; this.dialogOpen = false; $('dialog').hidden = true; if (document.activeElement) document.activeElement.blur(); },

  showDeath() { this.deathShown = true; this.closeWin(); this.closeDialog(); $('death-screen').hidden = false; setTimeout(() => $('btn-respawn').focus(), 50); },
  hideDeath() { this.deathShown = false; $('death-screen').hidden = true; },
};
