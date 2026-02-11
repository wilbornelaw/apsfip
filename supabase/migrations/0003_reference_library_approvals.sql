-- Reference Library approvals workflow

do $$ begin
  create type work_request_type as enum ('add', 'delete');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type approval_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null;
end $$;

create table if not exists public.work_change_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  request_type work_request_type not null,
  status approval_status not null default 'pending',
  requested_by uuid not null references public.profiles(id) on delete restrict,
  work_id uuid references public.works(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  customer_reason text,
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint work_change_requests_delete_requires_work_id check (
    request_type <> 'delete' or status <> 'pending' or work_id is not null
  )
);

create index if not exists idx_work_change_requests_org on public.work_change_requests(org_id);
create index if not exists idx_work_change_requests_status on public.work_change_requests(status);
create index if not exists idx_work_change_requests_type on public.work_change_requests(request_type);
create index if not exists idx_work_change_requests_requested_by on public.work_change_requests(requested_by);

drop trigger if exists trg_work_change_requests_updated_at on public.work_change_requests;
create trigger trg_work_change_requests_updated_at
before update on public.work_change_requests
for each row execute function public.set_updated_at();

alter table public.work_change_requests enable row level security;

-- Customers can see requests in their own organization, admins can see all.
drop policy if exists work_change_requests_select on public.work_change_requests;
create policy work_change_requests_select on public.work_change_requests
for select to authenticated
using (public.app_is_admin() or org_id = public.app_org_id());

-- Customers can submit pending requests for their own org and own identity; admins can also insert.
drop policy if exists work_change_requests_insert on public.work_change_requests;
create policy work_change_requests_insert on public.work_change_requests
for insert to authenticated
with check (
  public.app_is_admin()
  or (
    org_id = public.app_org_id()
    and requested_by = auth.uid()
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  )
);

-- Only admins can update review outcomes.
drop policy if exists work_change_requests_update_admin on public.work_change_requests;
create policy work_change_requests_update_admin on public.work_change_requests
for update to authenticated
using (public.app_is_admin())
with check (public.app_is_admin());

drop policy if exists work_change_requests_delete_admin on public.work_change_requests;
create policy work_change_requests_delete_admin on public.work_change_requests
for delete to authenticated
using (public.app_is_admin());

-- Tighten works permissions: customer can read only; admin can mutate.
drop policy if exists works_crud on public.works;

drop policy if exists works_select on public.works;
create policy works_select on public.works
for select to authenticated
using (public.app_is_admin() or org_id = public.app_org_id());

drop policy if exists works_mutate_admin on public.works;
create policy works_mutate_admin on public.works
for all to authenticated
using (public.app_is_admin())
with check (public.app_is_admin());
