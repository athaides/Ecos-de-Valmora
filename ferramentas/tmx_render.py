"""Desenha um mapa do Tiled (.tmx, CSV) camada por camada. Suporta tilesets embutidos ou .tsx,
tiles virados (flip) e tiles maiores que a grade. Uso: from tmx_render import load_map"""
import re, os
from PIL import Image

def _tileset(base, attrs, body):
    src = re.search(r'source="([^"]+)"', attrs)
    if src:
        path = os.path.join(base, src.group(1)); txt = open(path, encoding='utf-8').read(); base2 = os.path.dirname(path)
    else:
        txt = "<tileset " + attrs + ">" + body; base2 = base
    tw = int(re.search(r'tilewidth="(\d+)"', txt).group(1)); th = int(re.search(r'tileheight="(\d+)"', txt).group(1))
    m = re.search(r'<image [^>]*source="([^"]+)"', txt)
    img = Image.open(os.path.join(base2, m.group(1))).convert('RGBA') if m else None
    cols = int(re.search(r'columns="(\d+)"', txt).group(1)) if re.search(r'columns="(\d+)"', txt) else (img.width // tw if img else 1)
    # tiles com imagem própria (coleção de imagens)
    singles = {}
    for tid, isrc in re.findall(r'<tile id="(\d+)"[^>]*>\s*<image [^>]*source="([^"]+)"', txt):
        singles[int(tid)] = Image.open(os.path.join(base2, isrc)).convert('RGBA')
    anims = {}
    for tid, body2 in re.findall(r'<tile id="(\d+)"[^>]*>(.*?)</tile>', txt, re.S):
        fr = re.findall(r'<frame tileid="(\d+)" duration="(\d+)"', body2)
        if fr: anims[int(tid)] = [(int(a), int(b)) for a, b in fr]
    return {'tw': tw, 'th': th, 'img': img, 'cols': cols, 'singles': singles, 'anims': anims}

def load_map(path):
    base = os.path.dirname(path); tmx = open(path, encoding='utf-8').read()
    W, H, TW, TH = map(int, re.search(r'<map[^>]* width="(\d+)" height="(\d+)" tilewidth="(\d+)" tileheight="(\d+)"', tmx).groups())
    sets = []
    for m in re.finditer(r'<tileset ([^>]*?)(/>|>(.*?)</tileset>)', tmx, re.S):
        attrs = m.group(1); fg = int(re.search(r'firstgid="(\d+)"', attrs).group(1))
        name = re.search(r'name="([^"]+)"', attrs + (m.group(3) or ''))
        ts = _tileset(base, attrs, m.group(3) or ''); ts['first'] = fg; ts['name'] = name.group(1) if name else ''
        sets.append(ts)
    sets.sort(key=lambda s: s['first'])
    # camadas: mapas normais (CSV direto) ou infinitos (pedaços <chunk>); guardadas como {(x, y): gid}
    layers = []
    for m in re.finditer(r'<layer [^>]*name="([^"]+)"[^>]*>(.*?)</layer>', tmx, re.S):
        name, body = m.group(1), m.group(2); cells = {}
        chunks = re.findall(r'<chunk x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)">([^<]+)</chunk>', body)
        if chunks:
            for cx, cy, cw, ch, data in chunks:
                vals = [int(v) for v in data.replace('\n', '').split(',') if v.strip()]
                for i, v in enumerate(vals):
                    if v: cells[(int(cx) + i % int(cw), int(cy) + i // int(cw))] = v
        else:
            d = re.search(r'<data encoding="csv">([^<]+)</data>', body)
            if d:
                vals = [int(v) for v in d.group(1).replace('\n', '').split(',') if v.strip()]
                for i, v in enumerate(vals):
                    if v: cells[(i % W, i // W)] = v
        layers.append((name, cells))
    allc = [k for _, c in layers for k in c]
    x0 = min(k[0] for k in allc); y0 = min(k[1] for k in allc); x1 = max(k[0] for k in allc) + 1; y1 = max(k[1] for k in allc) + 1
    return {'W': x1 - x0, 'H': y1 - y0, 'X0': x0, 'Y0': y0, 'TW': TW, 'TH': TH, 'sets': sets, 'layers': layers}

def tile(mp, v, frame0=True):
    gid = v & 0x1FFFFFFF
    ts = [s for s in mp['sets'] if s['first'] <= gid][-1]; lid = gid - ts['first']
    if frame0 and lid in ts['anims']: lid = ts['anims'][lid][0][0]
    if lid in ts['singles']: img = ts['singles'][lid]
    else:
        c, r = lid % ts['cols'], lid // ts['cols']
        img = ts['img'].crop((c * ts['tw'], r * ts['th'], (c + 1) * ts['tw'], (r + 1) * ts['th']))
    if v & 0x20000000: img = img.transpose(Image.Transpose.TRANSPOSE)
    if v & 0x80000000: img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if v & 0x40000000: img = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    return img, ts

def render(mp, names=None, skip=()):
    out = Image.new('RGBA', (mp['W'] * mp['TW'], mp['H'] * mp['TH']), (0, 0, 0, 0))
    for name, data in mp['layers']:
        if (names and name not in names) or name in skip: continue
        for (cx, cy), v in data.items():
            img, _ = tile(mp, v)
            x, y = (cx - mp['X0']) * mp['TW'], (cy - mp['Y0']) * mp['TH']
            out.alpha_composite(img, (x, y + mp['TH'] - img.height))
    return out
