#!/usr/bin/env python3
"""Measure the baked value boxes of the 11 range certificates.

Range layout is inline ("label : value" on one row). The label is on the left
(x<680) and the value on the right (x>680), so the value is isolated by x.
Values are the larger text; labels are smaller. We group bright pixels in
x>680 by row band and report the three value rows (name/date/number).
Output: measurements/range-layouts.json
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RANGES = {
    'pentateuch': '01-모세오경-빨강', 'history': '02-역사서-초록',
    'wisdom': '03-시서와-지혜서-보라', 'prophets': '04-예언서-파랑',
    'gospels': '05-복음서-머스터드골드', 'acts': '06-사도행전-은백',
    'epistles': '07-서간-은백', 'revelation': '08-요한-묵시록-은백',
    'ot': '09-구약성경-청록', 'nt': '10-신약성경-머스터드골드',
    'chrono': '11-연대기-보라',
}
OUT = os.path.join(BASE, 'measurements', 'range-layouts.json')

def measure(def_id, fname):
    im = np.array(Image.open(os.path.join(BASE, 'certificates',
        'logos-range-certificates-era', fname + '.webp')).convert('RGB')).astype(int)
    gray = im.max(axis=2)
    mask = gray > 100
    # value area: x>680 (right of labels), y 1050-1450, exclude seal x>1150
    sub = mask[1050:1450, 680:1150]
    lab, n = ndimage.label(sub)
    # collect clusters, group into row bands by y-center
    clusters = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < 12:
            continue
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        if x1 - x0 + 1 < 4 or y1 - y0 + 1 < 8:
            continue
        clusters.append((x0 + 680, y0 + 1050, x1 + 680, y1 + 1050))
    # group by y-center (band 30px)
    bands = {}
    for (x0, y0, x1, y1) in clusters:
        cy = (y0 + y1) / 2
        key = round(cy / 30)
        bands.setdefault(key, []).append((x0, y0, x1, y1))
    rows = []
    for k in sorted(bands):
        v = bands[k]
        xs = [b[0] for b in v]; xe = [b[2] for b in v]
        ys = [b[1] for b in v]; ye = [b[3] for b in v]
        rows.append({'y0': min(ys), 'y1': max(ye), 'x0': min(xs), 'x1': max(xe),
                     'n': len(v), 'h': max(ye) - min(ys) + 1, 'w': max(xe) - min(xs) + 1})
    # The three value rows are the ones with the largest height (values are bigger
    # than labels) and that lie in the field area. Take the 3 tallest rows with h>=25.
    cand = [r for r in rows if r['h'] >= 25]
    cand.sort(key=lambda r: -r['h'])
    # keep the top 3 by height, then sort by y
    top = sorted(cand[:3], key=lambda r: r['y0'])
    return top

def main():
    out = {}
    for did, fname in RANGES.items():
        rows = measure(did, fname)
        out[did] = rows
        print(did, [(r['y0'], r['y1'], r['x0'], r['x1']) for r in rows])
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('wrote', OUT)

if __name__ == '__main__':
    main()
