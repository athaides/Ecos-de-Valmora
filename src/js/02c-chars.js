/* =========================================================
   02c-chars.js — personagens no estilo "chibi" das referências:
   cabeça grande, corpo curto, sombreado em 3 tons por material,
   acessórios marcantes (elmo com pluma, capuz, chapéu, chifres).
   dir: 0 baixo, 1 esquerda, 2 direita (espelhado), 3 cima
   ========================================================= */
const HW = 28, HH = 32, OX = 6, OY = 8; // margem para armas, chapéus e plumas
const FEET_Y = 20;                      // linha dos pés no corpo

function drawWeapon(p, kind, dir, atk, b, low = false) {
  const steel = kind === 'swordIron' ? '#cfd8e6' : '#e6ecf4', steelD = '#8e9ab0', hilt = '#6e4524', guard = '#e3b445';
  const wood = '#8a5a2c', woodD = '#5c3a1a', gem = '#6ff0ff';
  const q = (X, Y, W, H, C) => p(X + OX, Y + OY, W, H, C);
  const blade = (x0, y0, dx, dy, n) => { for (let i = 0; i < n; i++) { const X = x0 + Math.round(dx * i), Y = y0 + Math.round(dy * i); q(X, Y, 1, 1, steel); q(X + (dx < 0 ? 1 : -1), Y, 1, 1, steelD); } q(x0 + Math.round(dx * n), y0 + Math.round(dy * n), 1, 1, '#ffffff'); };
  if ((kind === 'sword' || kind === 'swordIron') && low) {
    // herói: espada segurada baixa e golpe em 3 fases (preparar, cortar, finalizar)
    if (dir === 0) {
      if (atk === 1) { q(11, 10 + b, 3, 1, guard); q(12, 11 + b, 1, 2, hilt); blade(13, 9 + b, 0.6, -1, 7); }
      else if (atk === 2) { q(10, 15, 4, 1, guard); q(11, 14, 2, 1, hilt); blade(11, 16, 0, 1, 6); }
      else if (atk === 3) { q(1, 15, 3, 1, guard); q(3, 14, 1, 1, hilt); blade(1, 16, -1, 0.9, 7); }
      else { q(3, 12 + b, 1, 1, guard); q(2, 13 + b, 2, 1, hilt); q(0, 14 + b, 3, 1, guard); blade(0, 15 + b, -1, 1, 5); }
    } else if (dir === 3) {
      if (atk === 1) { q(13, 10 + b, 3, 1, guard); blade(14, 9 + b, 0, -1, 8); }
      else if (atk === 2) { q(6, 6 + b, 4, 1, guard); blade(8, 5 + b, 0, -1, 6); }
      else if (atk === 3) { q(2, 14, 3, 1, guard); blade(2, 15, -1, 0.9, 6); }
      else { q(12, 14 + b, 3, 1, guard); blade(15, 15 + b, 1, 1, 5); }
    } else {
      if (atk === 1) { q(8, 8 + b, 3, 1, guard); q(9, 9 + b, 1, 2, hilt); blade(10, 7 + b, 0.5, -1, 7); }
      else if (atk === 2) { q(4, 11 + b, 1, 3, guard); q(5, 12 + b, 2, 1, hilt); q(-5, 12 + b, 9, 1, steel); q(-4, 13 + b, 8, 1, steelD); q(-6, 12 + b, 1, 1, '#ffffff'); }
      else if (atk === 3) { q(4, 14, 3, 1, guard); blade(4, 15, -1, 0.8, 7); }
      else { q(7, 12 + b, 2, 1, hilt); q(6, 12 + b, 1, 3, guard); blade(5, 14 + b, -1, 0.6, 6); }
    }
  } else if (kind === 'sword' || kind === 'swordIron') {
    if (dir === 0) {
      if (atk) { q(10, 15, 4, 1, guard); q(11, 16, 2, 1, hilt); q(11, 17, 1, 6, steel); q(12, 17, 1, 5, steelD); }
      else { q(14, 13 + b, 1, 2, hilt); q(13, 12 + b, 3, 1, guard); q(14, 4 + b, 1, 8, steel); q(15, 5 + b, 1, 7, steelD); }
    } else if (dir === 3) { q(13, 12 + b, 3, 1, guard); q(14, 3 + b, 1, 9, steel); }
    else {
      if (atk) { q(4, 11 + b, 1, 3, guard); q(5, 12 + b, 2, 1, hilt); q(-5, 12 + b, 9, 1, steel); q(-4, 13 + b, 8, 1, steelD); }
      else { q(7, 12 + b, 2, 1, hilt); q(6, 12 + b, 1, 3, guard); for (let i = 0; i < 6; i++) q(5 - i, 14 + b + (i >> 1), 1, 1, i % 2 ? steelD : steel); q(1, 16 + b, 1, 1, steel); }
    }
  } else if (kind === 'axe') {
    const head = '#b8c2d0', headD = '#7a8494';
    if (dir === 0) {
      const y0 = atk ? 12 : 4 + b;
      q(14, y0, 1, 12, wood); q(15, y0, 3, 4, head); q(17, y0 + 1, 1, 2, headD);
    } else if (dir === 3) { q(13, 3 + b, 1, 12, woodD); q(14, 3 + b, 3, 4, headD); }
    else if (atk) { q(-4, 12 + b, 11, 1, wood); q(-6, 9 + b, 3, 6, head); q(-6, 12 + b, 1, 3, headD); }
    else { q(10, 2 + b, 1, 14, wood); q(11, 2 + b, 3, 4, head); q(13, 3 + b, 1, 2, headD); }
  } else if (kind === 'staff') {
    if (dir === 0) { const y0 = atk ? 7 : 3 + b; q(14, y0, 1, 17, wood); q(13, y0 - 3, 3, 3, gem); q(14, y0 - 2, 1, 1, '#fff'); }
    else if (dir === 3) { q(13, 2 + b, 1, 16, woodD); q(12, 0 + b, 3, 3, gem); }
    else if (atk) { q(-3, 12 + b, 12, 1, wood); q(-6, 11 + b, 3, 3, gem); q(-5, 12 + b, 1, 1, '#fff'); }
    else { q(10, 0 + b, 1, 20, wood); q(9, -3 + b, 3, 3, gem); q(10, -2 + b, 1, 1, '#fff'); }
  } else if (kind === 'bow') {
    const bw = '#a06a34', str = '#ece4d0';
    if (dir === 0 || dir === 3) {
      const x0 = 13, y0 = 8 + b;
      q(x0 + 1, y0, 1, 2, bw); q(x0 + 2, y0 + 2, 1, 6, bw); q(x0 + 1, y0 + 8, 1, 2, bw); q(x0, y0 + 1, 1, 8, str);
    } else {
      const x0 = atk ? 0 : 5, y0 = 8 + b;
      q(x0 + 1, y0, 1, 2, bw); q(x0, y0 + 2, 1, 6, bw); q(x0 + 1, y0 + 8, 1, 2, bw); q(x0 + 2, y0 + 1, 1, 8, str);
      if (atk) q(x0 + 2, y0 + 5, 7, 1, '#d8d0b8');
    }
  }
}

