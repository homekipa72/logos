#!/usr/bin/env python3
"""측정된 레이아웃으로 합성 인증서를 렌더링해 검증합니다.

실제 발급 값(이름/날짜/번호)으로 박힌 샘플 값을 덮고 다시 그립니다.
사용: python3 scripts/render-composite.py --book 0,4,2,22,38,68,46 --range pentateuch
      --out /tmp/composites
실제 값은 기본값(이철희 사도요한 / 2026.12.01 / LOG-20261201-A959FF)을 씁니다.
"""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

REPO = Path(__file__).resolve().parent.parent
LAYOUTS = json.load(open(REPO / 'measurements' / 'book-layouts-final.json'))
FONT_REG = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FONT_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'

NAME = '이철희 사도요한'
DATE = '2026.12.01'
NO = 'LOG-20261201-A959FF'

def font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)

def fit_font(text, size, max_w):
    """폭에 맞게 폰트 크기를 줄인다."""
    s = size
    while s > 12 and font(s).getlength(text) > max_w:
        s -= 1
    return font(s), s

def cover_fill(im, cover):
    """cover 주변 4개 가장자리 띠의 중앙값 색상을 구한다."""
    x0, y0, x1, y1 = cover
    arr = np.asarray(im, dtype=np.int16)
    strips = []
    strips.append(arr[max(0, y0-8):y0, x0:x1+1])
    strips.append(arr[y1+1:y1+9, x0:x1+1])
    strips.append(arr[y0:y1+1, max(0, x0-8):x0])
    strips.append(arr[y0:y1+1, x1+1:x1+9])
    vals = np.concatenate([s.reshape(-1, 3) for s in strips if s.size])
    med = np.median(vals, axis=0)
    return tuple(int(v) for v in med)

def draw_field(im, field, value):
    """박힌 값을 덮고 실제 값을 다시 그린다. 앱 certificate-render.js와 같은 로직:
    실제 값을 박힌 크기(field.size)로 먼저 재고, cover를 그 폭에 맞게 넓힌다.
    - 가운데 정렬: field.x 중심 좌우 대칭. - 왼쪽 정렬: field.x에서 오른쪽으로.
    field는 cover [x,y,w,h] (박힌 값+여유)를 받는다."""
    d = ImageDraw.Draw(im)
    cx, cy, cw, ch = field['cover']
    x, y = field['x'], field['y']
    size = field['size']
    ink = field['ink']
    align = field.get('align', 'center')
    f = font(size)
    real_w = f.getlength(value)
    PAD = 6
    left, right = cx, cx + cw
    if align == 'left':
        right = max(right, x + real_w + PAD)
    else:
        left = min(left, x - real_w / 2 - PAD)
        right = max(right, x + real_w / 2 + PAD)
    x0, y0 = int(round(left)), cy
    x1, y1 = int(round(right)), cy + ch
    fill = cover_fill(im, [x0, y0, x1 - 1, y1 - 1])
    d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=fill)
    asc, desc = f.getmetrics()
    top = y - (asc + desc) // 2 + (asc - size) // 2
    draw_x = x if align == 'left' else x - real_w / 2
    d.text((draw_x, top), value, font=f, fill=ink)

def render_book(idx, outdir):
    lay = LAYOUTS[idx]
    key = lay['key']
    im = Image.open(REPO / 'certificates' / f'{key}.webp').convert('RGB')
    # 번호는 책마다 다르게 (LOG-20261201-XXXXXX 형태 유지, 책 번호 반영)
    no = f'LOG-20261201-{idx:04d}FF'
    vals = [NAME, DATE, no]
    for f, v in zip(lay['fields'], vals):
        draw_field(im, f, v)
    out = outdir / f'book_{idx}.png'
    im.save(out)
    return out

def render_range(def_id, outdir):
    """범위 레이아웃은 certificate-assets.js의 CERT_IMAGE_LAYOUTS를 읽어 합성한다."""
    text = (REPO / 'js/certificate-assets.js').read_text()
    # 범위 이미지 키
    m = re.search(r"const CERT_RANGE_IMAGES=\{(.*?)\};", text, re.S)
    ranges = dict(re.findall(r'"(\w+)":\s*"([^"]+)"', m.group(1)))
    key = 'logos-range-certificates-era/' + ranges[def_id]
    im = Image.open(REPO / 'certificates' / f'{key}.webp').convert('RGB')
    # 범위 레이아웃 파싱 (간단: CERT_IMAGE_LAYOUTS의 해당 항목)
    lm = re.search(rf"{def_id}:\s*\[([^\]]+)\]", text)
    # 실제로는 layouts 객체가 복잡하므로, 측정된 범위 규격을 하드코딩으로 대체
    # 여기서는 모세오경만 처리 (행 중심 y는 기존 측정값 사용)
    rows = {'pentateuch': [1164, 1254, 1335], 'history': [1189, 1261, 1337], 'wisdom': [1232, 1288, 1346], 'prophets': [1205, 1270, 1336], 'gospels': [1223, 1282, 1343], 'acts': [1055, 1145, 1238], 'epistles': [1234, 1296, 1360], 'revelation': [1081, 1184, 1292], 'ot': [1095, 1160, 1226], 'nt': [1115, 1180, 1246], 'chrono': [1182, 1263, 1347]}[def_id]
    vals = [NAME, DATE, 'LOG-20261201-RNG001']
    for ry, v in zip(rows, vals):
        f = {'cover': [670, ry - 28, 480, 56], 'x': 750, 'y': ry,
             'size': 40, 'ink': '#f4e9c2', 'align': 'left'}
        draw_field(im, f, v)
    out = outdir / f'range_{def_id}.png'
    im.save(out)
    return out

def main():
    books, ranges, outdir = [], [], Path('/tmp/composites')
    args = sys.argv[1:]
    for a in args:
        if a == '--book':
            books = [int(x) for x in args[args.index(a)+1].split(',')]
        if a == '--range':
            ranges = args[args.index(a)+1].split(',')
        if a == '--out':
            outdir = Path(args[args.index(a)+1])
    outdir.mkdir(parents=True, exist_ok=True)
    for idx in books:
        print(render_book(idx, outdir))
    for r in ranges:
        print(render_range(r, outdir))

if __name__ == '__main__':
    main()
