-- =====================================================================
-- تطبيق ذكرياتنا — جروب Front-476 (Supabase Schema)
-- شغّل الجزء الجديد (أو الملف بالكامل) في Supabase -> SQL Editor -> Run
-- =====================================================================

-- 1. جدول أعضاء الجروب (الطلبة + المدرس بنفس الشكل)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  group_code text not null,
  passcode_hash text default '',
  original_photo_url text default '',
  caricature_photo_url text default '',
  personality_answers jsonb not null default '{}'::jsonb,
  personality_title text default '',
  personality_summary text default '',
  caricature_mode text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (email, group_code)
);

create index if not exists idx_students_group_code on public.students (group_code);

grant usage on schema public to anon, authenticated;
grant all on table public.students to anon, authenticated;

alter table public.students enable row level security;

drop policy if exists "Allow public access on students" on public.students;
create policy "Allow public access on students"
  on public.students
  for all
  using (true)
  with check (true);

-- 2. جدول رسائل دفتر الأوتوجراف (Sticky Notes - نص فقط + لون + بالاسم أو مجهول)
create table if not exists public.autograph_notes (
  id uuid primary key default gen_random_uuid(),
  group_code text not null,
  recipient_student_id uuid not null references public.students(id) on delete cascade,
  author_name text not null default 'مجهول',
  is_anonymous boolean not null default false,
  message text not null,
  note_color text not null default 'indigo',
  created_at timestamptz not null default now()
);

create index if not exists idx_autograph_group_code on public.autograph_notes (group_code);
create index if not exists idx_autograph_recipient on public.autograph_notes (recipient_student_id);

grant all on table public.autograph_notes to anon, authenticated;

alter table public.autograph_notes enable row level security;

drop policy if exists "Allow public access on autograph_notes" on public.autograph_notes;
create policy "Allow public access on autograph_notes"
  on public.autograph_notes
  for all
  using (true)
  with check (true);

-- 3. جدول برطمان الكلمات الحلوة (غرفة لايف للدفعة كلها بدون تكرار)
create table if not exists public.jar_notes (
  id uuid primary key default gen_random_uuid(),
  group_code text not null,
  author_name text not null default 'مجهول',
  is_anonymous boolean not null default false,
  message text not null,
  jar_color text not null default '#818CF8',
  is_drawn boolean not null default false,
  drawn_at timestamptz,
  drawn_by text default '',
  reactions jsonb not null default '{"heart":0,"laugh":0,"fire":0}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_jar_notes_group_drawn on public.jar_notes (group_code, is_drawn);

grant all on table public.jar_notes to anon, authenticated;

alter table public.jar_notes enable row level security;

drop policy if exists "Allow public access on jar_notes" on public.jar_notes;
create policy "Allow public access on jar_notes"
  on public.jar_notes
  for all
  using (true)
  with check (true);

-- 4. جداول جوائز أوسكار الدفعة (فئات + أصوات سرية + حالة الحفلة)
create table if not exists public.award_categories (
  id uuid primary key default gen_random_uuid(),
  group_code text not null,
  title text not null,
  emoji text not null default '🏆',
  description text default '',
  is_revealed boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_award_categories_group on public.award_categories (group_code);
grant all on table public.award_categories to anon, authenticated;
alter table public.award_categories enable row level security;

drop policy if exists "Allow public access on award_categories" on public.award_categories;
create policy "Allow public access on award_categories"
  on public.award_categories for all using (true) with check (true);

create table if not exists public.award_votes (
  id uuid primary key default gen_random_uuid(),
  group_code text not null,
  category_id uuid not null references public.award_categories(id) on delete cascade,
  nominee_student_id uuid not null references public.students(id) on delete cascade,
  voter_identifier text not null,
  created_at timestamptz not null default now(),
  unique (category_id, voter_identifier)
);

create index if not exists idx_award_votes_group on public.award_votes (group_code);
grant all on table public.award_votes to anon, authenticated;
alter table public.award_votes enable row level security;

drop policy if exists "Allow public access on award_votes" on public.award_votes;
create policy "Allow public access on award_votes"
  on public.award_votes for all using (true) with check (true);

create table if not exists public.award_ceremony (
  group_code text primary key,
  voting_open boolean not null default true,
  host_pin text not null default '10496',
  active_category_id uuid references public.award_categories(id) on delete set null,
  display_mode text not null default 'race',
  updated_at timestamptz not null default now()
);

grant all on table public.award_ceremony to anon, authenticated;
alter table public.award_ceremony enable row level security;

drop policy if exists "Allow public access on award_ceremony" on public.award_ceremony;
create policy "Allow public access on award_ceremony"
  on public.award_ceremony for all using (true) with check (true);

-- Storage Bucket لصور البروفايل
insert into storage.buckets (id, name, public)
values ('student-photos', 'student-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read student-photos" on storage.objects;
create policy "Public read student-photos"
  on storage.objects for select
  using (bucket_id = 'student-photos');

drop policy if exists "Public upload student-photos" on storage.objects;
create policy "Public upload student-photos"
  on storage.objects for insert
  with check (bucket_id = 'student-photos');

drop policy if exists "Public update student-photos" on storage.objects;
create policy "Public update student-photos"
  on storage.objects for update
  using (bucket_id = 'student-photos');

-- تفعيل التحديث اللحظي (Realtime)
do $$
begin
  alter publication supabase_realtime add table public.students;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.autograph_notes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.jar_notes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.award_categories;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.award_votes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.award_ceremony;
exception when duplicate_object then null;
end $$;
