-- Reader Room messages are built and broadcast by the database, so the sender's
-- identity and author status can't be forged by a client.
create or replace function public.send_reader_room_message(p_text text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_text text := btrim(coalesce(p_text, ''));
  v_payload jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if v_text = '' or char_length(v_text) > 1200 then
    raise exception 'Messages must be 1 to 1200 characters' using errcode = '22023';
  end if;

  select jsonb_build_object(
    'id', gen_random_uuid(),
    'userId', p.id,
    'username', p.username,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'role', case when exists (
      select 1 from public.user_roles r where r.user_id = p.id and r.role = 'author'::public.app_role
    ) then 'author' else 'reader' end,
    'text', v_text,
    'createdAt', now()
  )
  into v_payload
  from public.profiles p
  where p.id = v_uid;

  if v_payload is null then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  perform realtime.send(v_payload, 'reader-message', 'yakira-reader-room', true);
  return v_payload;
end;
$$;

revoke all on function public.send_reader_room_message(text) from public, anon;
grant execute on function public.send_reader_room_message(text) to authenticated;

-- Readers may not use the author's name.
create or replace function private.reserve_author_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_author boolean;
  v_taken boolean;
begin
  v_is_author := exists (
    select 1 from public.user_roles r where r.user_id = new.id and r.role = 'author'::public.app_role
  ) or exists (
    select 1 from auth.users u
    join private.author_email_allowlist a on lower(a.email) = lower(u.email)
    where u.id = new.id
  );
  if v_is_author then return new; end if;

  v_taken := regexp_replace(lower(new.display_name), '[^a-z]', '', 'g') like '%yakira%'
          or regexp_replace(lower(new.username), '[^a-z]', '', 'g') like '%yakira%';
  if not v_taken then return new; end if;

  if tg_op = 'UPDATE' then
    raise exception 'That name is reserved for the author.' using errcode = '23514';
  end if;
  -- Never block sign-up; give the new reader a neutral name instead.
  new.username := 'reader_' || left(replace(new.id::text, '-', ''), 8);
  new.display_name := 'Reader';
  return new;
end;
$$;

revoke all on function private.reserve_author_name() from public, anon, authenticated;

create trigger profiles_reserve_author_name
before insert or update of username, display_name on public.profiles
for each row execute function private.reserve_author_name();