function drawHumanoid(x, dir, f, C, o) {
  const p0 = P(x);
  const p = (X, Y, W, H, col) => { if (col && W > 0 && H > 0) p0(X + OX, Y + OY, W, H, col); };
  const breathe = f === 8;                   // quadro extra: respirando parado
  const walk = breathe ? 0 : [0, 1, 0, -1][f % 4];
  const b = breathe || (f % 2 === 1) ? 1 : 0;          // corpo desce 1px nos passos
  const atk = o.attack ? 1 : 0;
  const side = dir === 1 || dir === 2;
  const hy = b + (o.short ? 1 : 0);          // topo da cabeça
  // tons derivados
  const tL = shade(C.tunic, 0.22), tD = C.tunicD || shade(C.tunic, -0.3);
  const pL = shade(C.pants, 0.18), pD = shade(C.pants, -0.3);
  const bL = shade(C.boots, 0.3);
  const hair = C.hair, hairL = hair && (C.hairH || shade(hair, 0.32)), hairD = hair && shade(hair, -0.35);
  const skin = C.skin, skinD = C.skinD;

  /* ---------- capa atrás do corpo ---------- */
  if (o.cape) {
    const cp = o.cape, cpD = shade(cp, -0.3);
    if (dir === 0) { p(3, 11 + b, 10, 9 - b, cpD); }
    else if (side) { p(8, 10 + b, 5, 10 - b, cp); p(12, 12 + b, 1, 8 - b, cpD); p(9 - walk, 19, 4, 1, cpD); }
  }
  const behind = dir === 3 || (side && !atk && (o.weapon === 'staff' || o.weapon === 'axe'));
  if (o.weapon && behind) drawWeapon(p0, o.weapon, dir, o.attack || 0, b, o.lowSword);
  if (o.shield && dir === 3) { p(2, 10 + b, 5, 7, o.shield); p(2, 10 + b, 5, 1, shade(o.shield, 0.3)); }

  /* ---------- pernas ---------- */
  if (!o.robe) {
    if (!side) {
      const lL = walk > 0 ? 1 : 0, rL = walk < 0 ? 1 : 0;
      p(5, 16, 2, 3 - lL, C.pants); p(5, 16, 1, 3 - lL, pL); p(4, 19 - lL, 3, 2, C.boots); p(4, 19 - lL, 1, 1, bL);
      p(9, 16, 2, 3 - rL, C.pants); p(10, 16, 1, 3 - rL, pD); p(9, 19 - rL, 3, 2, C.boots); p(9, 19 - rL, 1, 1, bL);
    } else {
      p(7 - walk, 16, 2, 3, pD); p(6 - walk, 19, 3, 2, shade(C.boots, -0.2));
      p(7 + walk, 16, 2, 3, C.pants); p(7 + walk, 16, 1, 3, pL); p(6 + walk, 19, 3, 2, C.boots); p(6 + walk, 19, 1, 1, bL);
    }
  }

  /* ---------- tronco ---------- */
  if (!side) {
    if (o.robe) {
      p(4, 10 + b, 8, 6 - b, C.tunic); p(3, 16, 10, 4, C.tunic);
      p(4, 10 + b, 1, 6 - b, tL); p(3, 16, 1, 4, tL); p(11, 10 + b, 1, 6 - b, tD); p(12, 16, 1, 4, tD);
      p(3, 19, 10, 1, tD); p(5 - (walk > 0 ? 1 : 0), 20, 2, 1, C.boots); p(9 + (walk < 0 ? 1 : 0), 20, 2, 1, C.boots);
      if (dir === 0) p(7, 12 + b, 2, 7, tL);
    } else {
      p(4, 10 + b, 8, 6 - b, C.tunic); p(4, 10 + b, 1, 6 - b, tL); p(11, 10 + b, 1, 6 - b, tD); p(4, 15, 8, 1, tD);
    }
    if (C.belt) { p(4, 13 + b, 8, 1, C.belt); if (dir === 0 && C.buckle !== false) p(7, 13 + b, 2, 1, '#e3b445'); }
    if (dir === 0) {
      if (o.armor) { p(5, 10 + b, 6, 2, shade(C.tunic, 0.35)); p(7, 11 + b, 2, 2, tD); }
      if (o.tabard) { p(6, 11 + b, 4, 5, o.tabard); p(7, 12 + b, 2, 2, '#e3b445'); }
      if (o.vest) { p(4, 10 + b, 2, 5, o.vest); p(10, 10 + b, 2, 5, o.vest); }
      if (o.apron) { p(5, 11 + b, 6, 7, o.apron); p(5, 11 + b, 1, 7, shade(o.apron, 0.2)); p(6, 10 + b, 1, 1, o.apron); p(9, 10 + b, 1, 1, o.apron); }
      if (o.ribs) { for (let r = 0; r < 3; r++) p(5, 11 + b + r * 1.5 | 0, 6, 1, C.rib); p(7, 10 + b, 2, 5, C.rib); }
      if (C.accent) { p(4, 10 + b, 8, 1, C.accent); p(9, 11 + b, 2, 2, C.accent); p(10, 13 + b, 1, 1, shade(C.accent, -0.25)); }
    } else {
      if (o.ribs) p(7, 10 + b, 2, 6, C.rib);
      if (C.accent) p(4, 10 + b, 8, 1, C.accent);
    }
    // braços
    const sl = atk ? 0 : -walk, sr = atk ? 0 : walk;
    p(2, 10 + b + sl, 2, 3, C.tunic); p(2, 10 + b + sl, 1, 3, tL); p(2, 13 + b + sl, 2, 1, skin);
    if (dir === 0 && atk) { p(11, 12 + b, 2, 3, tD); p(11, 15, 2, 1, skin); }
    else { p(12, 10 + b + sr, 2, 3, tD); p(12, 13 + b + sr, 2, 1, skinD); }
    if (o.vest) {
      const v = o.vest, vL = shade(v, 0.25), vD = shade(v, -0.3);
      if (dir === 0) { p(4, 10 + b, 2, 6 - b, v); p(4, 10 + b, 1, 6 - b, vL); p(10, 10 + b, 2, 6 - b, vD); p(6, 15, 4, 1, vD); }
      else { p(4, 10 + b, 8, 6 - b, v); p(4, 10 + b, 1, 6 - b, vL); p(11, 10 + b, 1, 6 - b, vD); p(7, 11 + b, 2, 4, vD); }
      if (C.belt) p(4, 13 + b, 8, 1, C.belt);
      if (dir === 0) p(7, 13 + b, 2, 1, '#c8a050');
    }
    if (o.bareArms) {
      p(2, 11 + b + sl, 2, 2, skin); p(2, 11 + b + sl, 1, 2, shade(skin, 0.08));
      if (dir === 0 && atk) p(11, 13 + b, 2, 2, skin); else p(12, 11 + b + sr, 2, 2, skinD);
    }
    if (o.pauldron) {
      const pd = o.pauldron, pL = shade(pd, 0.35), pD = shade(pd, -0.3);
      p(1, 9 + b, 4, 2, pd); p(1, 9 + b, 2, 1, pL); p(11, 9 + b, 4, 2, pD); p(12, 9 + b, 2, 1, pd);
      p(2, 12 + b + sl, 2, 1, pd); if (!(dir === 0 && atk)) p(12, 12 + b + sr, 2, 1, pD);
    }
    if (o.shield && dir === 0) { const s = o.shield; p(0, 11 + b + sl, 4, 6, s); p(0, 11 + b + sl, 4, 1, shade(s, 0.3)); p(3, 11 + b + sl, 1, 6, shade(s, -0.3)); p(1, 13 + b + sl, 2, 2, '#e3b445'); }
  } else {
    if (o.robe) {
      p(5, 10 + b, 6, 6 - b, C.tunic); p(4, 16, 8, 4, C.tunic); p(5, 10 + b, 1, 10 - b, tL); p(10, 10 + b, 1, 6 - b, tD); p(11, 16, 1, 4, tD); p(4, 19, 8, 1, tD);
      p(4 - walk, 20, 3, 1, C.boots);
    } else {
      p(5, 10 + b, 6, 6 - b, C.tunic); p(5, 10 + b, 1, 6 - b, tL); p(10, 10 + b, 1, 6 - b, tD); p(5, 15, 6, 1, tD);
    }
    if (C.belt) p(5, 13 + b, 6, 1, C.belt);
    if (C.accent) { p(5, 10 + b, 6, 1, C.accent); p(4, 11 + b, 1, 2, C.accent); }
    if (o.apron) p(5, 11 + b, 2, 7, o.apron);
    if (o.armor) p(5, 10 + b, 3, 2, shade(C.tunic, 0.35));
    if (o.ribs) { p(6, 11 + b, 3, 1, C.rib); p(6, 13 + b, 3, 1, C.rib); }
    // braço
    if (atk) { p(4, 11 + b, 4, 2, C.tunic); p(3, 11 + b, 1, 2, skin); }
    else { p(7 - walk, 10 + b, 2, 3, tD); p(7 - walk, 13 + b, 2, 1, skin); }
    if (o.vest) { const v = o.vest; p(5, 10 + b, 6, 6 - b, v); p(10, 10 + b, 1, 6 - b, shade(v, -0.3)); p(5, 11 + b, 1, 3, C.tunic); if (C.belt) p(5, 13 + b, 6, 1, C.belt); }
    if (o.bareArms) { if (atk) p(4, 11 + b, 3, 2, skin); else p(7 - walk, 11 + b, 2, 2, skin); }
    if (o.pauldron) { const pd = o.pauldron; p(6, 9 + b, 4, 2, pd); p(6, 9 + b, 2, 1, shade(pd, 0.35)); }
    if (o.shield) { const s = o.shield; p(3, 10 + b, 3, 7, s); p(3, 10 + b, 1, 7, shade(s, 0.3)); p(4, 12 + b, 1, 2, '#e3b445'); }
  }

  /* ---------- cabeça ---------- */
  const H = hy;
  if (dir !== 3) {
    if (!side) {
      p(3, H, 10, 10, skin); p(2, H + 1, 12, 8, skin); p(3, H + 9, 10, 1, skinD); p(13, H + 2, 1, 6, skinD);
      if (o.ears) { p(0, H + 3, 2, 2, skin); p(-1, H + 2, 1, 1, skin); p(14, H + 3, 2, 2, skinD); p(16, H + 2, 1, 1, skinD); }
      if (o.skull) {
        p(4, H + 4, 3, 3, C.eye); p(9, H + 4, 3, 3, C.eye); p(5, H + 5, 1, 1, '#ff4a4a'); p(10, H + 5, 1, 1, '#ff4a4a');
        p(7, H + 7, 2, 1, C.eye); p(4, H + 9, 8, 1, skinD); p(5, H + 9, 1, 1, C.eye); p(7, H + 9, 1, 1, C.eye); p(9, H + 9, 1, 1, C.eye);
      } else if (dir === 0) {
        p(5, H + 5, 1, 2, C.eye); p(10, H + 5, 1, 2, C.eye);
        if (o.bigEyes) { p(4, H + 5, 2, 2, C.eye); p(10, H + 5, 2, 2, C.eye); p(4, H + 5, 1, 1, '#ffffff'); p(10, H + 5, 1, 1, '#ffffff'); }
        if (C.blush) { p(4, H + 7, 1, 1, C.blush); p(11, H + 7, 1, 1, C.blush); }
        if (o.fangs) { p(6, H + 8, 4, 1, skinD); p(6, H + 8, 1, 1, '#f0ead8'); p(9, H + 8, 1, 1, '#f0ead8'); }
        else p(7, H + 8, 2, 1, skinD);
      }
    } else {
      p(3, H, 9, 10, skin); p(2, H + 1, 11, 8, skin); p(3, H + 9, 9, 1, skinD); p(1, H + 5, 1, 2, skin);
      if (o.ears) { p(9, H + 3, 4, 2, skin); p(13, H + 2, 2, 1, skin); p(10, H + 4, 3, 1, skinD); }
      if (o.skull) { p(2, H + 4, 3, 3, C.eye); p(3, H + 5, 1, 1, '#ff4a4a'); p(2, H + 9, 4, 1, skinD); }
      else { p(3, H + 5, 1, 2, C.eye); if (o.bigEyes) { p(2, H + 5, 2, 2, C.eye); p(2, H + 5, 1, 1, '#fff'); } if (C.blush) p(4, H + 7, 1, 1, C.blush); }
    }
  } else {
    p(3, H, 10, 10, hair || skin); p(2, H + 1, 12, 8, hair || skin);
    if (hair) { p(4, H + 1, 4, 2, hairL); p(3, H + 8, 10, 2, hairD); }
    else { p(3, H + 9, 10, 1, skinD); if (o.ears) { p(0, H + 3, 2, 2, skin); p(14, H + 3, 2, 2, skinD); } }
  }

  /* ---------- cabelo ---------- */
  const covered = o.fullHelm || o.hood;
  if (o.spiky && hair && !o.fullHelm) {
    if (dir === 3) {
      p(3, H - 1, 2, 1, hair); p(4, H - 2, 1, 1, hair); p(7, H - 2, 2, 2, hair); p(8, H - 3, 1, 1, hairL); p(11, H - 1, 2, 1, hair); p(12, H - 2, 1, 1, hair);
      p(0, H + 2, 2, 2, hair); p(14, H + 2, 2, 2, hairD); p(1, H + 5, 1, 2, hair); p(14, H + 5, 1, 2, hairD);
      p(3, H + 9, 2, 2, hairD); p(7, H + 9, 2, 2, hairD); p(11, H + 9, 2, 2, hairD); p(5, H + 3, 2, 3, hairL); p(9, H + 2, 2, 2, hairL);
    } else if (!side) {
      p(3, H, 10, 1, hair); p(2, H + 1, 12, 3, hair);
      p(3, H - 1, 2, 1, hair); p(4, H - 2, 1, 1, hair); p(7, H - 2, 2, 2, hair); p(8, H - 3, 1, 1, hairL); p(11, H - 1, 2, 1, hairD); p(12, H - 2, 1, 1, hairD);
      p(1, H + 1, 1, 3, hair); p(0, H + 2, 1, 1, hair); p(14, H + 1, 1, 3, hairD); p(15, H + 2, 1, 1, hairD);
      p(5, H, 3, 1, hairL); p(4, H + 1, 2, 1, hairL); p(9, H + 1, 2, 1, hairL); p(7, H - 1, 1, 1, hairL);
      p(2, H + 3, 12, 1, hair); p(2, H + 4, 2, 1, hair); p(5, H + 4, 3, 1, hair); p(9, H + 4, 2, 1, hairD); p(12, H + 4, 2, 1, hairD);
      p(6, H + 5, 1, 1, hair); p(2, H + 4, 1, 4, hair); p(13, H + 4, 1, 4, hairD); p(1, H + 5, 1, 2, hair); p(14, H + 5, 1, 2, hairD);
    } else {
      p(3, H, 9, 1, hair); p(2, H + 1, 11, 3, hair);
      p(4, H - 1, 2, 1, hair); p(5, H - 2, 1, 1, hair); p(8, H - 2, 2, 2, hair); p(9, H - 3, 1, 1, hairL);
      p(12, H, 2, 2, hair); p(13, H + 1, 2, 1, hairD); p(14, H + 2, 1, 1, hairD); p(13, H + 4, 2, 2, hairD); p(14, H + 6, 1, 1, hairD);
      p(7, H + 4, 6, 4, hair); p(11, H + 4, 2, 4, hairD); p(11, H + 8, 2, 1, hairD); p(4, H, 3, 1, hairL); p(3, H + 1, 3, 1, hairL);
      p(2, H + 4, 3, 1, hair); p(1, H + 3, 1, 2, hair); p(3, H + 5, 1, 1, hair);
      p(8, H + 5, 2, 2, skin); p(9, H + 6, 1, 1, skinD);
    }
  }
  if (o.animeEyes && dir !== 3) {
    const iris = C.iris || '#3a78d8', glint = '#a6d8ff', lid = '#1a1222';
    if (!side) { p(4, H + 5, 2, 1, lid); p(10, H + 5, 2, 1, lid); p(4, H + 6, 1, 1, iris); p(5, H + 6, 1, 1, glint); p(10, H + 6, 1, 1, iris); p(11, H + 6, 1, 1, glint); p(7, H + 8, 2, 1, skinD); }
    else { p(3, H + 5, 2, 1, lid); p(3, H + 6, 1, 1, iris); p(4, H + 6, 1, 1, glint); }
  }
  if (hair && !covered && dir !== 3 && !o.spiky) {
    if (!side) {
      p(3, H, 10, 1, hair); p(2, H + 1, 12, 3, hair); p(5, H, 3, 1, hairL); p(4, H + 1, 4, 1, hairL);
      p(2, H + 4, 2, 1, hair); p(5, H + 4, 2, 1, hair); p(8, H + 4, 1, 1, hair); p(12, H + 4, 2, 1, hairD);
      p(2, H + 4, 1, 3, hair); p(13, H + 4, 1, 3, hairD); p(2, H + 3, 12, 1, hairD); p(2, H + 3, 4, 1, hair);
      if (o.longHair) { p(1, H + 4, 2, 8, hair); p(13, H + 4, 2, 8, hairD); p(1, H + 4, 1, 6, hairL); }
    } else {
      p(3, H, 9, 1, hair); p(2, H + 1, 11, 3, hair); p(4, H, 3, 1, hairL); p(3, H + 1, 4, 1, hairL);
      p(7, H + 4, 6, 4, hair); p(11, H + 4, 2, 4, hairD); p(2, H + 4, 1, 1, hair);
      if (!o.ears) { p(8, H + 5, 2, 2, skin); p(9, H + 6, 1, 1, skinD); }
      if (o.longHair) { p(8, H + 8, 5, 4, hair); p(12, H + 8, 1, 4, hairD); }
    }
  }
  if (hair && !covered && dir === 3 && o.longHair) { p(2, H + 8, 12, 4, hair); p(3, H + 11, 10, 1, hairD); }
  if (o.beard && dir !== 3) {
    if (!side) { p(3, H + 7, 10, 3, hair); p(4, H + 10, 8, 1, hair); p(5, H + 11, 6, 1, hairD); p(5, H + 7, 6, 1, hairD); p(7, H + 8, 2, 1, skinD); }
    else { p(2, H + 7, 6, 3, hair); p(3, H + 10, 4, 1, hairD); }
  }

  /* ---------- chapéus, elmos e capuzes ---------- */
  if (o.helmet) { // elmo aberto (equipamento do herói, esqueleto)
    const hm = o.helmet, L = shade(hm, 0.35), D = shade(hm, -0.32);
    if (dir === 3) { p(2, H - 1, 12, 9, hm); p(3, H - 2, 10, 1, hm); p(4, H - 1, 4, 2, L); p(2, H + 7, 12, 1, D); }
    else if (!side) {
      p(3, H - 2, 10, 1, hm); p(2, H - 1, 12, 5, hm); p(4, H - 1, 3, 2, L); p(2, H + 3, 12, 1, D); p(7, H + 4, 2, 2, D);
      p(2, H + 4, 1, 4, hm); p(13, H + 4, 1, 4, D);
    } else { p(3, H - 2, 9, 1, hm); p(2, H - 1, 11, 5, hm); p(3, H - 1, 3, 2, L); p(2, H + 3, 11, 1, D); p(8, H + 4, 5, 4, hm); p(12, H + 4, 1, 4, D); }
  }
  if (o.fullHelm) { // elmo fechado de cavaleiro
    const hm = o.fullHelm, L = shade(hm, 0.4), D = shade(hm, -0.35), slit = '#1a1222';
    if (!side) {
      p(3, H - 2, 10, 1, hm); p(2, H - 1, 12, 11, hm); p(3, H - 1, 2, 9, L); p(12, H, 2, 9, D); p(2, H + 9, 12, 1, D);
      if (dir === 0) { p(4, H + 5, 8, 1, slit); p(7, H + 6, 2, 3, D); p(4, H + 8, 1, 1, D); p(11, H + 8, 1, 1, D); }
      else p(7, H - 1, 2, 10, D);
    } else {
      p(3, H - 2, 9, 1, hm); p(2, H - 1, 11, 11, hm); p(3, H - 1, 2, 9, L); p(11, H, 2, 9, D); p(2, H + 9, 11, 1, D);
      p(1, H + 5, 5, 1, slit); p(1, H + 6, 2, 3, hm);
    }
    if (o.plume) { const pl = o.plume, plD = shade(pl, -0.3); p(7, H - 6, 2, 4, pl); p(8, H - 7, 3, 2, pl); p(10, H - 6, 2, 2, plD); p(9, H - 4, 1, 2, plD); }
  }
  if (o.hood) {
    const hd = o.hood, L = shade(hd, 0.28), D = shade(hd, -0.35);
    if (dir === 3) { p(3, H - 2, 10, 1, hd); p(2, H - 1, 12, 12, hd); p(1, H + 1, 14, 9, hd); p(4, H - 1, 4, 2, L); p(1, H + 9, 14, 1, D); p(7, H + 10, 2, 2, D); }
    else if (!side) {
      p(3, H - 2, 10, 1, hd); p(2, H - 1, 12, 4, hd); p(1, H + 1, 2, 10, hd); p(13, H + 1, 2, 10, D);
      p(4, H - 1, 4, 1, L); p(1, H + 1, 1, 6, L); p(3, H + 3, 10, 1, D);
      if (hair) { p(3, H + 4, 2, 2, hair); p(11, H + 4, 2, 2, hairD); }
    } else {
      p(3, H - 2, 9, 1, hd); p(2, H - 1, 11, 4, hd); p(6, H + 3, 8, 8, hd); p(12, H + 3, 2, 8, D); p(3, H - 1, 4, 1, L); p(2, H + 3, 5, 1, D);
      if (hair) p(3, H + 4, 2, 1, hair);
    }
  }
  if (o.hat) { // chapéu de aba larga
    const ht = o.hat, L = shade(ht, 0.3), D = shade(ht, -0.35), band = o.hatBand || D;
    if (!side) {
      p(0, H + 2, 16, 1, ht); p(1, H + 3, 14, 1, D); p(-1, H + 1, 2, 1, ht); p(15, H + 1, 2, 1, ht);
      p(3, H - 3, 10, 5, ht); p(4, H - 4, 8, 1, ht); p(6, H - 4, 4, 1, D); p(4, H - 3, 2, 4, L); p(3, H + 1, 10, 1, band);
    } else {
      p(-1, H + 2, 15, 1, ht); p(0, H + 3, 13, 1, D); p(-2, H + 1, 2, 1, ht);
      p(3, H - 3, 9, 5, ht); p(4, H - 4, 7, 1, ht); p(4, H - 3, 2, 4, L); p(3, H + 1, 9, 1, band);
    }
  }
  if (o.wizard) { // chapéu pontudo
    const wz = o.wizard, L = shade(wz, 0.3), D = shade(wz, -0.35);
    const w0 = side ? 13 : 14;
    p(1, H + 1, w0, 2, wz); p(1, H + 2, w0, 1, D);
    for (let i = 0; i < 6; i++) { const w = 10 - i * 1.6 | 0; p(8 - (w >> 1) + (i > 3 ? i - 3 : 0), H - i, Math.max(1, w), 1, i % 2 ? wz : L); }
    p(11, H - 7, 2, 1, wz); p(13, H - 6, 1, 1, wz);
    if (dir !== 3) { p(6, H - 2, 1, 1, '#f2c440'); p(9, H - 4, 1, 1, '#f2c440'); }
  }
  if (o.bandana) {
    const bd = o.bandana, D = shade(bd, -0.3);
    if (!side) { p(2, H, 12, 3, bd); p(3, H - 1, 10, 1, bd); p(2, H + 2, 12, 1, D); if (dir === 0) { p(5, H + 1, 1, 1, '#f4ecd8'); p(10, H, 1, 1, '#f4ecd8'); } else { p(7, H + 3, 2, 3, bd); } }
    else { p(2, H, 11, 3, bd); p(3, H - 1, 9, 1, bd); p(2, H + 2, 11, 1, D); p(12, H + 2, 3, 2, bd); p(13, H + 4, 2, 2, D); }
  }
  if (o.horns) {
    const hn = '#ece4cc', hD = '#b8ae90', hm = o.horns;
    if (!side) { p(2, H - 2, 12, 5, hm); p(3, H - 3, 10, 1, hm); p(4, H - 2, 3, 1, shade(hm, 0.3)); p(2, H + 2, 12, 1, shade(hm, -0.3)); }
    else { p(2, H - 2, 11, 5, hm); p(3, H - 3, 9, 1, hm); p(2, H + 2, 11, 1, shade(hm, -0.3)); }
    p(0, H - 3, 2, 3, hn); p(-1, H - 5, 2, 2, hn); p(-1, H - 6, 1, 1, hD);
    p(14, H - 3, 2, 3, hD); p(15, H - 5, 2, 2, hn); p(16, H - 6, 1, 1, hD);
  }
  if (o.crown) {
    const g = '#f2c440', gD = '#b8862a';
    p(4, H - 3, 8, 2, g); p(4, H - 4, 1, 1, g); p(7, H - 5, 2, 2, g); p(11, H - 4, 1, 1, g); p(4, H - 2, 8, 1, gD); if (dir === 0) p(7, H - 3, 2, 1, '#e04848');
  }
  if (o.cape && dir === 3) { const cp = o.cape, D = shade(cp, -0.3); p(3, 10 + b, 10, 10 - b, cp); p(5, 12 + b, 1, 7, D); p(10, 12 + b, 1, 7, D); p(3, 19, 10, 1, D); p(4, 10 + b, 3, 1, shade(cp, 0.25)); }

  if (o.weapon && !behind) drawWeapon(p0, o.weapon, dir, o.attack || 0, b, o.lowSword);
}

