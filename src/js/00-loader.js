/* =========================================================
   00-loader.js — tela de carregamento e fundo animado da tela
   inicial. Os fundos ficam em assets/fundos/fN_cK.png
   (N = cena, K = camada de trás para frente). Cada cena aproxima
   devagar (camadas da frente aproximam mais, dando profundidade)
   e depois troca para a próxima com um esmaecimento.
   ========================================================= */

const Loader = {
  total: 0, done: 0, t0: 0, finished: false,
  /* conta todas as imagens criadas no jogo para a barra de progresso */
  patch() {
    const Orig = window.Image, L = this;
    function TrackedImage(w, h) {
      const im = w === undefined ? new Orig() : new Orig(w, h);
      L.total++;
      let fin = false; const f = () => { if (!fin) { fin = true; L.done++; } };
      im.addEventListener('load', f); im.addEventListener('error', f);
      return im;
    }
    TrackedImage.prototype = Orig.prototype;
    window.Image = TrackedImage;
    this.t0 = performance.now();
  },
  set(frac, text) {
    const f = document.getElementById('load-fill'); if (f) f.style.width = Math.round(clamp(frac, 0, 1) * 100) + '%';
    if (text) { const t = document.getElementById('load-text'); if (t) t.textContent = text; }
  },
  /* espera as imagens (no máximo 10 s) e um tempo mínimo para a tela aparecer */
  waitAll(cb, minMs = 1700) {
    const step = () => {
      const k = this.total ? this.done / this.total : 1;
      this.set(0.25 + 0.75 * k);
      const el = performance.now() - this.t0;
      if ((k >= 1 && el >= minMs) || el > 10000) { this.finished = true; this.set(1, 'Pronto!'); setTimeout(cb, 180); return; }
      setTimeout(step, 80);
    };
    step();
  },
};

const TitleBG = {
  scenes: [], cur: 0, t: 0, DUR: 9, FADE: 1.8, running: false, last: 0, canvas: null, ctx: null, up: 2,
  load() {
    const u = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    for (let k = 1; k <= 12; k++) {
      const layers = [];
      for (let i = 1; u[`fundos/f${k}_c${i}.png`]; i++) { const im = new Image(); im.src = u[`fundos/f${k}_c${i}.png`]; layers.push(im); }
      if (layers.length) this.scenes.push({ layers, big: null, focus: [0.5, 0.5] });
    }
    this.cur = Math.floor(Math.random() * Math.max(1, this.scenes.length));
    this.pickFocus(this.scenes[this.cur]);
  },
  /* para onde a câmera aproxima: um ponto perto do centro */
  pickFocus(sc) { if (sc) sc.focus = [0.5 + (Math.random() - 0.5) * 0.5, 0.42 + Math.random() * 0.22]; },
  /* amplia as camadas sem borrar o pixel (o zoom fica suave e nítido) */
  prepare(sc) {
    if (sc.big) return true;
    if (!sc.layers.every(im => im.complete && im.naturalWidth)) return false;
    sc.big = sc.layers.map(im => {
      const c = document.createElement('canvas'); c.width = im.width * this.up; c.height = im.height * this.up;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height); return c;
    });
    return true;
  },
  start() {
    this.canvas = document.getElementById('title-bg'); if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.canvas.classList.remove('off');
    if (this.running) return;
    this.running = true; this.last = performance.now();
    const loop = ts => { if (!this.running) return; this.tick(ts); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  },
  stop() {
    this.running = false;
    if (this.canvas) this.canvas.classList.add('off');
    for (const sc of this.scenes) sc.big = null;       // libera memória durante o jogo
  },
  tick(ts) {
    const dt = Math.min(0.1, (ts - this.last) / 1000); this.last = ts;
    const c = this.canvas, dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.up = W > 1500 ? 3 : 2; for (const sc of this.scenes) sc.big = null; }
    const x = this.ctx;
    x.globalAlpha = 1; x.fillStyle = '#0b1216'; x.fillRect(0, 0, W, H);
    if (!this.scenes.length) return;
    const n = this.scenes.length, cur = this.scenes[this.cur], nextI = (this.cur + 1) % n, next = this.scenes[nextI];
    if (!this.prepare(cur)) return;                      // espera a primeira cena carregar
    this.t += dt;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    this.drawScene(x, cur, this.t, 1, W, H);
    const fadeAt = this.DUR - this.FADE;
    if (n > 1 && this.t > fadeAt && this.prepare(next)) {
      if (this.t - dt <= fadeAt) this.pickFocus(next);
      this.drawScene(x, next, this.t - fadeAt, clamp((this.t - fadeAt) / this.FADE, 0, 1), W, H);
    }
    if (this.t >= this.DUR && n > 1 && next.big) { cur.big = null; this.cur = nextI; this.t = this.FADE; }
    x.globalAlpha = 1;
    if (typeof drawTitleHero === 'function') drawTitleHero(ts / 1000);
  },
  drawScene(x, sc, lt, alpha, W, H) {
    const n = sc.big.length, k = lt / this.DUR;
    x.globalAlpha = alpha;
    sc.big.forEach((c, i) => {
      const depth = n > 1 ? i / (n - 1) : 0.5;
      const z = 1.03 + k * (0.07 + 0.12 * depth);
      const s = Math.max(W / c.width, H / c.height) * z, dw = c.width * s, dh = c.height * s;
      x.drawImage(c, (W - dw) * sc.focus[0], (H - dh) * sc.focus[1], dw, dh);
    });
  },
};
