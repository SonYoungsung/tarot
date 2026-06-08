# 규은 타로 — Supabase 연결 가이드 (Phase 2)

Phase 2(실시간 공유·로그인·기록 저장)를 실제로 동작시키려면 Supabase 프로젝트가 필요합니다.
아래 순서대로 5~10분이면 연결됩니다. 키가 없어도 앱은 빌드되며 `/local` 로컬 데모는 동작합니다.

## 1. Supabase 프로젝트 생성
1. https://supabase.com 가입 → **New project** 생성 (Region은 가까운 곳, 예: Northeast Asia).
2. 생성 후 **Project Settings → API** 에서 아래 3개를 확인:
   - `Project URL`
   - `anon public` 키
   - `service_role` 키 (⚠️ 비공개 — 서버에서만 사용)

## 2. 데이터베이스 스키마 적용
1. 좌측 **SQL Editor** → **New query**.
2. 이 레포의 `supabase/migrations/0001_init.sql` 내용을 붙여넣고 **Run**.
   - `rooms` / `messages` / `records` 테이블 + RLS 정책이 생성됩니다.

## 3. Storage 버킷 생성 (기록 TXT 저장)
1. 좌측 **Storage → New bucket**.
2. 이름: `records`, **Private** (공개 아님)으로 생성.
   - 다운로드는 서버가 발급하는 7일짜리 signed URL로 제공됩니다.

## 4. 이메일 로그인(매직링크) 설정
1. **Authentication → Sign In / Providers → Email** 활성화 (기본 on).
2. **Authentication → URL Configuration**:
   - `Site URL`: 개발은 `http://localhost:3000`, 배포 시 실제 도메인.
   - `Redirect URLs`에 다음 추가:
     - `http://localhost:3000/auth/callback`
     - (배포 도메인)`/auth/callback`
3. 무료 플랜 기본 메일은 발송량 제한이 있습니다. 실서비스는 **Custom SMTP** 권장.

## 5. 실시간(Realtime)
- 본 앱은 **Broadcast** 방식으로 동기화하므로 테이블 publication 설정이 **불필요**합니다.
  (Realtime은 기본 활성. 추가 설정 없이 동작.)

## 6. 환경변수 설정
1. `.env.local.example`를 복사해 `.env.local` 생성:
   ```bash
   cp .env.local.example .env.local
   ```
2. 값 채우기:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ... (anon public)
   SUPABASE_SERVICE_ROLE_KEY=eyJ... (service_role, 비공개)
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
   - `SUPABASE_SERVICE_ROLE_KEY`는 절대 클라이언트에 노출 금지 (`NEXT_PUBLIC_` 접두사 X).

## 7. 실행 & 동작 확인
```bash
npm run dev
```
1. `http://localhost:3000/` → 미인증이면 `/login`으로 이동 → 이메일 입력 → 메일의 링크 클릭 → 로그인.
2. 대시보드에서 **방 만들기** → 공유 링크 복사.
3. 링크를 **다른 브라우저(또는 시크릿창)** 에서 열면 게스트로 입장(닉네임 입력).
4. 호스트가 **시작** → 게스트가 하단 카드 선택 → 양쪽 화면에 켈틱 크로스로 동기화.
5. 호스트 **완료** → 기록 TXT가 Storage에 저장되고 모달에서 다운로드/서버 링크 제공.
6. `/records`에서 본인 리딩 이력 확인.

## 동작 구조 메모
- **동기화**: 액션은 `/api/*`(service-role)가 검증·DB 저장 → 클라이언트가 새 상태를 채널 `room:{code}`로 **broadcast** → 상대 수신. 78장 좌표는 전송하지 않고 `seed`만 공유해 양쪽이 동일 스프레드를 독립 계산.
- **권한**: 호스트만 6/10·시작·완료·리셋·기록. 게스트는 카드 선택·채팅. 게스트 쓰기는 무인증이라 서버 API가 대행.
- **음성통화**: 현재 UI 탭만 있고 stub. Phase 4에서 같은 채널 broadcast로 WebRTC 시그널링 연결 예정.

## 배포(Vercel) 시
- Vercel 프로젝트 환경변수에 위 4개 키를 동일하게 등록.
- `NEXT_PUBLIC_APP_URL`과 Supabase `Site URL`/`Redirect URLs`를 배포 도메인으로 갱신.
