alter table public.plans add column patient_email text;
alter table public.plans add column physio_email text;
alter table public.plans alter column physio_email set default (auth.jwt() ->> 'email');

drop policy plans_add on public.plans;
create policy plans_add on public.plans for insert to authenticated
  with check (physio_id = auth.uid() and patient_id is null
    and patient_email is not null and physio_email = auth.jwt() ->> 'email');

-- only the invited email address can join
create or replace function public.claim_plan(code uuid) returns boolean
language sql security definer set search_path = '' as $$
  with u as (
    update public.plans set patient_id = auth.uid()
    where invite = code and patient_id is null and physio_id <> auth.uid()
      and (patient_email is null or lower(patient_email) = lower(auth.jwt() ->> 'email'))
    returning 1
  ) select exists (select 1 from u);
$$;
