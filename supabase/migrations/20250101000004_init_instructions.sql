-- 1. Create instructions table
create table public.instructions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  subject_id uuid references public.subjects(id) on delete cascade, -- Nullable for General Instructions
  title text not null,
  content text,
  due_date date,
  is_pinned boolean default false,
  is_completed boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index instructions_user_id_idx on public.instructions(user_id);

-- 2. Auto-update updated_at
create trigger instructions_set_updated_at
before update on public.instructions
for each row execute function public.set_updated_at();

-- 3. Row Level Security (RLS)
alter table public.instructions enable row level security;

create policy "Users can view own instructions" on public.instructions for select using (auth.uid() = user_id);
create policy "Users can insert own instructions" on public.instructions for insert with check (auth.uid() = user_id);
create policy "Users can update own instructions" on public.instructions for update using (auth.uid() = user_id);
create policy "Users can delete own instructions" on public.instructions for delete using (auth.uid() = user_id);