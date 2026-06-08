# 규은 타로 · GYUEUN TOROT

메신저 링크 하나로 **둘이 같은 화면을 실시간으로 보며** 진행하는 타로 리딩 웹 서비스.
하단의 78장 카드가 셔플되어 뒤집힌 채 펼쳐지고, 내담자가 카드를 고르면
**켈틱 크로스 배열(역방향 없음)** 로 뒤집히며 놓인다. 채팅·세션 타이머·완료 시 기록(TXT) 저장 포함.

## 스택
- **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4**
- **Supabase** — Auth(이메일 매직링크) · Realtime(Broadcast) · Postgres · Storage
- 배포 타깃: Vercel

## 주요 기능
- 호스트(타로 리더) 로그인 → 방 생성 → 공유 링크 전송
- 게스트(내담자) 무인증 입장(닉네임) → **카드 선택**(게스트 단독)
- 6장/10장 스프레드 + 추가 카드(1~5) · 리셋(재셔플)
- **시드 기반 결정적 셔플** — 78장 좌표를 전송하지 않고 seed만 공유해 양쪽이 동일 스프레드 계산
- **Realtime Broadcast 동기화** — 한쪽의 선택/상태가 즉시 상대 화면에 반영
- 세션 타이머(시작/완료), 채팅, 완료 시 닉네임+요약 TXT를 Storage에 저장 + 다운로드
- 음성통화는 UI 탭만 존재(Phase 4에서 WebRTC 연결 예정)

## 구조
```
src/
  app/            # 페이지 + API 라우트 (/, /room/[code], /records, /login, /local, /api/*)
  components/     # tarot(카드/보드/스프레드), session, chat, host
  hooks/useRoom   # 방 상태 + 실시간 동기화 + 액션
  lib/
    tarot/        # deck(78장) · shuffle(seeded) · celtic(포지션)
    supabase/     # client · server · admin · config
    realtime/     # broadcast 채널
    record/       # 요약 TXT 생성
  proxy.ts        # 라우트 보호(미들웨어)
public/cards/     # 웨이트 타로 이미지(RWS, CC0)
supabase/migrations/  # DB 스키마
```

## 로컬 실행
```bash
npm install
cp .env.local.example .env.local   # Supabase 키 입력 (SETUP.md 참고)
npm run dev
```
- Supabase 미설정 시에도 `/local` 에서 네트워크 없는 단일화면 데모가 동작합니다.
- 실시간 공유·로그인·기록 저장은 **[SETUP.md](./SETUP.md)** 절차로 Supabase를 연결해야 합니다.

## 단계
- Phase 0~1: 스캐폴드 + 로컬 타로 UX ✅
- Phase 2: Supabase 인증·실시간·기록 저장 ✅
- Phase 3: 폴리시(반응형/모바일·애니메이션) — 진행 예정
- Phase 4: 음성통화(WebRTC) — 진행 예정

## 카드 에셋
Rider–Waite–Smith (CC0). 출처/라이선스는 [`public/cards/README.md`](./public/cards/README.md).
