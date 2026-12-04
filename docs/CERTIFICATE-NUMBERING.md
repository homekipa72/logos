# 인증번호 체계

## 형식

```text
LOG-{CAT}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}-{CHK}
```

| 구간 | 의미 |
|------|------|
| CAT | `B` 권별 · `R` 범위 · `G` 전체 · `P` 계획 |
| SCOPE | 책 코드(GN 등) 또는 OT/NT/PENT… |
| YYYYMMDD | 발급일(로컬) |
| SEQ4 | 기기 단조 일련 (`certificateSeq_v1`) |
| RAND4 | 암호학 난수 4헥스 |
| CHK | 본문 체크 문자(오타·위조 간단 검증) |

예: `LOG-B-GN-20261203-0007-A3F2-K`

## 유일성

1. 발급 시 `certificateRecords` 키 충돌이면 재생성(최대 24회)
2. SEQ 증가로 동일 초 다중 발급 구분
3. 발급 후 레코드 `immutable` — 번호 변경 없음, 재발급 시 새 번호

## API

- `makeBadgeCertificateNo(defId, issuedAt, def)`
- `parseCertificateNo(no)` → `{ valid, category, scope, ymd, seq, token, check }`
