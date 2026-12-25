-- safe to run even if you already ran the email script
grant select, insert, delete on public.plans to authenticated;
grant select, insert on public.sessions to authenticated;

alter table public.plans add column if not exists patient_email text;
alter table public.plans add column if not exists physio_email text;
alter table public.plans alter column physio_email set default (auth.jwt() ->> 'email');

drop policy if exists plans_add on public.plans;
create policy plans_add on public.plans for insert to authenticated
  with check (physio_id = auth.uid() and patient_id is null
    and patient_email is not null and physio_email = auth.jwt() ->> 'email');

drop policy if exists plans_read on public.plans;
create policy plans_read on public.plans for select to authenticated
  using (auth.uid() in (physio_id, patient_id)
    or (patient_id is null and lower(patient_email) = lower(auth.jwt() ->> 'email')));

create or replace function public.claim_my_plans() returns void
language sql security definer set search_path = '' as $$
  update public.plans set patient_id = auth.uid()
  where patient_id is null and physio_id <> auth.uid()
    and lower(patient_email) = lower(auth.jwt() ->> 'email');
$$;
revoke execute on function public.claim_my_plans() from public, anon;
grant execute on function public.claim_my_plans() to authenticated;
