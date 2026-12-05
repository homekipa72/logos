#!/usr/bin/env python3
"""권별 인증서 이미지 73장의 박힌 값(이름·날짜·인증번호) bbox를 측정합니다.

v7: 행 투영 방식(밝은 픽셀 행 밀도). 확인된 수정 사항:
- 행 검출 x범위 [250,1150): 오른쪽 왁스 인장이 행을 이어붙이는 것을 방지.
- 구절 행 건너뜀: 클러스터가 8개 초과, 또는 y<1120에 x-폭이 넓은 행은 구절.
- 값 3개를 찾으면 중단(인장/푸터가 가짜 값을 만드는 것 방지).
- 라벨→값 쌍: 다음 행이 4px 이상 크고 현재 행 높이가 32 이하.
- 인라인 행: 구분자(: 또는 |)가 있으면 그 오른쪽을 값으로, 없으면 행 안에서
  가장 큰 간격으로 라벨/값을 분리, 그것도 없으면 가장 오른쪽 그룹.
- 3단 행: 간격 40으로 3개 그룹.
- 크기: 측정 높이 / 0.92, 24~48로 제한.
- cover: 값 bbox를 6px 확장한 값 전용 박스.
사용: python3 scripts/measure-book-layouts.py --out /tmp/book-layouts.json
      python3 scripts/measure-book-layouts.py --debug <book_N>
"""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

REPO = Path(__file__).resolve().parent.parent

def book_keys():
    text = (REPO / 'js/certificate-assets.js').read_text()
    m = re.search(r"const CERT_BOOK_IMAGES=\[(.*?)\];", text, re.S)
    return re.findall(r'"([^"]+)"', m.group(1))

def row_bands(gray, y0=1075, y1=1450, thresh=12):
    """(y0,y1) 구간의 텍스트 행 밴드를 (상단,하단) 리스트로 반환."""
    band = gray[y0:y1, 250:1150] > 130
    counts = band.sum(axis=1)
    out, y = [], 0
    while y < len(counts):
        if counts[y] > thresh:
            a = y
            while y < len(counts) and counts[y] > thresh:
                y += 1
            out.append((y0 + a, y0 + y - 1))
        else:
            y += 1
    return [b for b in out if 12 <= (b[1] - b[0] + 1) <= 56]

def clusters(gray, y0, y1, x_lo=250, x_hi=1350):
    """행 구간 안의 x-클러스터 [(x0,x1,own_h)]를 반환. own_h는 클러스터 자체 높이.
    장식 점(own_h<12)과 오른쪽 왁스 인장(x0>=1150)은 제외한다.
    3단 번호 값은 x1020에서 시작하므로 x0>=1150 필터에 걸리지 않는다."""
    full = gray[y0:y1+1, :] > 130
    col = full.any(axis=0)
    xs = np.flatnonzero(col)
    if len(xs) == 0:
        return []
    groups, x0, prev = [], int(xs[0]), int(xs[0])
    for x in xs[1:]:
        x = int(x)
        if x - prev > 6:
            groups.append((x0, prev)); x0 = x
        prev = x
    groups.append((x0, prev))
    out = []
    for (cx0, cx1) in groups:
        w = cx1 - cx0 + 1
        if w < 6:
            continue
        sub = full[:, cx0:cx1+1]
        rows = np.flatnonzero(sub.any(axis=1))
        if len(rows) == 0:
            continue
        own_h = int(rows[-1] - rows[0] + 1)
        if own_h < 12:
            continue
        if cx0 >= 1150:
            continue
        cx = (cx0 + cx1) / 2
        if cx < 280 or cx > 1320:
            continue
        out.append((cx0, cx1, own_h))
    return out

def ink_color(rgb, gray, x0, y0, x1, y1):
    sub_rgb = rgb[y0:y1+1, x0:x1+1]
    sub_g = gray[y0:y1+1, x0:x1+1]
    bright = sub_rgb[sub_g > 150]
    if len(bright) == 0:
        return '#f4e9c2'
    med = np.median(bright, axis=0)
    return '#%02x%02x%02x' % (int(med[0]), int(med[1]), int(med[2]))

def group_by_gap(cl, gap=40):
    """클러스터를 간격으로 묶어 [(x0,x1)] 그룹으로 반환."""
    if not cl:
        return []
    groups = []
    sx0, sx1 = cl[0][0], cl[0][1]
    for (cx0, cx1, _h) in cl[1:]:
        if cx0 - sx1 > gap:
            groups.append((sx0, sx1)); sx0, sx1 = cx0, cx1
        else:
            sx1 = cx1
    groups.append((sx0, sx1))
    return groups

def size_from_h(h):
    return max(24, min(48, round(h / 0.92)))

