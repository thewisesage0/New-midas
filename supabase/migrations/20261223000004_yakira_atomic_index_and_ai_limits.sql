-- Replace a book's indexed manuscript in one transaction: it all lands or nothing changes.
-- security invoker, so the existing author-only RLS policies still apply.
create or replace function public.replace_book_manuscript(
  p_book_id uuid, p_storage_path text, p_file_name text, p_mime_type text,
  p_chapter_count integer, p_spoiler_safe boolean, p_chapters jsonb)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old_path text;
begin
  if not private.has_role('author'::public.app_role, auth.uid()) then
    raise exception 'Author access required' using errcode = '42501';
  end if;
  if coalesce(jsonb_array_length(p_chapters), 0) = 0 then
    raise exception 'No chapter text to index' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('yakira_manuscript:' || p_book_id::text));
  select s.storage_path into v_old_path from public.book_ai_sources s where s.book_id = p_book_id;

  delete from public.ai_book_chapters where book_id = p_book_id;
  insert into public.ai_book_chapters (book_id, chapter_number, part_number, chapter_title, content)
  select p_book_id, c.chapter_number, c.part_number, c.chapter_title, c.content
  from jsonb_to_recordset(p_chapters) as c(chapter_number integer, part_number integer, chapter_title text, content text);

  insert into public.book_ai_sources
    (book_id, storage_path, file_name, mime_type, chapter_count, spoiler_safe, indexed_at, uploaded_by)
  values (p_book_id, p_storage_path, p_file_name, p_mime_type, p_chapter_count, p_spoiler_safe, now(), auth.uid())
  on conflict (book_id) do update set
    storage_path = excluded.storage_path, file_name = excluded.file_name, mime_type = excluded.mime_type,
    chapter_count = excluded.chapter_count, spoiler_safe = excluded.spoiler_safe,
    indexed_at = excluded.indexed_at, uploaded_by = excluded.uploaded_by;

  return v_old_path;
end;
$$;
revoke all on function public.replace_book_manuscript(uuid, text, text, text, integer, boolean, jsonb) from public, anon;
grant execute on function public.replace_book_manuscript(uuid, text, text, text, integer, boolean, jsonb) to authenticated;

-- Daily caps on reader messages, because every one is billed to the author's API key.
create table public.ai_limits (
  id boolean primary key default true check (id),
  reader_daily integer not null default 30 check (reader_daily between 0 and 1000),
  site_daily integer not null default 300 check (site_daily between 0 and 100000)
);
insert into public.ai_limits default values;
alter table public.ai_limits enable row level security;
create policy "Authors view AI limits" on public.ai_limits for select to authenticated
  using (private.has_role('author'::public.app_role, (select auth.uid())));
create policy "Authors change AI limits" on public.ai_limits for update to authenticated
  using (private.has_role('author'::public.app_role, (select auth.uid())))
  with check (private.has_role('author'::public.app_role, (select auth.uid())));

-- Written only by the AI function (service role); no policies means no client access.
create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  messages integer not null default 0,
  primary key (user_id, day)
);
create index ai_usage_day_idx on public.ai_usage (day);
alter table public.ai_usage enable row level security;

create or replace function public.claim_ai_message(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_limits public.ai_limits;
begin
  perform pg_advisory_xact_lock(hashtext('yakira_ai_usage'));
  select * into v_limits from public.ai_limits;
  if coalesce((select u.messages from public.ai_usage u where u.user_id = p_user_id and u.day = v_day), 0) >= v_limits.reader_daily then
    return 'reader_limit';
  end if;
  if (select coalesce(sum(u.messages), 0) from public.ai_usage u where u.day = v_day) >= v_limits.site_daily then
    return 'site_limit';
  end if;
  insert into public.ai_usage (user_id, day, messages) values (p_user_id, v_day, 1)
  on conflict (user_id, day) do update set messages = public.ai_usage.messages + 1;
  return 'ok';
end;
$$;

-- Give the message back when the provider fails to answer.
create or replace function public.release_ai_message(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage set messages = greatest(messages - 1, 0)
  where user_id = p_user_id and day = (now() at time zone 'utc')::date;
$$;
revoke all on function public.claim_ai_message(uuid), public.release_ai_message(uuid) from public, anon, authenticated;
grant execute on function public.claim_ai_message(uuid), public.release_ai_message(uuid) to service_role;
