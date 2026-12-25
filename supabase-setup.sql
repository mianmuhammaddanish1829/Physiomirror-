create table public.plans (
  id uuid primary key default gen_random_uuid(),
  physio_id uuid not null default auth.uid() references auth.users on delete cascade,
  patient_id uuid references auth.users on delete set null,
  patient_name text not null,
  invite uuid not null unique default gen_random_uuid(),
  days_per_week int not null default 3 check (days_per_week between 1 and 7),
  items jsonb not null,
  created_at timestamptz not null default now()
);
create table public.sessions (
  id bigint generated always as identity primary key,
  plan_id uuid not null references public.plans on delete cascade,
  patient_id uuid not null default auth.uid() references auth.users on delete cascade,
  exercise text not null,
  reps int not null, score int not null, range int,
  pain_before int, pain_after int,
  created_at timestamptz not null default now()
);
alter table public.plans enable row level security;
alter table public.sessions enable row level security;

create policy plans_read on public.plans for select to authenticated
  using (auth.uid() in (physio_id, patient_id));
create policy plans_add on public.plans for insert to authenticated
  with check (physio_id = auth.uid() and patient_id is null);
create policy plans_remove on public.plans for delete to authenticated
  using (physio_id = auth.uid());
create policy sessions_read on public.sessions for select to authenticated
  using (exists (select 1 from public.plans p where p.id = plan_id and auth.uid() in (p.physio_id, p.patient_id)));
create policy sessions_add on public.sessions for insert to authenticated
  with check (patient_id = auth.uid() and exists
    (select 1 from public.plans p where p.id = plan_id and p.patient_id = auth.uid()));

-- a patient joins a plan with the invite code; each link works for one account
create function public.claim_plan(code uuid) returns boolean
language sql security definer set search_path = '' as $$
  with u as (
    update public.plans set patient_id = auth.uid()
    where invite = code and patient_id is null and physio_id <> auth.uid()
    returning 1
  ) select exists (select 1 from u);
$$;
revoke execute on function public.claim_plan(uuid) from public, anon;
grant execute on function public.claim_plan(uuid) to authenticated;
