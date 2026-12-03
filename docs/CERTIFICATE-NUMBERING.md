# 인증서 번호 체계

이 문서는 Logos 인증서 번호의 **단일 정본**입니다. 인증서 발급·보관·디자인의 전체 동작은 [`CERTIFICATE-SYSTEM.md`](CERTIFICATE-SYSTEM.md)를 참고하세요. 번호 형식은 이 문서를 기준으로 하며, 다른 문서에 축약 형식을 별도 정의하지 않습니다.

## 형식

```text
LOG-{CAT}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}-{CHK}
```

예시:

```text
LOG-B-GN-20261203-0007-A3F2-K
```

| 구간 | 의미 |
|---|---|
| `CAT` | 분류 코드: `B` 권별, `R` 범위, `G` 전체, `P` 계획 |
| `SCOPE` | 대상 코드: 성경 책 코드(예: `GN`) 또는 범위 코드(예: `OT`, `NT`, `PENT`) |
| `YYYYMMDD` | 발급일(기기 로컬 날짜) |
| `SEQ4` | 기기 내 단조 증가 일련번호(`certificateSeq_v1`), 4자리 0 채움 |
| `RAND4` | 암호학적 난수 4자리 16진수 |
| `CHK` | 앞의 본문에 대한 체크 문자로, 형식·오타 검출용이며 공적 진위 검증 수단은 아님 |

체크 문자는 다음 본문에 대해 계산합니다.

```text
{CAT}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}
```

## 유일성과 불변성

1. 발급 때 `certificateRecords`의 기존 키와 충돌하면 새 번호를 생성하며 최대 24회 시도합니다.
2. `SEQ4`는 동일 기기에서 발급 순서를 구분합니다. `RAND4`는 추가 충돌 방지용입니다.
3. 이미 발급된 레코드의 번호는 변경하지 않습니다. 재발급은 새 번호를 부여한 별도 회차로 기록합니다.
4. 이 번호는 클라이언트에서 생성되는 식별자입니다. 서버 조회를 통한 공적 검증번호가 아닙니다.

## 코드 API

- `makeBadgeCertificateNo(defId, issuedAt, def)` — 인증서 번호 생성
- `parseCertificateNo(no)` — 형식과 체크 문자를 검사하고 `{ valid, category, scope, ymd, seq, token, check }`를 반환
