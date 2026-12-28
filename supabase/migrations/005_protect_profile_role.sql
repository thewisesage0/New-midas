-- ============================================================
-- SECURITY FIX: stop users giving themselves the admin role
-- "profiles_own_update" lets a user edit their own row, including "role".
-- Run this in the Supabase SQL Editor after 001-004.
-- ============================================================

-- Not "security definer": current_user must be the caller's database role.
-- The signup trigger, the SQL Editor and the service key are not limited.
create or replace function protect_profile_role()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') and not is_admin() then
    if tg_op = 'INSERT' and new.role <> 'reader' then
      raise exception 'Only an admin can set a role' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.role is distinct from old.role then
      raise exception 'Only an admin can change a role' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on profiles;
create trigger profiles_protect_role
before insert or update on profiles
for each row execute function protect_profile_role();