/* sprite humanoide com cache; key identifica a aparência */
function humanSprite(key, C, o, dir, f, atk = 0, weapon = null) {
  const k = `h:${key}:${dir}:${f}:${atk}:${weapon}`;
  return Spr.get(k, () => {
    if (dir === 2) {
      const L = humanSprite(key, C, o, 1, f, atk, weapon);
      return { c: flipped(L.c), ax: L.c.width - L.ax, ay: L.ay };
    }
    const [c, x] = makeCanvas(HW, HH);
    drawHumanoid(x, dir, f, C, Object.assign({}, o, { attack: atk, weapon }));
    return { c: outlined(c), ax: OX + 8 + 1, ay: OY + FEET_Y + 1 + 1 };
  });
}

/* =========================================================
   MONSTROS no mesmo estilo (olhos grandes, brilho, contorno)
   ========================================================= */
function slimeSprite(col, f) {
  return Spr.get(`slime:${col}:${f}`, () => {
    const [c, x] = makeCanvas(18, 16);
    const lt = shade(col, 0.35), dk = shade(col, -0.35), dk2 = shade(col, -0.55);
    const rx = f === 1 ? 8 : f === 2 ? 6 : 7.2, ry = f === 1 ? 5 : f === 2 ? 7.4 : 6.2;
    const cy = 15 - ry;
    for (let y = 0; y < 16; y++) for (let X = 0; X < 18; X++) {
      const dx = (X + .5 - 9) / rx, dy = (y + .5 - cy) / ry;
      if (dx * dx + dy * dy > 1 || y > 15) continue;
      x.fillStyle = dy > 0.62 ? dk2 : dy > 0.3 ? dk : (dy < -0.3 && dx < 0) ? lt : col;
      x.fillRect(X, y, 1, 1);
    }
    const p = P(x), top = Math.round(cy - ry);
    p(5, top + 2, 3, 1, '#ffffff'); p(4, top + 3, 1, 2, '#ffffff'); p(12, top + 3, 1, 1, lt);
    const ey = Math.round(cy) - 1;
    p(5, ey, 2, 3, '#1a1222'); p(11, ey, 2, 3, '#1a1222'); p(5, ey, 1, 1, '#ffffff'); p(11, ey, 1, 1, '#ffffff');
    p(8, ey + 3, 2, 1, dk2); p(4, ey + 3, 1, 1, shade(col, 0.5)); p(13, ey + 3, 1, 1, shade(col, 0.5));
    return { c: outlined(c), ax: 10, ay: 17 };
  });
}

