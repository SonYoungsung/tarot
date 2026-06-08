-- 규은 타로 — 초기 스키마 (Phase 2에서 적용)
-- rooms / messages / records + RLS 초안.
-- Host는 Supabase Auth(이메일 매직링크/OTP)로 인증, Guest는 무인증(서버 API가 service_role로 대행).

-- ───────────────────────── rooms ─────────────────────────
create table if not exists public.rooms (
  id             uuid primary key default gen_random_uuid(),
  host_id        uuid references auth.users (id) on delete set null,
  code           text unique not null,            -- 공유 링크용 짧은 코드
  host_nickname  text,
  guest_nickname text,
  status         text not null default 'waiting', -- waiting | active | completed
  seed           bigint,                          -- 셔플 시드(양쪽 동일 스프레드 재현)
  spread_count   int  not null default 6,         -- 6 또는 10
  selected       jsonb not null default '[]',     -- [{slot, positionIndex}]
  additional     jsonb not null default '[]',     -- [{slot}]
  started_at     timestamptz,
  completed_at   timestamptz,
  created_at     timestamptz not null default now()
);
create index if not exists rooms_host_id_idx on public.rooms (host_id);
create index if not exists rooms_code_idx on public.rooms (code);

-- ──────────────────────── messages ───────────────────────
create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  room_id         uuid not null references public.rooms (id) on delete cascade,
  sender_role     text not null,                  -- host | guest
  sender_nickname text,
  body            text not null,
  created_at      timestamptz not null default now()
);
create index if not exists messages_room_id_idx on public.messages (room_id, created_at);

-- ───────────────────────── records ───────────────────────
create table if not exists public.records (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid references public.rooms (id) on delete set null,
  host_id        uuid references auth.users (id) on delete set null,
  guest_nickname text,
  summary_text   text,
  txt_path       text,                            -- Storage 경로
  duration_sec   int,
  created_at     timestamptz not null default now()
);
create index if not exists records_host_id_idx on public.records (host_id, created_at);

-- ───────────────────────── RLS ───────────────────────────
alter table public.rooms    enable row level security;
alter table public.messages enable row level security;
alter table public.records  enable row level security;

-- Host는 자신 소유 행만 접근. Guest 쓰기는 서버(API) service_role 키로 RLS 우회.
create policy "host reads own rooms"
  on public.rooms for select using (auth.uid() = host_id);
create policy "host updates own rooms"
  on public.rooms for update using (auth.uid() = host_id);
create policy "host inserts own rooms"
  on public.rooms for insert with check (auth.uid() = host_id);

create policy "host reads own room messages"
  on public.messages for select
  using (exists (
    select 1 from public.rooms r
    where r.id = messages.room_id and r.host_id = auth.uid()
  ));

create policy "host reads own records"
  on public.records for select using (auth.uid() = host_id);

-- 참고: Realtime(Postgres Changes) 사용 테이블은 supabase 대시보드/publication에 추가 필요.
-- alter publication supabase_realtime add table public.rooms, public.messages;
