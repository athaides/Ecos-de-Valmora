// Junta os módulos de src/ em um único arquivo jogável: index.html
// Uso: node build.js
const fs = require('fs');
const path = require('path');
const src = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');

// imagens da pasta assets/ entram no jogo como data URI (funciona offline e no link)
const assetsDir = path.join(__dirname, 'assets');
const assets = {};
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (f.toLowerCase().endsWith('.png')) assets[path.relative(assetsDir, full).split(path.sep).join('/')] = 'data:image/png;base64,' + fs.readFileSync(full).toString('base64');
  }
})(assetsDir);
const assetsJs = 'const ASSET_URLS = ' + JSON.stringify(assets) + ';';

const order = ['01-core.js', '00-loader.js', '02-sprites.js', '02b-flora.js', '02c-chars.js', '02d-hero-sheet.js', '02e-sheets.js', '02f-scenery-anchors.js', '02g-scenery.js', '02h-ui-assets.js', '02i-ilha-dados.js', '02j-ilha.js', '02k-mercadores.js', '02l-moradores.js','02m-vila-dados.js','02n-vila.js','02o-leste-arte.js', '02t-texturas.js', '03-map.js','03b-leste.js', '03c-bosque.js', '03d-casas.js', '04-data.js', '05-logic.js', '05b-escavacao.js', '06-render.js', '07-ui.js', '07b-creator.js', 'net.js', '08-game.js'];
const js = assetsJs + '\n' + order.map(f => `/* ==== ${f} ==== */\n` + src('js/' + f)).join('\n');
const body = src('template.html')
  .replace('/*@@CSS@@*/', () => src('style.css'))
  .replace('/*@@JS@@*/', () => js);

const head = '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n';
fs.writeFileSync(path.join(__dirname, 'index.html'), head + body);
// versão sem cabeçalho, usada para publicar como Artifact
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'ecos-de-valmora.html'), body);
console.log('index.html gerado (' + Math.round((head + body).length / 1024) + ' KB)');