function wolfSprite(f, dir) {
  return Spr.get(`wolf:${f}:${dir}`, () => {
    if (dir === 2) { const L = wolfSprite(f, 1); return { c: flipped(L.c), ax: L.c.width - L.ax, ay: L.ay }; }
    const [c, x] = makeCanvas(24, 18); const p = P(x);
    const fur = '#8e95a5', furD = '#5c6273', furL = '#c8cdd8', belly = '#e4e6ec', nose = '#2a2430';
    const sw = [0, 1, 0, -1][f % 4];
    // patas
    [[7, -sw, furD], [10, sw, fur], [15, sw, furD], [18, -sw, fur]].forEach(([lx, o, col]) => { p(lx + o, 13, 2, 4, col); p(lx + o, 16, 2, 1, nose); });
    // corpo
    for (let y = 6; y < 15; y++) for (let X = 6; X < 21; X++) {
      const dx = (X + .5 - 13.5) / 7.5, dy = (y + .5 - 10.5) / 4;
      if (dx * dx + dy * dy <= 1) { x.fillStyle = dy > .45 ? belly : dy < -.35 ? furD : fur; x.fillRect(X, y, 1, 1); }
    }
    p(9, 7, 6, 1, furD); p(10, 6, 2, 1, furD);
    // cauda felpuda
    p(19, 6, 3, 3, fur); p(21, 4, 2, 3, fur); p(22, 3, 1, 2, furL); p(20, 8, 2, 1, furD);
    // cabeça grande
    p(1, 3, 9, 8, fur); p(2, 2, 7, 1, fur); p(0, 7, 3, 3, furL); p(0, 7, 1, 1, nose); p(1, 10, 6, 1, belly);
    p(2, 0, 2, 3, fur); p(6, 0, 2, 3, furD); p(2, 1, 1, 1, '#e4b0b0'); p(6, 1, 1, 1, '#e4b0b0');
    p(3, 5, 2, 2, '#1a1222'); p(3, 5, 1, 1, '#f5c542'); p(6, 5, 1, 2, '#1a1222');
    p(1, 9, 3, 1, '#ffffff'); p(8, 4, 1, 4, furD);
    return { c: outlined(c), ax: 13, ay: 18 };
  });
}

