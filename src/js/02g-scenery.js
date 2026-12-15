/* =========================================================
   02g-scenery.js — árvores, arbustos, pedras e cristais em imagem
   (pacotes CraftPix em assets/cenario/). As posições e colisões do
   mapa continuam as mesmas; só a aparência troca. Se uma imagem
   faltar, o objeto volta a ser desenhado em código.
   ========================================================= */
const Scenery = {
  imgs: {},
  load() {
    const urls = typeof ASSET_URLS !== 'undefined' ? ASSET_URLS : {};
    for (const name of Object.keys(SCENERY_ANCHORS)) {
      const url = urls[`cenario/${name}.png`]; if (!url) continue;
      const img = new Image(), a = SCENERY_ANCHORS[name];
      const e = this.imgs[name] = { c: img, ax: a[0], ay: a[1], h: a[2], w: a[3], ok: false };
      img.onload = () => { e.ok = true; };
      img.src = url;
    }
  },
  get(name) { const e = this.imgs[name]; return e && e.ok ? e : null; },
};

/* listas por tipo de lugar; a escolha é fixa para cada posição do mapa */
const SCENERY_SETS = {
  // árvores: [pequenas, médias, grandes] — o tamanho depende de quantas árvores há em volta
  floresta: [['Tree3', 'Moss_tree3'], ['Tree2', 'Moss_tree2', 'Christmas_tree2'], ['Tree1', 'Moss_tree1', 'Christmas_tree1']],
  arredores: [['Fruit_tree3', 'Flower_tree3', 'Tree3'], ['Fruit_tree2', 'Flower_tree2', 'Tree2'], ['Tree1', 'Fruit_tree2']],
  campos: [['Autumn_tree3', 'Tree3'], ['Autumn_tree2', 'Tree2'], ['Autumn_tree1']],
  pinheiro: [['Moss_tree3', 'Tree3'], ['Christmas_tree2'], ['Christmas_tree1']],
  seca: [['Burned_tree3'], ['Burned_tree2', 'Burned_tree3'], ['Burned_tree1', 'Burned_tree2']],
  graveto: ['Broken_tree1', 'Broken_tree2'],
  toco: ['Broken_tree3', 'Broken_tree5'],
  tronco: ['Broken_tree4', 'Broken_tree7'],
  arbusto: ['Bush_simple1_2', 'Bush_simple2_2', 'Bush_red_flowers2', 'Bush_pink_flowers2', 'Bush_blue_flowers2', 'Fern1_2', 'Fern2_2', 'Bush_simple1_2'],
  arbusto_campo: ['Autumn_bush2', 'Bush_orange_flowers2', 'Bush_simple2_2', 'Autumn_bush2'],
  pedra: ['Rock1_4', 'Rock2_4', 'Rock4_4', 'Rock6_4', 'Rock1_4', 'Rock4_4', 'Rock2_3', 'Rock4_3'],
  pedra_ruina: ['Rock5_4', 'Rock3_4', 'Rock5_4', 'Rock3_3', 'Rock5_3'],
  rochedo: ['Rock4_2', 'Rock2_2', 'Rock6_2'],
  mata: [['Moss_tree3', 'Tree3', 'Christmas_tree3'], ['Moss_tree2', 'Christmas_tree2', 'Moss_tree2'], ['Moss_tree1', 'Christmas_tree1', 'Moss_tree1']],
  neve: [['Snow_tree3', 'Snow_christmass_tree3'], ['Snow_tree2', 'Snow_christmass_tree2'], ['Snow_tree1', 'Snow_christmass_tree1']],
  arbusto_neve: ['Snow_bush1', 'Snow_bush2', 'Snow_bush3'],
  pedra_neve: ['Rokc3_snow2', 'Rokc3_snow3', 'Rokc3_snow4'],
  cacto: ['Cactus1_1', 'Cactus1_2', 'Cactus2_1', 'Cactus2_2', 'Cactus1_3', 'Cactus2_3'],
};
function pickScenery(set, d, salt = 0) {
  let list = SCENERY_SETS[set];
  if (Array.isArray(list[0])) list = list[treeSize(d)];
  return list[Math.floor(hash2(d.x | 0, d.y | 0, 91 + salt) * list.length) % list.length];
}
/* 0 pequena, 1 média, 2 grande: conta os tiles bloqueados num raio de 2 */
function treeSize(d) {
  const tx = Math.floor(d.x / T), ty = Math.floor((d.y - 1) / T);
  let n = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && isSolidTile(tx + dx, ty + dy)) n++;
  return n >= 8 ? 0 : n >= 4 ? 1 : 2;
}
const DRY_FLORA = { barePole: 'seca', bareFork: 'seca', bareBig: 'seca', twisted: 'seca', deadShrub: 'seca', sticks: 'graveto', stump: 'toco', log: 'tronco' };

/* devolve a imagem do pacote para um objeto do mapa (ou null) */
function sceneryFor(d) {
  if (d._sc !== undefined) return d._sc && Scenery.get(d._sc);
  let name = null;
  const reg = regionAt(d.x, d.y - 4);
  switch (d.kind) {
    case 'flora':
      if (DRY_FLORA[d.v]) name = pickScenery(DRY_FLORA[d.v], d);
      else name = pickScenery(d.pal === 2 ? 'campos' : d.pal === 1 ? 'arredores' : d.pal === 4 ? 'mata' : d.pal === 5 ? 'neve' : 'floresta', d);
      break;
    case 'pine': name = pickScenery('pinheiro', d); break;
    case 'oak': name = pickScenery(reg === 3 ? 'campos' : 'floresta', d); break;
    case 'deadtree': name = pickScenery('seca', d); break;
    case 'bush': name = pickScenery(d.neve ? 'arbusto_neve' : reg === 3 ? 'arbusto_campo' : 'arbusto', d); break;
    case 'cacto': name = SCENERY_SETS.cacto[(d.v || 0) % 6]; break;
    case 'stone': case 'rock': name = pickScenery(d.neve ? 'pedra_neve' : d.v === 8 ? 'rochedo' : reg === 5 ? 'pedra_ruina' : 'pedra', d); break;
    case 'crystal': name = ['Blue_crystal2', 'Violet_crystal2', 'Red_crystal2', 'White_crystal2', 'Green_crystal2'][d.v || 0]; break;
  }
  const img = name && Scenery.get(name);
  if (img) d._sc = name;          // guarda a escolha só quando a imagem já carregou
  return img;
}
