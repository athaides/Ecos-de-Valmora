"""
Importa a ilha feita no Tiled (pacote "mapa_novo") para o jogo.
Uso:  python ferramentas/importar_ilha.py <pasta do pacote mapa_novo>
Gera:
  assets/mapa/ilha_chao.png      chão (água, areia, grama, terra, penhascos e enfeites baixos)
  assets/mapa/ilha_objetos.png   objetos altos (árvores, arbustos, barraca, fogueiras)
  assets/mapa/ilha_anim.png      tiles animados de 32 px
  src/js/02i-ilha-dados.js       colisão, regiões e faixas de profundidade
"""
import re, sys, json, os
from PIL import Image

PACK = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tmx = open(os.path.join(PACK, 'Tiled', 'Tiled_map.tmx'), encoding='utf-8').read()
ts = Image.open(os.path.join(PACK, 'Tileset', 'Tiled.png')).convert('RGBA')
anim = Image.open(os.path.join(PACK, 'Tiled', 'Tiled_animation_32px.png')).convert('RGBA')
COLS, T = 39, 16
W, H = map(int, re.search(r'<map[^>]* width="(\d+)" height="(\d+)"', tmx).groups())
FIRST_ANIM = 1210
layers = {n: [int(v) for v in d.replace('\n', '').split(',') if v.strip()]
          for n, d in re.findall(r'<layer id="\d+" name="([^"]+)"[^>]*>\s*<data encoding="csv">([^<]+)</data>', tmx)}
GROUND = ['Backgraund', 'Sea', 'Grass', 'Earth', 'Earth2']
OBJ = ['Other', 'Other2']

