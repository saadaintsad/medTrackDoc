-- MedTrack doctor website: database setup.
-- Run once in the Supabase SQL Editor. All or nothing: if one line fails, nothing is saved.
begin;

-- 1. PASSWORD TOOLS -----------------------------------------------------
-- pgcrypto gives us crypt() and gen_salt() for hashing passwords.
create extension if not exists pgcrypto with schema extensions;

-- 2. ID NUMBERS ---------------------------------------------------------
-- A sequence is a counter that never gives the same number twice,
-- even if two doctors ask at the same moment.
create sequence public.patient_number_seq start 1;
create sequence public.prescription_number_seq start 1001;

-- Makes P-0001, P-0002 ... (after P-9999 it continues with P-10000).
create function public.next_patient_id()
returns text language sql set search_path = ''
as $$
  select 'P-' || case when n < 10000 then lpad(n::text, 4, '0') else n::text end
  from (select nextval('public.patient_number_seq') as n) as counter;
$$;

-- Reserves RX-1001, RX-1002 ... Called when the form opens.
-- If the doctor leaves without saving, that number is skipped. That is fine.
create function public.reserve_prescription_id()
returns text language sql set search_path = ''
as $$
  select 'RX-' || nextval('public.prescription_number_seq')::text;
$$;

-- 3. TABLES -------------------------------------------------------------
create table public.doctors (
  id            text primary key,
  username      text not null unique,
  -- Bcrypt hashes start with $2. This refuses a plain password by mistake.
  password_hash text not null constraint doctors_password_is_hashed check (password_hash like '$2%'),
  name          text not null,
  speciality    text not null,
  degrees       text not null,
  workplace     text not null
);

create table public.patients (
  id     text primary key default public.next_patient_id(),
  -- unique still allows many empty (null) values.
  phone  text unique constraint patients_phone_format check (phone ~ '^01[0-9]{9}$'),
  email  text unique constraint patients_email_format
         check (email = lower(email) and email ~ '^[^[:space:]@]+@[^[:space:]@]+$'),
  name   text not null constraint patients_name_not_blank check (trim(name) <> ''),
  gender text not null constraint patients_gender_valid check (gender in ('Male', 'Female', 'Other')),
  constraint patients_phone_or_email check (phone is not null or email is not null)
);

create table public.prescriptions (
  id             text primary key default public.reserve_prescription_id()
                 constraint prescriptions_id_format check (id ~ '^RX-[0-9]{4,}$'),
  doctor_id      text not null references public.doctors (id),
  patient_id     text not null references public.patients (id),
  -- Today in Bangladesh. The server clock is UTC, which is 6 hours behind.
  issue_date     date not null default (now() at time zone 'Asia/Dhaka')::date,
  patient_age    integer not null constraint prescriptions_age_valid check (patient_age between 0 and 130),
  follow_up_date date constraint prescriptions_follow_up_after_issue check (follow_up_date > issue_date),
  -- Exact save time, to sort prescriptions from the same day.
  created_at     timestamptz not null default now()
);

create table public.prescription_medicines (
  id              bigint generated always as identity primary key,
  -- cascade: a medicine cannot exist without its prescription.
  prescription_id text not null references public.prescriptions (id) on delete cascade,
  -- 1, 2, 3 ... the order the doctor typed them.
  position        integer not null constraint medicines_position_valid check (position >= 1),
  name            text not null constraint medicines_name_not_blank check (trim(name) <> ''),
  strength        text constraint medicines_strength_not_blank check (trim(strength) <> ''),
  -- numeric stores 0.5 exactly.
  morning         numeric not null,
  noon            numeric not null,
  night           numeric not null,
  meal_timing     text constraint medicines_meal_timing_valid check (meal_timing in ('before', 'after')),
  days            integer not null constraint medicines_days_valid check (days >= 1),
  constraint medicines_dose_not_negative check (morning >= 0 and noon >= 0 and night >= 0),
  constraint medicines_dose_above_zero check (morning > 0 or noon > 0 or night > 0),
  -- Whole or half tablets only: 0.5, 1, 1.5 ...
  constraint medicines_dose_half_steps
    check (mod(morning, 0.5) = 0 and mod(noon, 0.5) = 0 and mod(night, 0.5) = 0),
  constraint medicines_position_unique unique (prescription_id, position)
);

