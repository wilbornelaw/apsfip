-- anti-piracy-portal: schema + RLS
-- Apply in Supabase SQL editor or via migration tooling.

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type platform_category as enum ('SOCIAL','SEARCH','HOSTING','APP_STORE','WEBSITE','OTHER');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type case_status as enum ('submitted','pending','removed','rejected','counter_notice','appealed','closed');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type case_type as enum ('MOVIE_TV','MUSIC_AUDIO','SOFTWARE_GAME','IMAGE_PHOTO','ARTICLE_TEXT','OTHER');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type template_channel as enum ('EMAIL','WEBFORM','DMCA_GENERIC');
exception when duplicate_object then null;
end $$;

-- Core tables
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid references public.organizations(id) on delete set null,
  full_name text,
  role text not null check (role in ('customer','admin')) default 'customer',
  created_at timestamptz not null default now()
);

-- Helper functions for RLS (read-only)
-- NOTE: these must be created after public.profiles exists.
create or replace function public.app_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

create or replace function public.app_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.org_id from public.profiles p where p.id = auth.uid();
$$;

create table if not exists public.platforms (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category platform_category not null,
  icon_key text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.works (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  work_type case_type not null,
  author text,
  release_date date,
  ownership_basis text,
  reference_urls text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  case_number text unique,
  status case_status not null default 'submitted',
  case_type case_type not null,
  platform_id uuid not null references public.platforms(id) on delete restrict,
  platform_name_snapshot text not null,
  platform_category_snapshot platform_category not null,
  platform_icon_key_snapshot text,
  work_ids uuid[] not null default '{}',
  reported_urls text[] not null,
  description text,
  claimant_name text,
  claimant_email text,
  claimant_company text,
  jurisdiction text,
  attachments jsonb not null default '[]'::jsonb,
  admin_notes text,
  rejection_reason text,
  platform_response text,
  counter_notice_summary text,
  deadline_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cases_reported_urls_min1 check (array_length(reported_urls, 1) >= 1),
  constraint cases_case_number_status check (
    (case_number is null and status = 'submitted')
    or
    (case_number is not null and status <> 'submitted')
  ),
  constraint cases_rejected_requires_reason check (
    status <> 'rejected' or rejection_reason is not null
  ),
  constraint cases_counter_notice_requires_fields check (
    status <> 'counter_notice' or (counter_notice_summary is not null and deadline_date is not null)
  )
);

create table if not exists public.notice_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel template_channel not null,
  subject text,
  body text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_role text,
  org_id uuid,
  case_id uuid,
  action text not null,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Counter table for case number assignment (AP-YYYY-000001)
create table if not exists public.case_number_counters (
  year int primary key,
  last_value int not null,
  updated_at timestamptz not null default now()
);

-- updated_at triggers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_cases_updated_at on public.cases;
create trigger trg_cases_updated_at
before update on public.cases
for each row execute function public.set_updated_at();

drop trigger if exists trg_templates_updated_at on public.notice_templates;
create trigger trg_templates_updated_at
before update on public.notice_templates
for each row execute function public.set_updated_at();

-- Lock case_number once set
create or replace function public.lock_case_number()
returns trigger
language plpgsql
as $$
begin
  if old.case_number is not null and new.case_number is distinct from old.case_number then
    raise exception 'case_number is locked once assigned';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_cases_lock_case_number on public.cases;
create trigger trg_cases_lock_case_number
before update on public.cases
for each row execute function public.lock_case_number();

-- Prevent customer edits of admin-only fields (and prevent changing platform after submit)
create or replace function public.guard_customer_case_update()
returns trigger
language plpgsql
as $$
declare
  r text;
begin
  select p.role into r from public.profiles p where p.id = auth.uid();
  if r is null then
    -- unauthenticated (or service role) handled by RLS / bypass
    return new;
  end if;

  if r <> 'admin' then
    if old.org_id <> new.org_id then raise exception 'org_id cannot be changed'; end if;
    if old.created_by <> new.created_by then raise exception 'created_by cannot be changed'; end if;
    if new.case_number is not null then raise exception 'case_number is admin-only'; end if;
    if new.status <> old.status then raise exception 'status is admin-only beyond submitted'; end if;
    if old.status <> 'submitted' then raise exception 'case edits are locked after submitted'; end if;

    if new.platform_id <> old.platform_id then raise exception 'platform cannot be changed'; end if;
    if new.platform_name_snapshot <> old.platform_name_snapshot then raise exception 'platform snapshot cannot be changed'; end if;
    if new.platform_category_snapshot <> old.platform_category_snapshot then raise exception 'platform snapshot cannot be changed'; end if;
    if new.platform_icon_key_snapshot is distinct from old.platform_icon_key_snapshot then
      raise exception 'platform snapshot cannot be changed';
    end if;

    if new.admin_notes is distinct from old.admin_notes then raise exception 'admin_notes is admin-only'; end if;
    if new.rejection_reason is distinct from old.rejection_reason then raise exception 'rejection_reason is admin-only'; end if;
    if new.platform_response is distinct from old.platform_response then raise exception 'platform_response is admin-only'; end if;
    if new.counter_notice_summary is distinct from old.counter_notice_summary then
      raise exception 'counter_notice fields are admin-only';
    end if;
    if new.deadline_date is distinct from old.deadline_date then
      raise exception 'counter_notice fields are admin-only';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_cases_guard_customer_update on public.cases;
create trigger trg_cases_guard_customer_update
before update on public.cases
for each row execute function public.guard_customer_case_update();

-- Make audit logs immutable
create or replace function public.block_audit_log_mutations()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs are immutable';
end;
$$;

drop trigger if exists trg_audit_logs_no_update on public.audit_logs;
create trigger trg_audit_logs_no_update
before update on public.audit_logs
for each row execute function public.block_audit_log_mutations();

drop trigger if exists trg_audit_logs_no_delete on public.audit_logs;
create trigger trg_audit_logs_no_delete
before delete on public.audit_logs
for each row execute function public.block_audit_log_mutations();

-- Auto-create profile on new auth user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Indexes
create index if not exists idx_profiles_org on public.profiles(org_id);
create index if not exists idx_works_org on public.works(org_id);
create index if not exists idx_cases_org on public.cases(org_id);
create index if not exists idx_cases_status on public.cases(status);
create index if not exists idx_cases_platform on public.cases(platform_id);
create index if not exists idx_cases_deadline on public.cases(deadline_date);
create index if not exists idx_audit_logs_case on public.audit_logs(case_id);
create index if not exists idx_audit_logs_org on public.audit_logs(org_id);

-- RLS
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.platforms enable row level security;
alter table public.works enable row level security;
alter table public.cases enable row level security;
alter table public.notice_templates enable row level security;
alter table public.audit_logs enable row level security;
alter table public.case_number_counters enable row level security;

-- Organizations
drop policy if exists org_select_admin on public.organizations;
create policy org_select_admin on public.organizations
for select to authenticated
using (public.app_is_admin() or id = public.app_org_id());

drop policy if exists org_mutate_admin on public.organizations;
create policy org_mutate_admin on public.organizations
for all to authenticated
using (public.app_is_admin())
with check (public.app_is_admin());

-- Profiles
drop policy if exists profiles_select_self_or_admin on public.profiles;
create policy profiles_select_self_or_admin on public.profiles
for select to authenticated
using (public.app_is_admin() or id = auth.uid());

drop policy if exists profiles_update_self_or_admin on public.profiles;
create policy profiles_update_self_or_admin on public.profiles
for update to authenticated
using (public.app_is_admin() or id = auth.uid())
with check (public.app_is_admin() or id = auth.uid());

-- Platforms
drop policy if exists platforms_select on public.platforms;
create policy platforms_select on public.platforms
for select to authenticated
using (public.app_is_admin() or is_active = true);

drop policy if exists platforms_mutate_admin on public.platforms;
create policy platforms_mutate_admin on public.platforms
for all to authenticated
using (public.app_is_admin())
with check (public.app_is_admin());

-- Works
drop policy if exists works_crud on public.works;
create policy works_crud on public.works
for all to authenticated
using (public.app_is_admin() or org_id = public.app_org_id())
with check (public.app_is_admin() or org_id = public.app_org_id());

-- Cases
drop policy if exists cases_select on public.cases;
create policy cases_select on public.cases
for select to authenticated
using (public.app_is_admin() or org_id = public.app_org_id());

drop policy if exists cases_insert on public.cases;
create policy cases_insert on public.cases
for insert to authenticated
with check (public.app_is_admin() or org_id = public.app_org_id());

drop policy if exists cases_update on public.cases;
create policy cases_update on public.cases
for update to authenticated
using (public.app_is_admin() or org_id = public.app_org_id())
with check (public.app_is_admin() or org_id = public.app_org_id());

drop policy if exists cases_delete_admin on public.cases;
create policy cases_delete_admin on public.cases
for delete to authenticated
using (public.app_is_admin());

-- Notice templates
drop policy if exists templates_select on public.notice_templates;
create policy templates_select on public.notice_templates
for select to authenticated
using (public.app_is_admin() or is_active = true);

drop policy if exists templates_mutate_admin on public.notice_templates;
create policy templates_mutate_admin on public.notice_templates
for all to authenticated
using (public.app_is_admin())
with check (public.app_is_admin());

-- Audit logs
drop policy if exists audit_select on public.audit_logs;
create policy audit_select on public.audit_logs
for select to authenticated
using (public.app_is_admin() or org_id = public.app_org_id());

drop policy if exists audit_insert_admin on public.audit_logs;
create policy audit_insert_admin on public.audit_logs
for insert to authenticated
with check (public.app_is_admin());

-- Case number counters (admin only; service role bypasses RLS)
drop policy if exists counters_admin on public.case_number_counters;
create policy counters_admin on public.case_number_counters
for all to authenticated
using (public.app_is_admin())
with check (public.app_is_admin());

-- Storage policies for bucket "ap-evidence" (private)
-- Note: Supabase Storage tables are owned by a dedicated role in many projects.
-- If your SQL runner isn't the table owner, altering storage.objects / creating policies will fail.
-- This block attempts to apply the policies, but will NOT fail the migration if privileges are missing.
do $$
declare
  ok boolean := true;
begin
  begin
    execute 'alter table storage.objects enable row level security';
  exception when insufficient_privilege then
    ok := false;
    raise notice 'Skipping storage.objects RLS/policies (insufficient privileges). Configure these in Supabase Storage Policies UI.';
  when undefined_table then
    ok := false;
    raise notice 'Skipping storage.objects RLS/policies (storage schema not available).';
  end;

  if ok then
    begin
      execute 'drop policy if exists ap_evidence_read on storage.objects';
      execute $p$
        create policy ap_evidence_read on storage.objects
        for select to authenticated
        using (
          bucket_id = 'ap-evidence'
          and (
            public.app_is_admin()
            or name like ('org/' || public.app_org_id()::text || '/%')
          )
        )
      $p$;

      execute 'drop policy if exists ap_evidence_insert on storage.objects';
      execute $p$
        create policy ap_evidence_insert on storage.objects
        for insert to authenticated
        with check (
          bucket_id = 'ap-evidence'
          and (
            public.app_is_admin()
            or name like ('org/' || public.app_org_id()::text || '/%')
          )
        )
      $p$;

      execute 'drop policy if exists ap_evidence_update on storage.objects';
      execute $p$
        create policy ap_evidence_update on storage.objects
        for update to authenticated
        using (
          bucket_id = 'ap-evidence'
          and (
            public.app_is_admin()
            or name like ('org/' || public.app_org_id()::text || '/%')
          )
        )
        with check (
          bucket_id = 'ap-evidence'
          and (
            public.app_is_admin()
            or name like ('org/' || public.app_org_id()::text || '/%')
          )
        )
      $p$;

      execute 'drop policy if exists ap_evidence_delete on storage.objects';
      execute $p$
        create policy ap_evidence_delete on storage.objects
        for delete to authenticated
        using (
          bucket_id = 'ap-evidence'
          and (
            public.app_is_admin()
            or name like ('org/' || public.app_org_id()::text || '/%')
          )
        )
      $p$;
    exception when insufficient_privilege then
      raise notice 'Skipping storage.objects policies (insufficient privileges). Configure these in Supabase Storage Policies UI.';
    end;
  end if;
end $$;
