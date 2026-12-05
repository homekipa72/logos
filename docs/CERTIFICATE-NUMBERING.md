# 인증번호 체계

## 형식 (2026-12-04 개정)

```text
LOGOS-{YYYY}-{NNNN}
```

| 구간 | 의미 |
|------|------|
| YYYY | 발급 연도(로컬) |
| NNNN | 전역 순번 0 채움 4자리 (`certificateSeq_v1`, 기기 단조 증가) |

예: `LOGOS-2026-0001`

순번은 기기 안에서 발급할 때마다 1씩 증가하는 전역 카운터라, 권별·범위·전체·계획을 가리지 않고 하나의 번호 줄기로 이어진다. 이미 발급 이력이 있는 기기에서는 카운터가 이어지므로 첫 새 형식 번호가 `0001`이 아닐 수 있다.

## 구 형식 (기존 기록용, 새로 만들지 않음)

```text
LOG-{CAT}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}-{CHK}
```

예: `LOG-B-GN-20261203-0007-A3F2-K`

2026-12-04 이전에 발급된 인증서의 번호는 그대로 둔다 (마이그레이션 없음). `parseCertificateNo`는 새 형식과 구 형식을 모두 유효로 인정한다. 구 형식은 체크 문자(`CHK`)로 오타를 간단히 검증하고, 새 형식은 순번의 단조 증가와 기록 키 충돌 검사로 유일성을 확보한다.

## 유일성

1. 발급 시 `certificateRecords` 키 충돌이면 재생성(최대 24회)
2. SEQ 증가로 동일 초 다중 발급 구분
3. 발급 후 레코드 `immutable` — 번호 변경 없음, 재발급 시 새 번호

## API

- `makeBadgeCertificateNo(defId, issuedAt, def)` → `{ certificateNo, seq }` (새 형식)
- `parseCertificateNo(no)` → 새 형식 `{ valid, format: 'new', year, seq }`, 구 형식 `{ valid, format: 'legacy', category, scope, ymd, seq, token, check }`
