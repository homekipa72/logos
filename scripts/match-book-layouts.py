#!/usr/bin/env python3
"""템플릿 매칭으로 권별 인증서 73장의 박힌 값 위치를 찾습니다.

알려진 박힌 텍스트(이름 홍길동/홍길동 안드레아, 날짜 2026.12.03,
번호 LOGOS-2026-XXXX)를 Noto Sans CJK로 렌더링해 NCC 템플릿 매칭으로
필드 영역에서 찾습니다. 클러스터 분석보다 폰트 차이에 강합니다.
사용: python3 scripts/match-book-layouts.py --out /tmp/book-layouts-tm.json
"""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFont, ImageDraw
from scipy.signal import fftconvolve

REPO = Path(__file__).resolve().parent.parent
FONT_REG = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FONT_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'

def book_keys():
    text = (REPO / 'js/certificate-assets.js').read_text()
    m = re.search(r"const CERT_BOOK_IMAGES=\[(.*?)\];", text, re.S)
    return re.findall(r'"([^"]+)"', m.group(1))

def render_template(text, size, bold=True):
    f = ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)
    w = int(f.getlength(text)) + 8
    h = size + 12
    img = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(img)
    d.text((4, 4), text, font=f, fill=255)
    return np.asarray(img, dtype=np.float64)

def ncc_best(field, templ):
    """field 안에서 templ의 최적 위치와 NCC 점수를 반환한다."""
    th, tw = templ.shape
    fh, fw = field.shape
    if th >= fh or tw >= fw:
        return None
    t = templ - templ.mean()
    t_norm = np.sqrt((t ** 2).sum())
    if t_norm == 0:
        return None
    corr = fftconvolve(field, t[::-1, ::-1], mode='valid')
    # 적분 이미지로 국소 평균/표준편차
    N = th * tw
    # 패딩된 적분 이미지
    pad = np.zeros((fh + 1, fw + 1))
    pad[1:, 1:] = field
    integ = np.cumsum(np.cumsum(pad, axis=0), axis=1)
    pad2 = np.zeros((fh + 1, fw + 1))
    pad2[1:, 1:] = field ** 2
    integ2 = np.cumsum(np.cumsum(pad2, axis=0), axis=1)
    # valid 영역 (h=fh-th+1, w=fw-tw+1)
    h, w = corr.shape
    # 윈도우 [y, y+th) x [x, x+tw) 의 합
    s = (integ[th:th+h, tw:tw+w] - integ[0:h, tw:tw+w]
         - integ[th:th+h, 0:w] + integ[0:h, 0:w])
    s2 = (integ2[th:th+h, tw:tw+w] - integ2[0:h, tw:tw+w]
          - integ2[th:th+h, 0:w] + integ2[0:h, 0:w])
    mean = s / N
    var = np.maximum(s2 / N - mean ** 2, 0)
    std = np.sqrt(var)
    denom = std * np.sqrt(N) * t_norm
    with np.errstate(divide='ignore', invalid='ignore'):
        ncc = np.where(denom > 1e-6, corr / np.maximum(denom, 1e-6), 0)
    y, x = np.unravel_index(np.argmax(ncc), ncc.shape)
    return int(x), int(y), float(ncc[y, x])

def match_value(field, text, sizes, x0=0, y0=0):
    """여러 크기로 템플릿 매칭해 최적 위치를 반환한다.
    반환: (x, y, w, h, size, score) — 좌표는 field 기준이 아니라 전체 이미지 기준."""
    best = None
    for size in sizes:
        templ = render_template(text, size)
        r = ncc_best(field, templ)
        if r is None:
            continue
        x, y, score = r
        if best is None or score > best[5]:
            th, tw = templ.shape
            best = (x + x0, y + y0, tw, th, size, score)
    return best

def main():
    out = None
    args = sys.argv[1:]
    for a in args:
        if a == '--out':
            out = args[args.index(a)+1]
    keys = book_keys()
    results = []
    for idx, key in enumerate(keys):
        im = Image.open(REPO / 'certificates' / f'{key}.webp').convert('L')
        gray = np.asarray(im, dtype=np.float64)
        # 필드 영역: y1050-1450, x200-1400
        field = gray[1050:1450, 200:1400]
        # 박힌 값 (책 번호: 0022+idx)
        no = f'LOGOS-2026-{22+idx:04d}'
        # 이름은 책 0-12는 홍길동, 13-72는 홍길동 안드레아
        name = '홍길동' if idx < 13 else '홍길동 안드레아'
        sizes = list(range(24, 52, 2))
        m_name = match_value(field, name, sizes, x0=200, y0=1050)
        m_date = match_value(field, '2026.12.03', sizes, x0=200, y0=1050)
        m_no = match_value(field, no, sizes, x0=200, y0=1050)
        # y 순서로 정렬해 이름/날짜/번호를 확정 (이름이 맨 위, 번호가 맨 아래가 아닐 수 있음)
        # 여기서는 매칭 점수가 높은 순서가 아니라, 텍스트 종류별로 매칭한 결과를 그대로 쓴다.
        fields = []
        for m, kind in ((m_name, 'name'), (m_date, 'date'), (m_no, 'no')):
            if m is None:
                continue
            x, y, w, h, size, score = m
            fields.append({'kind': kind, 'x': x, 'y': y, 'w': w, 'h': h,
                           'size': size, 'score': round(score, 3)})
        results.append({'book': idx, 'key': key, 'fields': fields})
        if idx % 10 == 0:
            print(f"book_{idx} done")
    if out:
        with open(out, 'w') as fh:
            json.dump(results, fh, ensure_ascii=False, indent=1)
        print('wrote', out)
    # 요약
    for r in results:
        fs = {f['kind']: f for f in r['fields']}
        print(f"book_{r['book']:2d} name score={fs.get('name',{}).get('score')} "
              f"date={fs.get('date',{}).get('score')} no={fs.get('no',{}).get('score')}")

if __name__ == '__main__':
    main()