def tile_img(v):
    gid = v & 0x1FFFFFFF
    if gid >= FIRST_ANIM:
        t = gid - FIRST_ANIM
        img = anim.crop(((t % 5) * 32, (t // 5) * 32, (t % 5) * 32 + 32, (t // 5) * 32 + 32))
    else:
        t = gid - 1
        img = ts.crop(((t % COLS) * T, (t // COLS) * T, (t % COLS) * T + T, (t // COLS) * T + T))
    if v & 0x20000000: img = img.transpose(Image.Transpose.TRANSPOSE)
    if v & 0x80000000: img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if v & 0x40000000: img = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    return img

def pos(v):
    gid = v & 0x1FFFFFFF
    if gid >= FIRST_ANIM: return ('A', gid - FIRST_ANIM)
    return ((gid - 1) % COLS, (gid - 1) // COLS)

def put(canvas, v, i):
    img = tile_img(v); x, y = (i % W) * T, (i // W) * T
    canvas.alpha_composite(img, (x, y + T - img.height))   # Tiled ancora tiles grandes no canto de baixo

# ---- classificação dos tiles de objetos ----
def is_tree(c, r): return 15 <= c <= 24 and 23 <= r <= 30
def is_bush(c, r): return 25 <= c <= 29 and 28 <= r <= 30
def is_tent(c, r): return 1 <= c <= 4 and 9 <= r <= 11
def is_rock(c, r): return 5 <= c <= 9 and r == 3
def is_vine(c, r): return c == 9 and 9 <= r <= 12
def tall(p):
    if p[0] == 'A': return p[1] >= 5          # fogueiras animadas
    return is_tree(*p) or is_bush(*p) or is_tent(*p)
FACE = set()
for c in range(27, 31):
    for r in (4, 5, 6, 7, 9, 10, 11): FACE.add((c, r))
for c in range(32, 36):
    for r in (5, 6): FACE.add((c, r))
for c in range(1, 5): FACE.add((c, 24)); FACE.add((c, 29))
STONE_TOP = {(c, r) for c in range(27, 31) for r in (1, 2, 3)} | {(c, r) for c in range(1, 5) for r in (21, 22, 23)}
DIRT_TOP = {(c, r) for c in range(32, 36) for r in (1, 2, 3, 4)} | {(c, r) for c in range(1, 5) for r in (26, 27, 28)}

ground = Image.new('RGBA', (W * T, H * T), (0, 0, 0, 0))
objects = Image.new('RGBA', (W * T, H * T), (0, 0, 0, 0))
for n in GROUND:
    for i, v in enumerate(layers[n]):
        if v: put(ground, v, i)
tall_cell = [False] * (W * H)
anims = []
for n in OBJ:
    for i, v in enumerate(layers[n]):
        if not v: continue
        p = pos(v)
        if p[0] == 'A':
            anims.append([i % W, i // W, p[1]])
            tall_cell[i] = p[1] >= 5
            continue
        if tall(p): put(objects, v, i); tall_cell[i] = True
        else: put(ground, v, i)

# ---- colisão ----
px = ground.load()
solid = [0] * (W * H); region = [6] * (W * H)
for i in range(W * H):
    cx, cy = (i % W) * T, (i // W) * T
    water = dark = 0
    for y in range(cy, cy + T):
        for x in range(cx, cx + T):
            r, g, b, a = px[x, y]
            if a < 20 or (b > r + 40 and b > 140): water += 1
            elif r + g + b < 120: dark += 1
    if water > T * T * 0.5 or dark > T * T * 0.45: solid[i] = 1
    cells = [pos(layers[n][i]) for n in GROUND + OBJ if layers[n][i]]
    if any(c in FACE for c in cells): solid[i] = 1
    if any(c[0] != 'A' and (is_rock(*c) or is_tent(*c)) for c in cells): solid[i] = 1
    if any(c[0] == 'A' and c[1] >= 5 for c in cells): solid[i] = 1
    if any(c[0] != 'A' and is_vine(*c) for c in cells): solid[i] = 0          # trepadeira = escada
    # região
    if any(c in DIRT_TOP for c in cells): region[i] = 9
    elif any(c in STONE_TOP for c in cells): region[i] = 8
    elif layers['Grass'][i] or any(c[0] != 'A' and 11 <= c[0] <= 14 and 27 <= c[1] <= 30 for c in cells): region[i] = 7

# ---- faixas de profundidade (uma por coluna de cada objeto alto) ----
strips = []
seen = [False] * (W * H)
for i in range(W * H):
    if not tall_cell[i] or seen[i]: continue
    stack, comp = [i], []
    seen[i] = True
    while stack:
        k = stack.pop(); comp.append(k)
        x, y = k % W, k // W
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H:
                j = ny * W + nx
                if tall_cell[j] and not seen[j]: seen[j] = True; stack.append(j)
    cols = {}
    for k in comp: cols.setdefault(k % W, []).append(k // W)
    for x, ys in cols.items():
        top, bottom = min(ys), max(ys)
        strips.append([x, top, bottom - top + 1])
        solid[bottom * W + x] = 1                # base de cada coluna (tronco) bloqueia

os.makedirs(os.path.join(ROOT, 'assets', 'mapa'), exist_ok=True)
ground.save(os.path.join(ROOT, 'assets', 'mapa', 'ilha_chao.png'))
objects.save(os.path.join(ROOT, 'assets', 'mapa', 'ilha_objetos.png'))
anim.save(os.path.join(ROOT, 'assets', 'mapa', 'ilha_anim.png'))
rows = lambda arr: [''.join(str(arr[y * W + x]) for x in range(W)) for y in range(H)]
data = {'w': W, 'h': H, 'solid': rows(solid), 'region': rows(region), 'strips': strips, 'anims': anims}
with open(os.path.join(ROOT, 'src', 'js', '02i-ilha-dados.js'), 'w', encoding='utf-8') as f:
    f.write('/* gerado por ferramentas/importar_ilha.py a partir do mapa do Tiled — não editar à mão */\n')
    f.write('const ILHA = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('ilha', W, 'x', H, '| faixas', len(strips), '| animações', len(anims), '| sólidos', sum(solid))