def make_field(gray, rgb, x0, y0, x1, y1, align='center'):
    """값 bbox에서 필드 규격을 만든다. cover는 bbox+6px(기본값).
    실제 렌더링 시에는 실제 값의 폭에 맞춰 cover를 넓힌다(앱의
    certificate-render.js가 담당). align은 가족에서 정한다."""
    h = y1 - y0 + 1
    cx = (x0 + x1) / 2
    size = size_from_h(h)
    return {
        'cover': [max(0, x0 - 6), max(0, y0 - 6), min(1600, x1 + 6), min(1600, y1 + 6)],
        'x': round(cx), 'y': round((y0 + y1) / 2),
        'size': size, 'ink': ink_color(rgb, gray, x0, y0, x1, y1),
        'align': align,
        '_bbox': [x0, y0, x1, y1],
    }

def measure_one(idx, gray, rgb):
    key = book_keys()[idx]
    bands = row_bands(gray)
    band_info = []
    for (a, b) in bands:
        cl = clusters(gray, a, b)
        band_info.append({'y0': a, 'y1': b, 'h': b - a + 1, 'cl': cl,
                          'x0': min(c[0] for c in cl) if cl else 0,
                          'x1': max(c[1] for c in cl) if cl else 0})
    # 구절 행 건너뜀: 맨 위(y<1120)에 폭이 넓은 행, 또는 긴 문장(클러스터>10, 폭>700)
    rows = []
    for bi in band_info:
        if bi['y0'] < 1120 and (bi['x1'] - bi['x0']) > 600:
            continue
        if len(bi['cl']) > 10 and (bi['x1'] - bi['x0']) > 700:
            continue
        rows.append(bi)
    values = []  # (x0,y0,x1,y1,align) 값 bbox + 정렬
    fam = 'unknown'
    i = 0
    while i < len(rows) and len(values) < 3:
        r = rows[i]
        cl = r['cl']
        if not cl:
            i += 1; continue
        # 라벨 행 -> 값 행 쌍. 다음 행의 그룹 수가 가족을 판별한다.
        # 3그룹=3단, 2그룹=2단(이름 왼쪽·날짜 오른쪽), 1그룹=쌓기.
        if i + 1 < len(rows):
            nxt = rows[i + 1]
            groups = group_by_gap(nxt['cl'], 40)
            if len(groups) >= 3 and (nxt['h'] - r['h']) > 4 and r['h'] <= 32:
                fam = '3col'
                if len(values) > 0:
                    values.clear()
                for (gx0, gx1) in groups[:3]:
                    values.append((gx0, nxt['y0'], gx1, nxt['y1'], 'center'))
                i += 2
                continue
            if len(groups) == 2 and (nxt['h'] - r['h']) > 4 and r['h'] <= 32:
                # 2단: 이름(왼쪽 그룹)과 날짜(오른쪽 그룹)가 같은 행에 있다.
                # 번호는 아래 행에서 인라인으로 찾는다.
                fam = '2col'
                values.append((groups[0][0], nxt['y0'], groups[0][1], nxt['y1'], 'center'))
                values.append((groups[1][0], nxt['y0'], groups[1][1], nxt['y1'], 'center'))
                i += 2
                continue
            if len(groups) == 1 and (nxt['h'] - r['h']) > 4 and r['h'] <= 32:
                fam = 'stacked'
                values.append((groups[0][0], nxt['y0'], groups[0][1], nxt['y1'], 'center'))
                i += 2
                continue
        # 단일 행 처리: 구분자(좁고 짧은 클러스터 — 콜론은 글자보다 짧다)
        sep = None
        max_h = max(c[2] for c in cl) if cl else 0
        for j, (cx0, cx1, oh) in enumerate(cl):
            if (cx1 - cx0 + 1) <= 18 and oh < 0.75 * max_h and j > 0 and j < len(cl) - 1:
                sep = j; break
        if sep is not None:
            fam = 'inline' if fam == 'unknown' else fam
            right = [c for c in cl[sep + 1:] if c[0] < 1100]
            if right:
                values.append((right[0][0], r['y0'], right[-1][1], r['y1'], 'left'))
            i += 1; continue
        # 가장 큰 간격으로 분리
        groups = group_by_gap(cl, 40)
        if len(groups) >= 2:
            best, bestg = 0, -1
            for gi in range(len(groups)-1):
                g = groups[gi+1][0] - groups[gi][1]
                if g > bestg:
                    bestg, best = g, gi
            if bestg >= 10:
                fam = 'inline' if fam == 'unknown' else fam
                gx0, gx1 = groups[best+1]
                values.append((gx0, r['y0'], gx1, r['y1'], 'left'))
                i += 1; continue
        # 단일 그룹 행: 높이가 22 이상이면 값 행.
        # 짧고 좁은 행은 라벨 행이라 건너뛴다.
        if len(groups) == 1 and r['h'] >= 22:
            fam = fam if fam != 'unknown' else 'stacked'
            values.append((groups[0][0], r['y0'], groups[0][1], r['y1'], 'center'))
            i += 1; continue
        # 단일 그룹이지만 클러스터가 여러 개면 내부 최대 간격으로 분리
        # (라벨+값이 한 그룹으로 붙은 경우 — 간격이 25 이상이면 오른쪽이 값)
        if len(groups) == 1 and len(cl) >= 4:
            gaps = [(cl[k+1][0] - cl[k][1], k) for k in range(len(cl)-1)]
            g, k = max(gaps)
            if g >= 25:
                fam = 'inline' if fam == 'unknown' else fam
                values.append((cl[k+1][0], r['y0'], cl[-1][1], r['y1'], 'left'))
                i += 1; continue
        # 짧고 좁은 행은 라벨 행이라 건너뛴다
        if r['h'] <= 20 and (r['x1'] - r['x0']) < 300:
            i += 1; continue
        i += 1
    # 행 간격 예측 폴백: 값이 2개만 나왔으면 세 번째 행의 y를 간격으로 예측해 추출
    if len(values) == 2:
        y0c = (values[0][1] + values[0][3]) / 2
        y1c = (values[1][1] + values[1][3]) / 2
        spacing = y1c - y0c
        h = ((values[0][3] - values[0][1]) + (values[1][3] - values[1][1])) / 2
        pred_c = y1c + spacing
        py0, py1 = int(pred_c - h / 2 - 4), int(pred_c + h / 2 + 4)
        if 1050 <= py0 and py1 <= 1460:
            cl = clusters(gray, py0, py1)
            if len(cl) >= 2:
                # 구분자 또는 최대 간격으로 값 분리
                max_h = max(c[2] for c in cl)
                sep = None
                for j, (cx0, cx1, oh) in enumerate(cl):
                    if (cx1 - cx0 + 1) <= 18 and oh < 0.75 * max_h and 0 < j < len(cl) - 1:
                        sep = j; break
                if sep is not None:
                    right = [c for c in cl[sep + 1:] if c[0] < 1100]
                    if right:
                        values.append((right[0][0], py0, right[-1][1], py1, 'left'))
                else:
                    groups = group_by_gap(cl, 40)
                    if len(groups) >= 2:
                        best, bestg = 0, -1
                        for gi in range(len(groups) - 1):
                            g = groups[gi + 1][0] - groups[gi][1]
                            if g > bestg:
                                bestg, best = g, gi
                        if bestg >= 10:
                            gx0, gx1 = groups[best + 1]
                            values.append((gx0, py0, gx1, py1, 'left'))
                    elif len(cl) >= 4:
                        gaps = [(cl[k + 1][0] - cl[k][1], k) for k in range(len(cl) - 1)]
                        g, k = max(gaps)
                        if g >= 25:
                            values.append((cl[k + 1][0], py0, cl[-1][1], py1, 'left'))
    ok = len(values) == 3
    fields = []
    for (x0, y0, x1, y1, al) in values:
        fields.append(make_field(gray, rgb, x0, y0, x1, y1, al))
    return {'book': idx, 'key': key, 'family': fam, 'ok': ok,
            'fields': fields, 'rows': [(r['y0'], r['y1'], len(r['cl'])) for r in rows]}

