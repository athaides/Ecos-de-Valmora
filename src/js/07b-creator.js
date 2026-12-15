/* =========================================================
   07b-creator.js — criador de personagem (novo jogo) e
   "Mudar visual" (Opções). Mostra o herói girando, andando ou
   atacando, e deixa experimentar conjuntos de armadura.
   ========================================================= */

const CREATOR_GEARS = [
  { name: 'Sem equipamento', eq: {} },
  { name: 'Espada Curta', eq: { arma: 'espada_curta' } },
  { name: 'Conjunto de Couro', eq: { arma: 'espada_curta', armadura: 'armadura_couro', capacete: 'capacete_couro', botas: 'botas_couro' } },
  { name: 'Conjunto de Ferro', eq: { arma: 'espada_ferro', armadura: 'armadura_ferro', capacete: 'capacete_ferro', botas: 'botas_ferro', escudo: 'escudo_madeira' } },
  { name: 'Mago com Cajado', eq: { arma: 'cajado_aprendiz', armadura: 'armadura_couro' } },
  { name: 'Caçador com Arco', eq: { arma: 'arco_cacador', armadura: 'armadura_couro', botas: 'botas_couro' } },
  { name: 'Cavaleiro de Aurélia', eq: { arma: 'espada_aurea', armadura: 'armadura_real', capacete: 'capacete_real', botas: 'botas_ferro', escudo: 'escudo_real' } },
  { name: 'Guardião Lendário', eq: { arma: 'lamina_gelida', armadura: 'armadura_ferro', capacete: 'elmo_guardiao', botas: 'botas_ferro', escudo: 'escudo_rubro' } },
];
const EMPTY_EQ = { arma: null, armadura: null, capacete: null, botas: null, escudo: null, anel: null, amuleto: null };
const CR_ANIMS = [['idle', 'Parado'], ['walk', 'Andando'], ['attack', 'Atacando']];

