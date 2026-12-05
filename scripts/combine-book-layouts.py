#!/usr/bin/env python3
"""Combine template-matching (TM) + cluster (CL) layouts into final per-book layouts.

Strategy (from verification):
- TM finds the baked VALUE text only (name/date/number) with a confidence score.
  Its horizontal box (x, w) and size are precise (Hangul width ratio 0.98-1.00).
- CL finds bright-pixel row bands; its vertical box (y, h) is the row's real extent.
  For inline layouts CL's x-range includes the label, so only y/h are used from CL.
- Combine: horizontal from TM, vertical from the CL row whose center-y is closest.
- If TM score is low (<0.5) or no TM field, fall back to CL's box (value-only for
  stacked/3col/2col; for inline, CL's box is the whole row -- still usable as a
  cover since the label sits at the row's left and the value at the right; the
  render-time widening uses the real value's width anyway).
- Alignment: stacked/3col/2col values are centered; inline values are left-aligned
  (value sits to the right of its label).
- Output: book-layouts-final.json with fields {kind, cover, x, y, align, size, ink, maxW}
  where cover=[x,y,w,h] is the baked value box expanded by ~6px, x/y is the anchor
  (center for center-align, left edge for left-align), and maxW is the baked width + 12.
"""
import json, sys, os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TM_PATH = os.path.join(BASE, 'measurements', 'book-layouts-tm.json')
CL_PATH = os.path.join(BASE, 'measurements', 'book-layouts-cluster.json')
OUT_PATH = os.path.join(BASE, 'measurements', 'book-layouts-final.json')

TM_MIN_SCORE = 0.5    # below this, TM is not trusted; use CL (0.5-0.65 matches are kept when
                      # they are the only source, but flagged for visual verification)
PAD_X = 12             # cover horizontal expansion (glyph edges are dimmer than the detection threshold)
PAD_Y = 6              # cover vertical expansion (keep small so stacked labels above are not clipped)