def main():
    out = None
    debug_idx = None
    args = sys.argv[1:]
    for a in args:
        if a == '--out':
            out = args[args.index(a)+1]
        if a == '--debug':
            debug_idx = int(args[args.index(a)+1])
    keys = book_keys()
    results = []
    for idx, key in enumerate(keys):
        im = Image.open(REPO / 'certificates' / f'{key}.webp').convert('RGB')
        gray = np.asarray(im.convert('L'), dtype=np.uint8)
        rgb = np.asarray(im, dtype=np.int16)
        res = measure_one(idx, gray, rgb)
        results.append(res)
        if debug_idx is not None and idx == debug_idx:
            im2 = im.copy()
            d = ImageDraw.Draw(im2)
            for f in res['fields']:
                c = f['cover']
                d.rectangle(c, outline=(0, 255, 0), width=4)
            im2.crop((0, 1000, 1600, 1500)).save(f'/tmp/debug-book{idx}.png')
            print(json.dumps(res, indent=1, ensure_ascii=False))
    ok = sum(1 for r in results if r['ok'])
    fams = {}
    for r in results:
        fams[r['family']] = fams.get(r['family'], 0) + 1
    print(f"OK: {ok} /{len(results)}")
    print("families:", fams)
    flags = [r for r in results if not r['ok']]
    print(f"flags ({len(flags)}):")
    for r in flags[:25]:
        print(f"   {r['key']} (book_{r['book']}): 값 {len(r['fields'])}개, 가족 {r['family']}, 행 {r['rows']}")
    if out:
        with open(out, 'w') as fh:
            json.dump(results, fh, ensure_ascii=False, indent=1)
        print("wrote", out)

if __name__ == '__main__':
    main()
