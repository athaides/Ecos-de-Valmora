'use strict';
/* =========================================================
   01-core.js — constantes, utilidades, RNG e som
   ========================================================= */

const T = 16;              // tamanho do tile em pixels "de arte"
const MW = 236, MH = 140;  // tamanho do mapa em tiles (a Ilha Esmeralda fica ao sul; as terras do leste começam em x = 128)
const LESTE_X0 = 128;
const ILHA_OX = 38, ILHA_OY = 100; // posição da ilha do Tiled no mapa
const SAVE_KEY = 'ecos_de_valmora_save_v1';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const randf = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const chance = p => Math.random() < p;
const $ = id => document.getElementById(id);

/* RNG determinístico: o mapa é sempre igual (importante para o save) */
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/* ruído por coordenada (estável) para detalhes de tiles */
function hash2(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
}

/* ---------------- Som (WebAudio sintetizado, sem arquivos) ---------------- */
const Sfx = {
  ctx: null, on: true,
  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
  },
  tone(freq, dur, type = 'square', vol = 0.06, slide = 0) {
    if (!this.on || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* som é opcional */ }
  },
  hit() { this.tone(220, 0.08, 'square', 0.05, -120); },
  crit() { this.tone(440, 0.12, 'square', 0.06, -300); },
  hurt() { this.tone(140, 0.14, 'sawtooth', 0.05, -60); },
  swing() { this.tone(600, 0.05, 'triangle', 0.03, -350); },
  pickup() { this.tone(660, 0.07, 'square', 0.04); setTimeout(() => this.tone(990, 0.08, 'square', 0.04), 60); },
  coin() { this.tone(1200, 0.05, 'square', 0.03); setTimeout(() => this.tone(1600, 0.07, 'square', 0.03), 50); },
  potion() { this.tone(400, 0.2, 'sine', 0.06, 500); },
  level() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'square', 0.05), i * 90)); },
  quest() { [392, 523, 659].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.07), i * 110)); },
  click() { this.tone(880, 0.03, 'square', 0.02); },
  magic() { this.tone(300, 0.2, 'sine', 0.05, 600); },
  slam() { this.tone(80, 0.35, 'sawtooth', 0.08, -40); },
};
