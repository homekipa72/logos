#!/usr/bin/env python3
"""Re-measure the three value-row centers for the 11 range certificates.

The range value rows (name/date/number) are the tall text rows in the value
area (x 680-1150, y 1100-1400). Labels are shorter. The footer is below y1400.
We find connected bright-pixel clusters, group them into rows, and pick the
three rows with the largest height (values are 28-55px tall, labels 15-25px).
Output: measurements/range-rows.json  {defId: [cy_name, cy_date, cy_no]}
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
OUT = os.path.join(BASE, 'measurements', 'range-rows.json')

def measure(def_id, fname):
    im = np.array(Image.open(os.path.join(BASE, 'certificates',
        'logos-range-certificates-era', fname + '.webp')).convert('RGB')).astype(int)
    gray = im.max(axis=2)
    mask = gray > 100
    # value area only: x 680-1150 (right of labels, left of seal), y 1100-1400
    sub = mask[1100:1400, 680:1150]
    lab, n = ndimage.label(sub)
    clusters = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < 12:
            continue
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        if x1 - x0 + 1 < 4 or y1 - y0 + 1 < 8:
            continue
        clusters.append((x0 + 680, y0 + 1100, x1 + 680, y1 + 1100))
    # group into rows by y-center (band 40px)
    bands = {}
    for (x0, y0, x1, y1) in clusters:
        cy = (y0 + y1) / 2
        key = round(cy / 40)
        bands.setdefault(key, []).append((x0, y0, x1, y1))
    rows = []
    for k in sorted(bands):
        v = bands[k]
        ys = [b[1] for b in v]; ye = [b[3] for b in v]
        xs = [b[0] for b in v]; xe = [b[2] for b in v]
        rows.append({'y0': int(min(ys)), 'y1': int(max(ye)),
                     'x0': int(min(xs)), 'x1': int(max(xe)),
                     'h': int(max(ye) - min(ys) + 1), 'n': len(v)})
    # value rows: height >= 28 (values are tall), sorted by y; take the first 3
    vals = [r for r in rows if r['h'] >= 28]
    vals.sort(key=lambda r: r['y0'])
    return vals[:3], rows

def main():
    out = {}
    for did, fname in RANGES.items():
        vals, rows = measure(did, fname)
        cys = [ (r['y0'] + r['y1']) // 2 for r in vals ]
        out[did] = cys
        print(did, 'value rows:', [(r['y0'], r['y1'], r['x0'], r['x1'], r['h']) for r in vals])
        print('   all rows:', [(r['y0'], r['y1'], r['h']) for r in rows])
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('wrote', OUT)

if __name__ == '__main__':
    main()