# Manual overrides for books the automatic measurement could not handle.
# book_12 (역대기 상권): white-box 3-column layout, dark purple text on white boxes.
#   Values measured by dark-text detection inside the white boxes.
# book_34 (호세아서): split layout (name left + date right, number centered below),
#   bright blue text. Values measured by bright-pixel detection in each column.
MANUAL = {
    7: {'family': 'inline', 'ink': None, 'fields': [
        # 룻기: 인라인형(라벨 왼쪽·값 오른쪽). TM이 날짜를 이름 행에 잘못 찾고 CL이 구절 행을 이름으로 착각.
        # 값은 왼쪽 정렬(라벨을 덮지 않게). ink는 필드별로 다름(연한 초록 계열).
        {'kind': 'name', 'x': 731, 'y': 1221, 'w': 115, 'h': 34, 'size': 37, 'align': 'left', 'ink': '#b0daae'},
        {'kind': 'date', 'x': 731, 'y': 1281, 'w': 198, 'h': 32, 'size': 35, 'align': 'left', 'ink': '#b2dab1'},
        {'kind': 'no',   'x': 731, 'y': 1340, 'w': 325, 'h': 32, 'size': 35, 'align': 'left', 'ink': '#bae3b5'},
    ]},
    12: {'family': '3col', 'ink': '#320e62', 'fields': [
        {'kind': 'name', 'x': 360, 'y': 1245, 'w': 99,  'h': 33, 'size': 36},
        {'kind': 'date', 'x': 697, 'y': 1247, 'w': 191, 'h': 28, 'size': 30},
        {'kind': 'no',   'x': 1017, 'y': 1246, 'w': 322, 'h': 29, 'size': 32},
    ]},
    26: {'family': 'split', 'ink': None, 'fields': [
        # 지혜서: 이름 가운데 위, 날짜 왼쪽·번호 오른쪽 아래 1행. TM이 이름·날짜를 같은 행에 잘못 찾음.
        {'kind': 'name', 'x': 792, 'y': 1197, 'w': 214, 'h': 36, 'size': 39, 'ink': '#d8d0ad'},
        {'kind': 'date', 'x': 546, 'y': 1275, 'w': 161, 'h': 28, 'size': 30, 'ink': '#ded1a8'},
        {'kind': 'no',   'x': 973, 'y': 1275, 'w': 286, 'h': 28, 'size': 30, 'ink': '#dfd4a9'},
    ]},
    28: {'family': 'stacked', 'ink': None, 'fields': [
        # 이사야서: 가운데 쌓기형. CL이 이름·날짜 행을 한 행으로 착각(한 행씩 밀림). TM 위치가 정확.
        {'kind': 'name', 'x': 758, 'y': 1193, 'w': 245, 'h': 35, 'size': 38, 'ink': '#e8f1fc'},
        {'kind': 'date', 'x': 794, 'y': 1257, 'w': 168, 'h': 27, 'size': 30, 'ink': '#ebf4fd'},
        {'kind': 'no',   'x': 713, 'y': 1310, 'w': 346, 'h': 55, 'size': 38, 'ink': '#f4f8ff'},
    ]},
    29: {'family': '2col', 'ink': None, 'fields': [
        # 예레미야서: 이름 왼쪽·날짜 오른쪽, 번호 아래 가운데. TM 번호가 이름·날짜 행에 잘못 매칭됨.
        {'kind': 'name', 'x': 344, 'y': 1223, 'w': 274, 'h': 52, 'size': 40, 'ink': '#ebedf6'},
        {'kind': 'date', 'x': 1012, 'y': 1224, 'w': 212, 'h': 50, 'size': 38, 'ink': '#edf2fa'},
        {'kind': 'no',   'x': 683, 'y': 1440, 'w': 279, 'h': 35, 'size': 36, 'ink': '#f5f9fd'},
    ]},
    34: {'family': 'split', 'ink': '#368bf4', 'fields': [
        {'kind': 'name', 'x': 345, 'y': 1200, 'w': 374, 'h': 56, 'size': 48},
        {'kind': 'date', 'x': 914, 'y': 1204, 'w': 310, 'h': 48, 'size': 48},
        {'kind': 'no',   'x': 508, 'y': 1349, 'w': 586, 'h': 52, 'size': 48},
    ]},
    61: {'family': '2col', 'ink': None, 'fields': [
        # 티모테오 2서: 이름 왼쪽·날짜 오른쪽, 번호 아래 가운데. CL이 번호 행을 못 찾음(TM 번호 y1337 사용).
        {'kind': 'name', 'x': 345, 'y': 1191, 'w': 359, 'h': 47, 'size': 48, 'ink': '#f0f6fb'},
        {'kind': 'date', 'x': 947, 'y': 1191, 'w': 276, 'h': 47, 'size': 48, 'ink': '#eff3f7'},
        {'kind': 'no',   'x': 617, 'y': 1330, 'w': 362, 'h': 53, 'size': 36, 'ink': '#e4ebf4'},
    ]},
    69: {'family': 'stacked', 'ink': None, 'fields': [
        # 요한 2서: 가운데 쌓기형. 라벨 행(완독 날짜/인증번호)과 값 행이 분리됨.
        # 날짜 값 y1265-1290, 번호 값 y1360-1385 (이전에는 라벨 행을 값으로 잘못 잡음).
        {'kind': 'name', 'x': 626, 'y': 1153, 'w': 349, 'h': 46, 'size': 48, 'ink': '#f3f7fb'},
        {'kind': 'date', 'x': 719, 'y': 1265, 'w': 162, 'h': 25, 'size': 28, 'ink': '#e5e9ed'},
        {'kind': 'no',   'x': 653, 'y': 1360, 'w': 294, 'h': 25, 'size': 30, 'ink': '#cdcdce'},
    ]},
    46: {'family': 'split', 'ink': '#e9cd8d', 'fields': [
        # 마태오: 이름 가운데 위, 날짜 왼쪽·번호 오른쪽 아래 2단. TM이 날짜 라벨을 값으로 잘못 찾음.
        {'kind': 'name', 'x': 600, 'y': 1126, 'w': 405, 'h': 55, 'size': 48},
        {'kind': 'date', 'x': 393, 'y': 1304, 'w': 175, 'h': 28, 'size': 30},
        {'kind': 'no',   'x': 953, 'y': 1304, 'w': 306, 'h': 27, 'size': 30},
    ]},
}

def load(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)

