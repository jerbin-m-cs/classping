-- 1. Create user_preferences table
create table public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email_notifications boolean default true,
  push_notifications boolean default true,
  class_reminders boolean default true,
  reminder_timing_minutes integer default 5,
  updated_at timestamptz not null default now()
);

-- 2. Auto-update updated_at
create trigger user_prefs_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

-- 3. Auto-create preferences on signup (Trigger)
create or replace function public.handle_new_user_preferences()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_profile_created_add_prefs
after insert on public.profiles
for each row execute function public.handle_new_user_preferences();

-- 4. Row Level Security (RLS)
alter table public.user_preferences enable row level security;
create policy "Users can view own preferences" on public.user_preferences for select using (auth.uid() = user_id);
create policy "Users can update own preferences" on public.user_preferences for update using (auth.uid() = user_id);