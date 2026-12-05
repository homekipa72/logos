# 관리자 권한 부여 방법 (ADMIN-ROLE)

인증번호 관리 화면(`certAdmin`)과 관리자 화면(`admin`)은 관리자 전용이다.
관리자 판정은 로그인한 계정의 Supabase auth id로 한다
(`js/cloud-account.js` refreshRole: `user_roles` 테이블에서
`user_id = 현재 로그인 계정의 Supabase auth id`이고 `role='admin'`인 행이 있으면 관리자).

## 관리자 부여하기 (Supabase 대시보드에서)

1. Supabase 대시보드 → Authentication → Users에서 관리자로 만들 계정을 찾는다.
   이메일로 검색하고, 해당 사용자의 **User UID**(Supabase auth id, uuid)를 복사한다.
   (앱의 계정 화면에서도 로그인한 계정의 이메일을 확인할 수 있다.)
2. Supabase 대시보드 → SQL Editor에서 아래 SQL을 실행한다.
   (`<USER_ID>` 자리에 1번에서 복사한 User UID를 넣는다.)

   ```sql
   insert into public.user_roles (user_id, role)
   values ('<USER_ID>', 'admin')
   on conflict (user_id, role) do nothing;
   ```

3. 해당 계정으로 다시 로그인하거나 앱을 새로고침한다.
   로그인·세션 변경 시 관리자 권한을 다시 확인한다.
   관리자면 상단 메뉴에 "관리자 화면"이 보이고, 인증서함의 "인증번호 관리" 버튼이 보인다.

## 관리자 해제하기

SQL Editor에서 아래 SQL을 실행한다.

```sql
delete from public.user_roles
where user_id = '<USER_ID>' and role = 'admin';
```

## 주의

- `user_roles`는 앱에서 직접 넣거나 바꿀 수 없다
  (Row Level Security: 클라이언트 insert/update/delete 정책이 없다.
  SQL Editor에서만 관리자를 지정한다).
- 관리자 이메일이나 id를 앱 코드에 하드코딩하지 않는다. 권한은 항상
  `user_roles` 테이블이 기준이다.
- 로그인하지 않은 로컬 전용 사용자는 관리자가 아니다.
  인증번호 관리 화면에 들어갈 수 없고, 들어갈 수 있는 버튼도 보이지 않는다.
  이것은 의도된 동작이다 (기존 '관리자 화면'과 동일).
