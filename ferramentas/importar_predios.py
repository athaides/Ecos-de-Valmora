"""
Importa os prédios das cenas do Tiled para a vila.
Uso: python ferramentas/importar_predios.py <pasta com centro_da_vila, casa_e_mapa e substituir_casa_de_venda_da_vila>
Gera assets/vila/*.png e src/js/02m-vila-dados.js (colisão e posição de cada parte).
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tmx_render import load_map, render
from PIL import Image

PK = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'vila'); os.makedirs(OUT, exist_ok=True)
T = 16
PREDIOS = {
  # nome: (mapa, camadas do prédio (uma imagem), camadas em pedaços (cerca, caixotes), camadas de chão, recorte pela camada)
  'ferraria': ('substituir_casa_de_venda_da_vila/Tiled_files/Exterior.tmx',
               ['Tent_shadow', 'Supplies', 'Tent', 'Sign', 'Walls', 'Windows_top', 'Roof', 'stovepipe', 'Roof_detail', 'Barrel', 'cart'], [], [], None),
  'guilda':   ('centro_da_vila/Tiled_files/Exterior.tmx', ['House', 'Flags', 'Roof', 'Sign'], [], [], None),
  'casa':     ('casa_e_mapa/Tiled_files/Exterior.tmx', ['House_wall', 'windows1', 'windows2', 'House_roof'], ['Objects3'], ['Plates'], 'margem'),
}
def bbox_tiles(img):
    b = img.getbbox(); return (b[0] // T, b[1] // T, (b[2] + T - 1) // T, (b[3] + T - 1) // T)
def coverage(img, tx, ty):
    a = img.getchannel('A').crop((tx * T, ty * T, tx * T + T, ty * T + T))
    return sum(1 for v in a.getdata() if v > 40) / (T * T)

data = {}
for nome, (path, main_l, piece_l, ground_l, crop_l) in PREDIOS.items():
    mp = load_map(os.path.join(PK, path))
    main = render(mp, main_l)
    pieces = render(mp, piece_l) if piece_l else None
    ground = render(mp, ground_l) if ground_l else None
    x0, y0, x1, y1 = bbox_tiles(main)
    if crop_l == 'margem':  # um tile de folga dos lados e dois na frente (piso e caixotes)
        x0, x1, y1 = x0 - 1, x1 + 1, y1 + 2
    box = (x0 * T, y0 * T, x1 * T, y1 * T); W, H = x1 - x0, y1 - y0
    main_c = main.crop(box); main_c.save(os.path.join(OUT, f'{nome}.png'))
    mb = main_c.getbbox()
    solid = [[0] * W for _ in range(H)]
    for ty in range(H):
        for tx in range(W):
            if coverage(main_c, tx, ty) > 0.3: solid[ty][tx] = 1
    entry = {'w': W, 'h': H, 'base': mb[3], 'pecas': []}
    if pieces:
        pc = pieces.crop(box); pc.save(os.path.join(OUT, f'{nome}_pecas.png'))
        for ty in range(H):
            for tx in range(W):
                cv = coverage(pc, tx, ty)
                if cv > 0.02: entry['pecas'].append([tx, ty])
                if cv > 0.15: solid[ty][tx] = 1
    if ground:
        ground.crop(box).save(os.path.join(OUT, f'{nome}_chao.png')); entry['chao'] = True
    entry['solid'] = [''.join(map(str, r)) for r in solid]
    data[nome] = entry
    print(nome, W, 'x', H, 'tiles | base', mb[3], '| pedaços', len(entry['pecas']))
    for r in entry['solid']: print('   ', r.replace('0', '.').replace('1', '#'))
with open(os.path.join(ROOT, 'src', 'js', '02m-vila-dados.js'), 'w', encoding='utf-8') as f:
    f.write('/* gerado por ferramentas/importar_predios.py — não editar à mão */\nconst VILA_PREDIOS = ' + json.dumps(data, separators=(',', ':')) + ';\n')