create table public.prescription_advices (
  id              bigint generated always as identity primary key,
  prescription_id text not null references public.prescriptions (id) on delete cascade,
  position        integer not null constraint advices_position_valid check (position >= 1),
  text            text not null constraint advices_text_not_blank check (trim(text) <> ''),
  constraint advices_position_unique unique (prescription_id, position)
);

-- 4. INDEXES ------------------------------------------------------------
-- Like the index of a book: faster searching. Primary keys and unique
-- columns (phone, email, username, position) already have one.
create index prescriptions_patient_idx on public.prescriptions (patient_id, issue_date desc);
create index prescriptions_doctor_idx on public.prescriptions (doctor_id);

-- 5. LOGIN CHECK (used in Phase 3) --------------------------------------
-- Right username and password: returns the doctor. Otherwise: no rows.
-- The hash itself is never returned.
create function public.check_doctor_login(p_username text, p_password text)
returns table (id text, username text, name text, speciality text, degrees text, workplace text)
language sql stable set search_path = ''
as $$
  select d.id, d.username, d.name, d.speciality, d.degrees, d.workplace
  from public.doctors as d
  where d.username = p_username
    and d.password_hash = extensions.crypt(p_password, d.password_hash);
$$;

-- 6. SECURITY -----------------------------------------------------------
-- Lock 1: RLS on, with no policies, so no public rows are visible.
alter table public.doctors                enable row level security;
alter table public.patients               enable row level security;
alter table public.prescriptions          enable row level security;
alter table public.prescription_medicines enable row level security;
alter table public.prescription_advices   enable row level security;

-- Lock 2: remove every permission from the public roles.
-- anon = not logged in, authenticated = logged in with Supabase's own login.
revoke all on table public.doctors, public.patients, public.prescriptions,
  public.prescription_medicines, public.prescription_advices
  from public, anon, authenticated;
revoke all on sequence public.patient_number_seq, public.prescription_number_seq
  from public, anon, authenticated;
-- PostgreSQL lets everyone call a new function, so this must be removed too.
revoke execute on function public.next_patient_id(), public.reserve_prescription_id(),
  public.check_doctor_login(text, text)
  from public, anon, authenticated;

-- Our server: service_role is the role behind the secret key.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.doctors, public.patients,
  public.prescriptions, public.prescription_medicines, public.prescription_advices
  to service_role;
grant usage on sequence public.patient_number_seq, public.prescription_number_seq to service_role;
grant execute on function public.next_patient_id(), public.reserve_prescription_id(),
  public.check_doctor_login(text, text)
  to service_role;

-- 7. THE THREE MADE-UP DOCTORS ------------------------------------------
-- Demo passwords only. The table stores the hash, not the password.
insert into public.doctors (id, username, password_hash, name, speciality, degrees, workplace) values
  ('doc-001', 'doc-001', extensions.crypt('d0001', extensions.gen_salt('bf')),
   'Dr. Farhana Kabir', 'Medicine', 'MBBS, FCPS (Medicine)', 'Demo General Hospital, Room 204'),
  ('doc-002', 'doc-002', extensions.crypt('d0002', extensions.gen_salt('bf')),
   'Dr. Tanvir Hasan', 'Cardiology', 'MBBS, MD (Cardiology)', 'Demo General Hospital, Room 305'),
  ('doc-003', 'doc-003', extensions.crypt('d0003', extensions.gen_salt('bf')),
   'Dr. Nusrat Alam', 'Orthopaedics', 'MBBS, MS (Orthopaedics)', 'Demo General Hospital, Room 112');

commit;

-- 8. RESULT -------------------------------------------------------------
-- Expect 5 rows: rls_on = true, public_access = false, server_access = true.
select
  c.relname as table_name,
  c.relrowsecurity as rls_on,
  has_table_privilege('anon', c.oid, 'select, insert, update, delete')
    or has_table_privilege('authenticated', c.oid, 'select, insert, update, delete') as public_access,
  has_table_privilege('service_role', c.oid, 'select')
    and has_table_privilege('service_role', c.oid, 'insert')
    and has_table_privilege('service_role', c.oid, 'update')
    and has_table_privilege('service_role', c.oid, 'delete') as server_access
from pg_class as c
where c.relnamespace = 'public'::regnamespace
  and c.relname in ('doctors', 'patients', 'prescriptions', 'prescription_medicines', 'prescription_advices')
order by c.relname;