def main():
    tm = load(TM_PATH)
    cl = load(CL_PATH)
    tm_by = {e['book']: e for e in tm}
    cl_by = {e['book']: e for e in cl}
    out = []
    problems = []
    for idx in range(73):
        t = tm_by.get(idx, {})
        c = cl_by.get(idx, {})
        family = c.get('family', 'unknown')
        tm_fields = {f['kind']: f for f in t.get('fields', [])}
        cl_fields = c.get('fields', [])  # in name/date/no order when ok
        kinds = ['name', 'date', 'no']
        fields = []
        # --- manual override (measured by hand for books automation could not handle) ---
        if idx in MANUAL:
            m = MANUAL[idx]
            for f in m['fields']:
                x, y, w, h = f['x'], f['y'], f['w'], f['h']
                align = f.get('align', 'center')
                ax = x if align == 'left' else int(round(x + w / 2))
                fields.append({
                    'kind': f['kind'],
                    'cover': [x - PAD_X, y - PAD_Y, w + 2 * PAD_X, h + 2 * PAD_Y],
                    'x': ax, 'y': int(round(y + h / 2)),
                    'align': align, 'size': f['size'],
                    'ink': f.get('ink') or m['ink'], 'maxW': w + 12,
                    '_src': 'manual', '_tm_score': None, '_family': m['family'],
                })
            out.append({'book': idx, 'key': t.get('key') or c.get('key'), 'family': m['family'], 'fields': fields})
            continue
        for ki, kind in enumerate(kinds):
            tf = tm_fields.get(kind)
            # CL fields are in name/date/no order when the cluster step found them.
            # When CL is incomplete the index may point at a different kind. Guard
            # against that ONLY when TM is trusted: if TM is trusted and CL is more
            # than 80px away vertically, the CL field is a different row. When TM
            # is not trusted, its position is unreliable, so CL is used as-is.
            cf = cl_fields[ki] if ki < len(cl_fields) else None
            use_tm = bool(tf) and tf.get('score', 0) >= TM_MIN_SCORE
            if cf and tf and use_tm and '_bbox' in cf and cf['_bbox']:
                tf_cy = tf['y'] + tf['h'] / 2
                cl_cy = (cf['_bbox'][1] + cf['_bbox'][3]) / 2
                if abs(tf_cy - cl_cy) > 80:
                    cf = None  # CL field at this index is a different row; ignore it
            # --- decide horizontal (x, w) and size ---
            # TM's rendered template is narrower than the AI font, so it underestimates
            # the baked width. Take the union of TM and CL boxes when both are available.
            cl_box = None
            if cf and '_bbox' in cf and cf['_bbox']:
                cl_box = cf['_bbox']  # [x0,y0,x1,y1]
            if use_tm:
                x = tf['x']; w = tf['w']; size = tf['size']
                if cl_box:
                    # Only union when TM and CL point at the same value (boxes overlap).
                    # When they disagree (e.g. TM found the left-column date while CL
                    # found a right-side label), unioning creates a nonsense wide box.
                    tm_x1 = tf['x'] + tf['w']
                    overlap = min(tm_x1, cl_box[2]) - max(tf['x'], cl_box[0])
                    if overlap > 0.5 * min(tf['w'], cl_box[2] - cl_box[0]):
                        x0 = min(tf['x'], cl_box[0])
                        x1 = max(tm_x1, cl_box[2])
                        x, w = x0, x1 - x0
            elif cf:
                bb = cf.get('_bbox') or cf.get('cover')
                # CL cover is [x,y,w,h]; _bbox is [x0,y0,x1,y1]
                if '_bbox' in cf and cf['_bbox']:
                    x0, y0, x1, y1 = cf['_bbox']
                    x, w = x0, x1 - x0
                else:
                    x, w = cf['cover'][0], cf['cover'][2]
                size = cf.get('size', 36)
            else:
                problems.append((idx, kind, 'no tm and no cl'))
                continue
            # --- decide vertical (y, h) ---
            # TM is the default when trusted. CL's vertical is preferred only when
            # its center is close AND its height is comparable (CL sometimes mistakes
            # a small label for the value; a label is much shorter than a value).
            if use_tm:
                y, h = tf['y'], tf['h']
                if cf and '_bbox' in cf and cf['_bbox']:
                    tm_cy = tf['y'] + tf['h'] / 2
                    cl_cy = (cf['_bbox'][1] + cf['_bbox'][3]) / 2
                    cl_h = cf['_bbox'][3] - cf['_bbox'][1]
                    if abs(tm_cy - cl_cy) <= 80 and cl_h >= 0.6 * tf['h']:
                        y, h = cf['_bbox'][1], cf['_bbox'][3] - cf['_bbox'][1]
            elif cf and '_bbox' in cf and cf['_bbox']:
                _, y0, _, y1 = cf['_bbox']
                y, h = y0, y1 - y0
            elif cf:
                y, h = cf['cover'][1], cf['cover'][3]
            else:
                y, h = tf['y'], tf['h']
            # --- ink: the baked value's own color (measured by the cluster step) ---
            ink = (cf.get('ink') if cf and cf.get('ink') else '#f4e9c2')
            # --- alignment + anchor ---
            if family in ('stacked', '3col', '2col', 'split'):
                align = 'center'
                ax = x + w / 2
            else:  # inline / unknown -> value sits right of its label: left-align
                align = 'left'
                ax = x
            ay = y + h / 2
            # clamp size to the measured height (size ~= h / 0.92), 24..48
            size = max(24, min(48, round(size)))
            fields.append({
                'kind': kind,
                'cover': [int(round(x - PAD_X)), int(round(y - PAD_Y)), int(round(w + 2 * PAD_X)), int(round(h + 2 * PAD_Y))],
                'x': int(round(ax)), 'y': int(round(ay)),
                'align': align, 'size': size,
                'ink': ink, 'maxW': int(round(w + 12)),
                '_src': 'tm' if use_tm else 'cl',
                '_tm_score': round(tf['score'], 3) if tf else None,
                '_family': family,
            })
        out.append({'book': idx, 'key': t.get('key') or c.get('key'), 'family': family, 'fields': fields})
        if len(fields) < 3:
            problems.append((idx, 'only %d fields' % len(fields), family))
    with open(OUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('wrote', OUT_PATH)
    print('problems:', problems)
    # summary
    from collections import Counter
    srcs = Counter(f['_src'] for e in out for f in e['fields'])
    fams = Counter(e['family'] for e in out)
    print('field sources:', dict(srcs))
    print('families:', dict(fams))
    print('books with <3 fields:', [e['book'] for e in out if len(e['fields']) < 3])

if __name__ == '__main__':
    main()
