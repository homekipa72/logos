#!/usr/bin/env python3
"""Split js/app.js (776 lines) into 10 feature files, verbatim.

Reads the original file, extracts top-level items by their start lines
(including leading comments), and assembles the 9 new files + a thin
app.js. No code is rewritten: each item is copied byte-for-byte, only the
file header and 'use strict' are new. The original header comment (line 1)
is replaced by a thin-app header describing the new role.
"""
import io

SRC = 'js/app.js'

# Ordered start lines (1-based) of every top-level item, comments included.
# Line 1 (old header) and line 2 ('use strict') are handled separately.
STARTS = [
    3, 4, 5, 10, 11, 27, 28, 30, 31, 32, 33, 38, 46, 58, 61, 66, 83, 89,
    94, 100, 102, 126, 137, 165, 170, 397, 400, 403, 404, 405, 406, 407,
    416, 417, 418, 420, 421, 436, 437, 438, 439, 440, 441, 445, 454, 468,
    471, 483, 495, 500, 587, 607, 615, 616, 617, 619, 627, 629, 631, 633,
    645, 657, 671, 718,
]

# name -> item start lines
FILES = {
    'navigation': [126, 137, 165],
    'dialogs': [11, 27, 28],
    'onboarding': [30, 31, 32, 33, 38, 46, 58, 61, 66, 83, 89, 94, 100, 629],
    'verse-selection': [406, 407, 416, 417, 418],
    'verse-shelf': [400, 403, 404, 405],
    'verse-note': [420, 421, 436, 437, 438, 439, 440, 441, 445, 454, 607],
    'home': [471, 483, 495],
    'read-preview': [500, 587],
    'pwa-install': [718],
    'app': [3, 4, 5, 10, 102, 170, 397, 468, 615, 616, 617, 619, 627, 631,
            633, 645, 657, 671],
}

HEADERS = {
    'navigation': '/* navigation.js — 화면 전환(view)·문서 제목·초점·하단 네비 */',
    'dialogs': '/* dialogs.js — 알림·확인 대화상자(appDialog·appAlert·appConfirm) */',
    'onboarding': '/* onboarding.js — 첫 시작 환영 안내(오늘 하루 닫기·ESC·Tab 순환·포커스 복귀) */',
    'verse-selection': '/* verse-selection.js — 성경 구절 선택 모드·선택 바 */',
    'verse-shelf': '/* verse-shelf.js — 구절 보관함(책갈피·밑줄·메모) 저장·표시 */',
    'verse-note': '/* verse-note.js — 구절 묵상 입력·저장(오늘의 묵상·구절 묵상) */',
    'home': '/* home.js — 홈 화면(오늘 분량·계획 요약·이어 읽기) */',
    'read-preview': '/* read-preview.js — 읽기 화면 미리보기(오늘·밀린 분량·통독 현황·일정) */',
    'pwa-install': '/* pwa-install.js — PWA 앱 설치 프롬프트·안내 */',
    'app': '/* app.js — 초기화 조정자: 최상위 초기화·이벤트 위임(ACTIONS)·첫 페인트 (화면 전환은 navigation.js, 기능은 각 모듈) */',
}

OUT_PATHS = {
    'navigation': 'js/navigation.js',
    'dialogs': 'js/dialogs.js',
    'onboarding': 'js/onboarding.js',
    'verse-selection': 'js/verse-selection.js',
    'verse-shelf': 'js/verse-shelf.js',
    'verse-note': 'js/verse-note.js',
    'home': 'js/home.js',
    'read-preview': 'js/read-preview.js',
    'pwa-install': 'js/pwa-install.js',
    'app': 'js/app.js',
}


def main():
    with io.open(SRC, encoding='utf-8') as f:
        lines = f.read().split('\n')
    assert lines[-1] == '', 'expected trailing newline'
    total = len(lines) - 1  # 776
    assert total == 776, f'app.js has {total} lines, expected 776'
    assert lines[0].startswith('/* app.js'), 'unexpected header: ' + lines[0]
    assert lines[1] == "'use strict';", 'unexpected line 2: ' + lines[1]

    items = {}
    for i, start in enumerate(STARTS):
        end = STARTS[i + 1] - 1 if i + 1 < len(STARTS) else total
        chunk = lines[start - 1:end]
        while chunk and chunk[-1] == '':
            chunk.pop()
        items[start] = '\n'.join(chunk)

    used = []
    for key in FILES:
        used.extend(FILES[key])
    assert sorted(used) == sorted(STARTS), 'item coverage mismatch'

    for key, path in OUT_PATHS.items():
        parts = [HEADERS[key], "'use strict';"]
        for start in FILES[key]:
            parts.append(items[start])
        text = '\n\n'.join(parts) + '\n'
        with io.open(path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
        print('wrote %s (%d lines)' % (path, text.count('\n')))


if __name__ == '__main__':
    main()
