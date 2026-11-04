-- 1. Create notes table
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  subject_id uuid references public.subjects(id) on delete cascade not null,
  title text not null,
  content text not null,
  is_important boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_user_id_idx on public.notes(user_id);
create index notes_subject_id_idx on public.notes(subject_id);

-- 2. Auto-update updated_at
create trigger notes_set_updated_at
before update on public.notes
for each row execute function public.set_updated_at();

-- 3. Row Level Security (RLS)
alter table public.notes enable row level security;

create policy "Users can view own notes" on public.notes for select using (auth.uid() = user_id);
create policy "Users can insert own notes" on public.notes for insert with check (auth.uid() = user_id);
create policy "Users can update own notes" on public.notes for update using (auth.uid() = user_id);
create policy "Users can delete own notes" on public.notes for delete using (auth.uid() = user_id);