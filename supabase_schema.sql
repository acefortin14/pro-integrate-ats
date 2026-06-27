-- Pro Integrate ATS starter schema for Supabase/PostgreSQL
-- Safe starter script: uses CREATE TABLE IF NOT EXISTS and does not drop existing tables.

create extension if not exists pgcrypto;

create table if not exists ats_users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text unique not null,
  role text not null check (role in ('Admin', 'Recruitment Manager', 'Sales & Operations', 'Recruiter')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  account_owner text,
  status text not null default 'Active',
  created_at timestamptz not null default now()
);

create table if not exists client_requirements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  role_title text not null,
  openings integer not null default 1,
  salary_min numeric(14,2) default 0,
  salary_max numeric(14,2) default 0,
  placement_fee_percent numeric(8,2) default 0,
  admin_fee_percent numeric(8,2) default 0,
  budget numeric(14,2) default 0,
  probability_percent numeric(8,2) default 0,
  forecast_close_date date,
  status text not null default 'Open',
  jd_file_path text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists candidates (
  id uuid primary key default gen_random_uuid(),
  candidate_name text not null,
  email text,
  phone text,
  source text,
  client_id uuid references clients(id) on delete set null,
  requirement_id uuid references client_requirements(id) on delete set null,
  recruiter_id uuid references ats_users(id) on delete set null,
  stage text not null default 'New',
  current_salary numeric(14,2) default 0,
  expected_salary numeric(14,2) default 0,
  placement_fee numeric(14,2) default 0,
  duplicate_flag boolean not null default false,
  cv_file_path text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists candidates_email_idx on candidates(lower(email));
create index if not exists candidates_phone_idx on candidates(phone);
create index if not exists candidates_stage_idx on candidates(stage);
create index if not exists candidates_recruiter_idx on candidates(recruiter_id);

create table if not exists revenue_records (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  requirement_id uuid references client_requirements(id) on delete set null,
  label text not null,
  forecasted_revenue numeric(14,2) default 0,
  actual_revenue numeric(14,2) default 0,
  probability_percent numeric(8,2) default 0,
  revenue_date date,
  owner text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references ats_users(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

-- Suggested Supabase Storage buckets:
-- 1. ats-cv-files for candidate CVs
-- 2. ats-jd-files for client JDs
-- Store the storage object path in candidates.cv_file_path and client_requirements.jd_file_path.
