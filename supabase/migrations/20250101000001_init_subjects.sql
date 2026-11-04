-- 1. Create subjects table
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  code text,
  staff_name text,
  classroom text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subjects_user_id_idx on public.subjects(user_id);

-- 2. Auto-update updated_at
create trigger subjects_set_updated_at
before update on public.subjects
for each row execute function public.set_updated_at();

-- 3. Row Level Security (RLS)
alter table public.subjects enable row level security;

-- Policies: Users can only CRUD their own subjects
create policy "Users can view own subjects" on public.subjects for select using (auth.uid() = user_id);
create policy "Users can insert own subjects" on public.subjects for insert with check (auth.uid() = user_id);
create policy "Users can update own subjects" on public.subjects for update using (auth.uid() = user_id);
create policy "Users can delete own subjects" on public.subjects for delete using (auth.uid() = user_id);