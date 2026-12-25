create table history (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exercise text not null,
  reps int,
  score numeric,
  created_at timestamptz default now()
);
alter table history enable row level security;
create policy "read own" on history for select using (auth.uid() = user_id);
create policy "add own" on history for insert with check (auth.uid() = user_id);
