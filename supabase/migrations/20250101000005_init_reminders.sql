-- 1. Create reminders table
create table public.personal_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  due_date date not null,
  due_time time not null,
  priority text check (priority in ('Low', 'Medium', 'High')) default 'Medium',
  is_completed boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reminders_user_id_idx on public.personal_reminders(user_id);

-- 2. Auto-update updated_at
create trigger reminders_set_updated_at
before update on public.personal_reminders
for each row execute function public.set_updated_at();

-- 3. Row Level Security (RLS)
alter table public.personal_reminders enable row level security;

create policy "Users can view own reminders" on public.personal_reminders for select using (auth.uid() = user_id);
create policy "Users can insert own reminders" on public.personal_reminders for insert with check (auth.uid() = user_id);
create policy "Users can update own reminders" on public.personal_reminders for update using (auth.uid() = user_id);
create policy "Users can delete own reminders" on public.personal_reminders for delete using (auth.uid() = user_id);