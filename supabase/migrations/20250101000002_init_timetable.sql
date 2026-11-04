-- 1. Create timetable_entries table
create table public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  subject_id uuid references public.subjects(id) on delete cascade not null,
  day_of_week integer not null check (day_of_week between 0 and 6), -- 0 = Sunday, 1 = Monday, etc.
  start_time time not null,
  end_time time not null,
  room text,
  staff_name text,
  period_number integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index timetable_user_day_idx on public.timetable_entries(user_id, day_of_week);

-- 2. Auto-update updated_at
create trigger timetable_set_updated_at
before update on public.timetable_entries
for each row execute function public.set_updated_at();

-- 3. Row Level Security (RLS)
alter table public.timetable_entries enable row level security;

create policy "Users can view own timetable" on public.timetable_entries for select using (auth.uid() = user_id);
create policy "Users can insert own timetable" on public.timetable_entries for insert with check (auth.uid() = user_id);
create policy "Users can update own timetable" on public.timetable_entries for update using (auth.uid() = user_id);
create policy "Users can delete own timetable" on public.timetable_entries for delete using (auth.uid() = user_id);