-- Developer: an extra role on top of author access. It alone manages the AI key,
-- author accounts and site diagnostics. Rows are only ever added from the database.
create table public.developers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.developers enable row level security;
revoke all on public.developers from anon, authenticated;
grant select on public.developers to authenticated;
grant select on public.developers to service_role;
create policy "Users see whether they are a developer" on public.developers
  for select to authenticated using (user_id = (select auth.uid()));

-- Roles are never written by the website itself.
revoke insert, update, delete, truncate on public.user_roles from anon, authenticated;

insert into public.developers (user_id)
select u.id from auth.users u join public.user_roles r on r.user_id = u.id
where lower(u.email) = 'thesage196@gmail.com' and r.role = 'author';

create or replace function private.require_developer()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.developers d where d.user_id = (select auth.uid())) then
    raise exception 'Developer access required' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.set_yakira_ai_key(p_actor_id uuid, p_secret text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  existing_secret_id uuid;
begin
  if p_secret is null or length(trim(p_secret)) < 25 then
    raise exception 'Invalid AI provider API key';
  end if;
  if not exists (select 1 from public.developers d where d.user_id = p_actor_id) then
    raise exception 'Developer access required' using errcode = '42501';
  end if;
  select s.id into existing_secret_id from vault.secrets s
  where s.name = 'YAKIRA_OPENAI_API_KEY' order by s.created_at desc limit 1;
  if existing_secret_id is null then
    perform vault.create_secret(trim(p_secret), 'YAKIRA_OPENAI_API_KEY', 'OpenAI API key for Yakira Springs character conversations');
  else
    perform vault.update_secret(existing_secret_id, trim(p_secret), 'YAKIRA_OPENAI_API_KEY', 'OpenAI API key for Yakira Springs character conversations');
  end if;
end;
$$;
revoke all on function public.set_yakira_ai_key(uuid, text) from public, anon, authenticated;
grant execute on function public.set_yakira_ai_key(uuid, text) to service_role;

create or replace function public.send_reader_room_message(p_text text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_text text := btrim(coalesce(p_text, ''));
  v_payload jsonb;
begin
  if v_uid is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if v_text = '' or char_length(v_text) > 1200 then
    raise exception 'Messages must be 1 to 1200 characters' using errcode = '22023';
  end if;
  select jsonb_build_object(
    'id', gen_random_uuid(), 'userId', p.id, 'username', p.username,
    'displayName', p.display_name, 'avatarPath', p.avatar_path,
    'role', case
      when exists (select 1 from public.developers d where d.user_id = p.id) then 'developer'
      when exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'author'::public.app_role) then 'author'
      else 'reader' end,
    'text', v_text, 'createdAt', now())
  into v_payload from public.profiles p where p.id = v_uid;
  if v_payload is null then raise exception 'Profile not found' using errcode = 'P0002'; end if;
  perform realtime.send(v_payload, 'reader-message', 'yakira-reader-room', true);
  return v_payload;
end;
$$;

create or replace function public.dev_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_today date := (now() at time zone 'utc')::date;
begin
  perform private.require_developer();
  return jsonb_build_object(
    'aiKey', public.yakira_ai_key_configured(),
    'messagesToday', (select coalesce(sum(messages), 0) from public.ai_usage where day = v_today),
    'siteLimit', (select site_daily from public.ai_limits limit 1),
    'openQuestions', (select count(*) from public.reader_questions where status = 'open'),
    'testPurchases', (select count(*) from public.purchases where is_test and status = 'completed'),
    'livePurchases', (select count(*) from public.purchases where not is_test and status = 'completed'),
    'charactersWithoutStory', (select coalesce(jsonb_agg(c.name order by c.name), '[]'::jsonb) from public.ai_characters c
      where c.is_active and not exists (select 1 from public.book_ai_sources s where s.book_id = c.book_id)),
    'charactersWithoutPicture', (select coalesce(jsonb_agg(c.name order by c.name), '[]'::jsonb) from public.ai_characters c
      where c.is_active and coalesce(c.avatar_path, '') = ''),
    'booksWithoutCover', (select coalesce(jsonb_agg(b.title order by b.title), '[]'::jsonb) from public.books b
      where b.is_published and coalesce(b.cover_path, '') = ''),
    'saleBooksWithoutFile', (select coalesce(jsonb_agg(b.title order by b.title), '[]'::jsonb) from public.books b
      where b.is_published and b.is_for_sale and not exists (select 1 from public.book_files f where f.book_id = b.id)),
    'people', (select coalesce(jsonb_agg(x order by x->>'joined' desc), '[]'::jsonb) from (
      select jsonb_build_object('id', u.id, 'email', u.email, 'name', p.display_name, 'joined', u.created_at,
        'lastSignIn', u.last_sign_in_at,
        'role', case when d.user_id is not null then 'developer' else coalesce(r.role::text, 'reader') end) as x
      from auth.users u
      left join public.profiles p on p.id = u.id
      left join public.user_roles r on r.user_id = u.id
      left join public.developers d on d.user_id = u.id
      order by u.created_at desc limit 200) t));
end;
$$;

create or replace function public.dev_set_author(p_user_id uuid, p_is_author boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_developer();
  if exists (select 1 from public.developers d where d.user_id = p_user_id) then
    raise exception 'A developer account cannot be changed here';
  end if;
  update public.user_roles set role = case when p_is_author then 'author'::public.app_role else 'reader'::public.app_role end
  where user_id = p_user_id;
  if not found then raise exception 'Account not found'; end if;
end;
$$;

create or replace function public.dev_reset_ai_usage()
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_developer();
  delete from public.ai_usage where day = (now() at time zone 'utc')::date;
end;
$$;

revoke all on function private.require_developer() from public, anon, authenticated;
revoke all on function public.dev_overview(), public.dev_set_author(uuid, boolean), public.dev_reset_ai_usage() from public, anon;
grant execute on function public.dev_overview(), public.dev_set_author(uuid, boolean), public.dev_reset_ai_usage() to authenticated;
