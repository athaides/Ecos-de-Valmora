"""
Troca os ícones dos itens pelos do pacote "items" (16x16).
Uso: python ferramentas/importar_icones.py <pasta do items.zip> <pasta do items_outdated.zip>
Grava assets/icones/<id do item>.png. Depois rode: node build.js
Para trocar um ícone, mude o número na tabela ICONES (aN = itemN.png, bN = item_outdatedN.png).
"""
import sys, os, colorsys
from PIL import Image
A, B = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'icones')
ICONES = {
  # armas
  'espada_curta': 'a7', 'espada_ferro': 'a4', 'espada_rubra': 'a3', 'espada_cristal': 'a6',
  'cajado_aprendiz': 'a141', 'arco_cacador': 'a147',
  # equipamentos
  'armadura_couro': 'a221', 'armadura_ferro': 'a224', 'capacete_couro': 'a201', 'capacete_ferro': 'a297',
  'elmo_guardiao': 'a301', 'botas_couro': 'a261', 'escudo_madeira': 'a199', 'escudo_real': 'a200',
  'anel_safira': 'b97', 'amuleto_rubi': 'a870',
  # consumíveis
  'maca': 'a322', 'pocao': ('a903', 355), 'pocao_media': ('a903', 212), 'pocao_grande': 'a938', 'pergaminho': 'a640',
  # materiais
  'minerio_cobre': 'a578', 'minerio_ferro': 'a583', 'tabua': 'a993', 'lingote_prata': 'a566', 'lingote_ouro': 'a567',
  'safira': 'a549', 'cristal': 'a557', 'gosma': 'a1122', 'erva': 'a996', 'pele_lobo': 'a670',
  'presa_goblin': 'a1185', 'seda_aranha': 'a1244', 'osso': 'a1164',
  # itens das terras do leste
  'espada_aurea': 'a12', 'lamina_gelida': 'a19', 'armadura_real': 'a225', 'capacete_real': 'a204', 'botas_ferro': 'a264',
  'escudo_rubro': 'a198', 'anel_gelo': 'a894', 'pocao_suprema': 'a902', 'lodo_toxico': 'a1125', 'chifre_orc': 'a1182',
  'gelo_eterno': 'a560', 'rubi_bruto': 'a536',
  # botões da barra
  '_sword': 'a7', '_bag': 'a674', '_scroll': 'a640', '_gear': 'a769',
}
def src(code):
    n = code[1:]
    return os.path.join(A, f'item{n}.png') if code[0] == 'a' else os.path.join(B, f'item_outdated{n}.png')
def recolor(im, hue):   # troca o líquido roxo da poção por outra cor
    im = im.convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if s > 0.25 and (h > 0.70 or h < 0.02):
                r2, g2, b2 = colorsys.hsv_to_rgb(hue / 360, s, v); px[x, y] = (int(r2 * 255), int(g2 * 255), int(b2 * 255), a)
    return im
for item, code in ICONES.items():
    hue = None
    if isinstance(code, tuple): code, hue = code
    im = Image.open(src(code)).convert('RGBA')
    if hue is not None: im = recolor(im, hue)
    im.save(os.path.join(OUT, item + '.png'))
print(len(ICONES), 'ícones gravados em', OUT)
