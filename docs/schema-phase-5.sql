-- MedTrack doctor website, Phase 5: saves a whole prescription, or nothing.
-- Run in the Supabase SQL Editor after docs/schema.sql. Running it again is safe.
begin;

create or replace function public.save_prescription(
  p_id             text,
  p_doctor_id      text,
  p_issue_date     date,
  p_patient_id     text,   -- null means a new patient
  p_phone          text,
  p_email          text,
  p_name           text,   -- used only for a new patient
  p_gender         text,   -- used only for a new patient
  p_patient_age    integer,
  p_follow_up_date date,
  p_medicines      jsonb,  -- a list, in the order typed
  p_advices        jsonb   -- a list of texts, can be empty
)
returns text language plpgsql set search_path = ''
as $$
declare
  v_patient_id text;
begin
  -- 1. Save pressed twice: the second call waits here until the first one ends.
  perform pg_advisory_xact_lock(hashtextextended(p_id, 0));
  if exists (select 1 from public.prescriptions where id = p_id) then
    return 'already-saved';
  end if;

  if coalesce(jsonb_array_length(p_medicines), 0) = 0 then
    raise exception 'A prescription needs at least one medicine';
  end if;

  -- 2. The patient.
  if p_patient_id is null then
    -- The ID (P-0001) is made by the table itself.
    insert into public.patients (phone, email, name, gender)
    values (p_phone, p_email, p_name, p_gender)
    returning id into v_patient_id;
  else
    -- coalesce keeps the old value and uses the new one only if the old one is empty.
    update public.patients
    set phone = coalesce(phone, p_phone),
        email = coalesce(email, p_email)
    where id = p_patient_id
      and (phone is null or p_phone is null or phone = p_phone)
      and (email is null or p_email is null or email = p_email)
    returning id into v_patient_id;

    -- No row: the patient got a different phone or email a moment ago.
    if v_patient_id is null then
      raise exception 'The patient was changed' using errcode = 'MT001';
    end if;
  end if;

  -- 3. The prescription.
  insert into public.prescriptions
    (id, doctor_id, patient_id, issue_date, patient_age, follow_up_date)
  values
    (p_id, p_doctor_id, v_patient_id, p_issue_date, p_patient_age, p_follow_up_date);

  -- 4. Medicines and advice. "with ordinality" numbers the list 1, 2, 3 ...
  insert into public.prescription_medicines
    (prescription_id, position, name, strength, morning, noon, night, meal_timing, days)
  select p_id, m.place::integer, m.item ->> 'name', m.item ->> 'strength',
         (m.item ->> 'morning')::numeric, (m.item ->> 'noon')::numeric,
         (m.item ->> 'night')::numeric, m.item ->> 'meal_timing',
         (m.item ->> 'days')::integer
  from jsonb_array_elements(p_medicines) with ordinality as m (item, place);

  insert into public.prescription_advices (prescription_id, position, text)
  select p_id, a.place::integer, a.item
  from jsonb_array_elements_text(coalesce(p_advices, '[]'::jsonb)) with ordinality as a (item, place);

  return 'saved';
end;
$$;

-- Only our server's secret key (service_role) may call it.
revoke execute on function public.save_prescription(
  text, text, date, text, text, text, text, text, integer, date, jsonb, jsonb
) from public, anon, authenticated;
grant execute on function public.save_prescription(
  text, text, date, text, text, text, text, text, integer, date, jsonb, jsonb
) to service_role;

commit;

-- Tell the Supabase API about the new function now.
notify pgrst, 'reload schema';

-- Expect 1 row: public_access = false, server_access = true.
select
  p.proname as function_name,
  has_function_privilege('anon', p.oid, 'execute')
    or has_function_privilege('authenticated', p.oid, 'execute') as public_access,
  has_function_privilege('service_role', p.oid, 'execute') as server_access
from pg_proc as p
where p.pronamespace = 'public'::regnamespace and p.proname = 'save_prescription';
