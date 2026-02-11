-- Customer lifecycle controls: ban/unban/delete support

alter table public.profiles
  add column if not exists is_banned boolean not null default false,
  add column if not exists banned_reason text,
  add column if not exists banned_at timestamptz,
  add column if not exists banned_by uuid;

create index if not exists idx_profiles_is_banned on public.profiles(is_banned);

-- Prevent non-admin users from changing protected profile fields.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
as $$
declare
  r text;
begin
  select p.role into r from public.profiles p where p.id = auth.uid();
  if r is null then
    return new;
  end if;

  if r <> 'admin' and auth.uid() = old.id then
    if new.role is distinct from old.role then
      raise exception 'role is admin-only';
    end if;
    if new.org_id is distinct from old.org_id then
      raise exception 'org assignment is admin-only';
    end if;
    if new.is_banned is distinct from old.is_banned then
      raise exception 'ban state is admin-only';
    end if;
    if new.banned_reason is distinct from old.banned_reason then
      raise exception 'ban state is admin-only';
    end if;
    if new.banned_at is distinct from old.banned_at then
      raise exception 'ban state is admin-only';
    end if;
    if new.banned_by is distinct from old.banned_by then
      raise exception 'ban state is admin-only';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_update on public.profiles;
create trigger trg_profiles_guard_update
before update on public.profiles
for each row execute function public.guard_profile_update();