function spiderSprite(f) {
  return Spr.get(`spider:${f}`, () => {
    const [c, x] = makeCanvas(24, 18); const p = P(x);
    const body = '#433058', bodyL = '#65497f', bodyD = '#2c1f3a', leg = '#2a1d38';
    const j = f % 2;
    for (let i = 0; i < 4; i++) {
      const y = 6 + i * 2.6 | 0, k = (i + j) % 2;
      p(1 + k, y - 1, 4, 1, leg); p(4, y, 4, 1, leg); p(0 + k, y, 1, 4, leg);
      p(19 - k, y - 1, 4, 1, leg); p(16, y, 4, 1, leg); p(23 - k, y, 1, 4, leg);
    }
    for (let y = 0; y < 18; y++) for (let X = 4; X < 20; X++) {
      const a = ((X + .5 - 12) / 6.2) ** 2 + ((y + .5 - 6) / 5.4) ** 2;
      const h = ((X + .5 - 12) / 4.4) ** 2 + ((y + .5 - 12.5) / 3.8) ** 2;
      if (a <= 1 || h <= 1) {
        const top = a <= 1 && h > 1;
        x.fillStyle = top ? (y < 4 ? bodyL : y > 8 ? bodyD : body) : (y < 12 ? body : bodyD);
        x.fillRect(X, y, 1, 1);
      }
    }
    p(10, 3, 4, 1, '#d23c52'); p(11, 2, 2, 5, '#d23c52'); p(9, 5, 6, 1, '#d23c52');
    // olhos grandes
    p(8, 11, 3, 3, '#1a1222'); p(13, 11, 3, 3, '#1a1222'); p(8, 11, 1, 1, '#ff8a8a'); p(13, 11, 1, 1, '#ff8a8a');
    p(10, 10, 1, 1, '#ff4a4a'); p(13, 10, 1, 1, '#ff4a4a');
    p(10, 15, 1, 2, '#ece4cc'); p(13, 15, 1, 2, '#ece4cc');
    return { c: outlined(c), ax: 13, ay: 18 };
  });
}