const Creator = {
  isOpen: false, mode: 'new', look: null, dir: 0, animI: 0, gear: 0, t0: 0,
  open(mode) {
    this.mode = mode; this.isOpen = true;
    this.look = sanitizeLook(mode === 'edit' ? S.look : DEFAULT_LOOK);
    this.dir = 0; this.animI = 0;
    this.gear = mode === 'edit' ? -1 : 0;                  // -1 = equipamento atual do herói
    $('cr-title').textContent = mode === 'edit' ? 'Mudar visual' : 'Crie seu herói';
    $('cr-ok').textContent = mode === 'edit' ? 'Salvar visual' : 'Começar aventura';
    $('cr-name').value = mode === 'edit' ? S.name : '';
    $('title-screen').hidden = true;
    $('creator-screen').hidden = false;
    this.renderOpts(); this.updateGear(); this.updateAnim();
    if (!this.bound) this.bind();
    this.t0 = performance.now();
    const loop = ts => { if (!this.isOpen) return; this.draw(ts); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  },
  close() { this.isOpen = false; $('creator-screen').hidden = true; },
  bind() {
    this.bound = true;
    $('cr-rot-l').addEventListener('click', () => { Sfx.click(); this.dir = [1, 3, 0, 2][this.dir]; });
    $('cr-rot-r').addEventListener('click', () => { Sfx.click(); this.dir = [2, 0, 3, 1][this.dir]; });
    $('cr-anim').addEventListener('click', () => { Sfx.click(); this.animI = (this.animI + 1) % CR_ANIMS.length; this.updateAnim(); });
    $('cr-gear').addEventListener('click', () => {
      Sfx.click();
      const first = this.mode === 'edit' ? -1 : 0;
      this.gear = this.gear + 1 >= CREATOR_GEARS.length ? first : this.gear + 1;
      this.updateGear();
    });
    $('cr-random').addEventListener('click', () => { Sfx.click(); this.look = randomLook(); this.renderOpts(); });
    $('cr-back').addEventListener('click', () => {
      Sfx.click(); this.close();
      if (this.mode === 'new') { $('title-screen').hidden = false; }
    });
    $('cr-ok').addEventListener('click', () => {
      Sfx.init(); Sfx.click();
      const name = $('cr-name').value.trim().slice(0, 14);
      this.close();
      if (this.mode === 'new') { wipeSave(); startGame(newGameState(name, this.look), true); }
      else {
        S.look = sanitizeLook(this.look); if (name) S.name = name;
        $('pc-name').textContent = S.name; S.dirty = true; saveGame();
        UI.toast('Visual salvo!');
      }
    });
  },
  updateAnim() { $('cr-anim').textContent = CR_ANIMS[this.animI][1]; },
  updateGear() {
    $('cr-gear-name').textContent = this.gear === -1 ? 'Equipamento atual' : CREATOR_GEARS[this.gear].name;
  },
  gearEq() { return this.gear === -1 ? S.eq : Object.assign({}, EMPTY_EQ, CREATOR_GEARS[this.gear].eq); },
  renderOpts() {
    let h = '';
    for (const k of LOOK_ORDER) {
      const opts = LOOK_OPTIONS[k], cur = this.look[k];
      const swatch = o => o.hex || (o.ramp && `rgb(${o.ramp[4].join(',')})`);
      if (opts[0].hex || opts[0].ramp) {
        h += `<div class="cr-opt"><span>${LOOK_LABELS[k]}</span><div class="cr-sw">${opts.map(o =>
          `<button class="${o.id === cur ? 'on' : ''}" data-k="${k}" data-v="${o.id}" title="${o.name}" aria-label="${LOOK_LABELS[k]}: ${o.name}" style="background:${swatch(o)}"></button>`).join('')}</div></div>`;
      } else {
        h += `<div class="cr-opt"><span>${LOOK_LABELS[k]}</span><div class="cr-pick">
          <button class="btn cr-arrow" data-k="${k}" data-step="-1" aria-label="${LOOK_LABELS[k]} anterior">◀</button>
          <span class="val">${lookOpt(k, cur).name}</span>
          <button class="btn cr-arrow" data-k="${k}" data-step="1" aria-label="Próximo ${LOOK_LABELS[k]}">▶</button></div></div>`;
      }
    }
    const box = $('cr-opts'); box.innerHTML = h;
    box.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { Sfx.click(); this.look[b.dataset.k] = b.dataset.v; this.renderOpts(); }));
    box.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      Sfx.click();
      const k = b.dataset.k, opts = LOOK_OPTIONS[k], i = opts.findIndex(o => o.id === this.look[k]);
      this.look[k] = opts[(i + (+b.dataset.step) + opts.length) % opts.length].id;
      this.renderOpts();
    }));
  },
  draw(ts) {
    const c = $('cr-canvas'), x = c.getContext('2d');
    x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
    if (!HeroAvatar.ready()) return;
    const t = (ts - this.t0) / 1000, anim = CR_ANIMS[this.animI][0];
    const fps = anim === 'idle' ? 8 : anim === 'walk' ? 10 : 14;
    let f = Math.floor(t * fps) % (HeroAvatar.frames(anim) + (anim === 'attack' ? 4 : 0)); // pausa curta entre golpes
    f = Math.min(f, HeroAvatar.frames(anim) - 1);
    x.fillStyle = '#0003'; x.beginPath(); x.ellipse(18, 28, 7, 2.5, 0, 0, Math.PI * 2); x.fill();
    HeroAvatar.draw(x, anim, f, this.dir, 18, 29, this.look, this.gearEq());
  },
};

/* herói animado na tela inicial (visual do save, ou o padrão) */
function drawTitleHero(t) {
  const c = $('title-hero'); if (!c || $('title-screen').hidden || !HeroAvatar.ready()) return;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
  const sv = drawTitleHero.save;
  const look = sv ? sv.look : DEFAULT_LOOK, eq = sv ? sv.eq : Object.assign({}, EMPTY_EQ, { arma: 'espada_curta' });
  x.fillStyle = '#0005'; x.beginPath(); x.ellipse(20, 33, 7, 2.5, 0, 0, Math.PI * 2); x.fill();
  HeroAvatar.draw(x, 'idle', Math.floor(t * 8) % HeroAvatar.frames('idle'), 0, 20, 34, look, eq);
}
