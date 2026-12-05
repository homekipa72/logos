#!/usr/bin/env python3
"""Split js/badges.js (1492 lines) into 5 feature files, verbatim.

Reads the original file, extracts top-level items by their start lines
(including leading comments), and assembles the 5 new files. No code is
rewritten: each item is copied byte-for-byte, only the file header and the
window-exposure block (split per file) are new.
"""
import io
import sys

SRC = 'js/badges.js'

# Ordered start lines (1-based) of every top-level item, comments included.
STARTS = [
    3, 4, 5, 23, 30, 60, 136, 153, 154, 169, 181, 186, 193, 202, 220, 223,
    230, 238, 255, 295, 300, 309, 317, 329, 336, 347, 356, 378, 400, 406,
    407, 413, 424, 433, 467, 470, 513, 586, 594, 600, 628, 646, 647, 649,
    672, 682, 701, 724, 729, 736, 740, 747, 753, 758, 769, 775, 780, 791,
    844, 848, 853, 861, 898, 899, 912, 927, 1016, 1032, 1045, 1058, 1148,
    1158, 1205, 1210, 1214, 1282, 1314, 1321, 1324, 1343, 1351, 1356, 1362,
    1432, 1440, 1483,
]

# name -> file key, by item start line
FILES = {
    'definitions': [3, 4, 5, 23, 30, 60, 136, 153, 154, 169, 181, 186, 300,
                    309, 317, 400, 406, 407, 1016],
    'progress': [193, 202, 220, 223, 230, 238, 255, 295, 424, 433, 467, 470],
    'issue': [329, 336, 347, 356, 378, 413, 586, 594, 600, 628, 646, 647,
              649, 672, 682, 701, 724, 729, 912, 927, 1045, 1058, 1148],
    'vault': [513, 736, 740, 747, 753, 758, 769, 775, 780, 791, 844, 848,
              853, 861, 898, 899, 1205, 1210, 1214, 1282, 1314, 1321, 1324,
              1343, 1351, 1356, 1362, 1432],
    'share': [1032, 1158],
}

HEADERS = {
    'definitions': '/* badge-definitions.js — 순례의 증표 정의·분류 (BADGE_DEFS·시대 탭·인증서 종류) */',
    'progress': '/* badge-progress.js — 증표 상태·완독 판정·수여 */',
    'issue': '/* certificate-issue.js — 인증번호·발급·미리보기·기본 인증서 캔버스 */',
    'vault': '/* certificate-vault.js — 증표 모달·인증서함·삭제·다시 순례·상태 관리 */',
    'share': '/* certificate-share.js — 인증서 공유·저장 */',
}

# window-exposure entries, in the original order, split per file.
WINDOW = {
    'definitions': ['defEraId', 'allBadgeDefs', 'certificateRecordCategory',
                    'certificateVaultCategory'],
    'progress': ['checkBadgeAwards'],
    'issue': ['makeBadgeCertificateNo', 'parseCertificateNo',
              'updateBadgeCertificateIdentity', 'updateVaultCertificateIdentity',
              'syncSettingsIdentity', 'issueCertificateFromBadge',
              'issueCertificateFromRead', 'latestCertificateRecord',
              'openLatestCertificate'],
    'vault': ['openBadgeDetail', 'closeBadgeModal', 'setBadgeTab', 'setBadgeEra',
              'setCertEra', 'renderBadges', 'readBookCertHtml',
              'setCertificateFilter', 'setRecognitionTab',
              'openCertificateVaultForDef', 'openCertificateRecord',
              'viewBadgeFromCertificate', 'requestDeleteCertificateRecord',
              'confirmDeleteCertificateRecord', 'cancelDeleteCertificateRecord',
              'requestRestartPilgrimage', 'confirmRestartPilgrimage',
              'cancelRestartPilgrimage', 'restartPilgrimage',
              'certificateStatus', 'certificateStatusLabel',
              'setCertificateStatus', 'reissueCertificateRecord',
              'getCertificateRecords', 'renderCertificateVault'],
    'share': ['shareBadge'],
}

CLICK_DELEGATION = """if(!window.__badgeClickBound){
  window.__badgeClickBound = true;
  document.addEventListener('click', function(e){
    const el = e.target && e.target.closest && e.target.closest('[data-action="openBadgeDetail"]');
    if(!el) return;
    const id = el.getAttribute('data-arg') || el.getAttribute('data-badge') || '';
    if(!id) return;
    try{ openBadgeDetail(id); }catch(err){ console.warn('openBadgeDetail', err); }
  });
}"""


def main():
    with io.open(SRC, encoding='utf-8') as f:
        lines = f.read().split('\n')
    # lines list: index 0 == line 1. File ends with trailing newline.
    assert lines[-1] == '', 'expected trailing newline'
    total = len(lines) - 1  # 1492
    assert total == 1492, f'badges.js has {total} lines, expected 1492'

    # Build item map: start -> text (trailing blank lines stripped).
    items = {}
    for i, start in enumerate(STARTS):
        end = STARTS[i + 1] - 1 if i + 1 < len(STARTS) else total
        # item covers lines start..end (1-based), exclusive of the next start.
        # The window block (1440) ends at 1482; click delegation starts 1483.
        chunk = lines[start - 1:end]
        while chunk and chunk[-1] == '':
            chunk.pop()
        items[start] = '\n'.join(chunk)

    # Sanity: every STARTS entry is used exactly once across FILES.
    used = []
    for key in ('definitions', 'progress', 'issue', 'vault', 'share'):
        used.extend(FILES[key])
    assert sorted(used) == sorted(s for s in STARTS if s not in (1440, 1483)), \
        'item coverage mismatch (excluding window block + click delegation)'

    out_paths = {
        'definitions': 'js/badge-definitions.js',
        'progress': 'js/badge-progress.js',
        'issue': 'js/certificate-issue.js',
        'vault': 'js/certificate-vault.js',
        'share': 'js/certificate-share.js',
    }
    for key, path in out_paths.items():
        parts = [HEADERS[key], "'use strict';"]
        for start in FILES[key]:
            parts.append(items[start])
        # window exposure block (same style as the original).
        win = ['try{']
        for name in WINDOW[key]:
            win.append('  window.%s = %s;' % (name, name))
        win.append('}catch(e){}')
        parts.append('\n'.join(win))
        if key == 'vault':
            parts.append(CLICK_DELEGATION)
        text = '\n\n'.join(parts) + '\n'
        with io.open(path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
        print('wrote %s (%d lines)' % (path, text.count('\n')))


if __name__ == '__main__':
    main()
