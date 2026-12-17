-- ============================================================================
-- BLINK KURS · KOMPLETTES SUPABASE-SETUP (EINMALIG IM SQL-EDITOR AUSFÜHREN)
-- Legt beide Tabellen für Kurs-Freigaben & Live-Abgaben (Sitzung 1–8) an,
-- richtet RLS-Policies sowie Realtime ein und lädt den Schema-Cache neu.
-- ============================================================================

-- 1. Tabelle für zentrale Kurs-Freigaben (course-access.js)
create table if not exists public.blink_course_access (
  id text primary key,
  config jsonb not null default '{}'::jsonb,
  updated_by text default '',
  updated_at timestamptz not null default now()
);

alter table public.blink_course_access enable row level security;

drop policy if exists "Anyone can read course access" on public.blink_course_access;
create policy "Anyone can read course access"
  on public.blink_course_access for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated can upsert course access" on public.blink_course_access;
create policy "Authenticated can upsert course access"
  on public.blink_course_access for insert
  to authenticated
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) in ('jarne@blink-account.app', 'saranoelle@blink-account.app'));

drop policy if exists "Authenticated can update course access" on public.blink_course_access;
create policy "Authenticated can update course access"
  on public.blink_course_access for update
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) in ('jarne@blink-account.app', 'saranoelle@blink-account.app'))
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) in ('jarne@blink-account.app', 'saranoelle@blink-account.app'));

grant select on public.blink_course_access to anon, authenticated;
grant insert, update on public.blink_course_access to authenticated;

-- 2. Tabelle für Schüler-Live-Abgaben aller 8 Sitzungen (lesson-01..08.js)
create table if not exists public.blink_lesson_submissions (
  id bigserial primary key,
  lesson_num int not null default 1,
  kind text not null check (kind in ('observation', 'question')),
  author text not null default 'Gast',
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_blink_lesson_sub_num_kind
  on public.blink_lesson_submissions (lesson_num, kind, created_at desc);

alter table public.blink_lesson_submissions enable row level security;

drop policy if exists "Anyone can insert lesson submissions" on public.blink_lesson_submissions;
create policy "Anyone can insert lesson submissions"
  on public.blink_lesson_submissions for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Anyone can read lesson submissions" on public.blink_lesson_submissions;
create policy "Anyone can read lesson submissions"
  on public.blink_lesson_submissions for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated can delete lesson submissions" on public.blink_lesson_submissions;
create policy "Authenticated can delete lesson submissions"
  on public.blink_lesson_submissions for delete
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) in ('jarne@blink-account.app', 'saranoelle@blink-account.app'));

grant select, insert on public.blink_lesson_submissions to anon, authenticated;
grant delete on public.blink_lesson_submissions to authenticated;
grant usage, select on sequence public.blink_lesson_submissions_id_seq to anon, authenticated;

-- 3. Realtime für beide Tabellen aktivieren (idempotent)
do $$
begin
  alter publication supabase_realtime add table public.blink_course_access;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.blink_lesson_submissions;
exception when duplicate_object then null;
end $$;

-- 4. PostgREST Schema-Cache sofort aktualisieren
notify pgrst, 'reload schema';
