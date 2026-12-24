-- Extra notes the author attaches to one character. unlock_chapter: 0 = every reader,
-- n = readers who have reached chapter n, null = only readers who have finished the book.
create table public.ai_character_references (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.ai_characters(id) on delete cascade,
  file_name text not null,
  content text not null check (char_length(content) between 1 and 60000),
  unlock_chapter integer check (unlock_chapter >= 0),
  created_at timestamptz not null default now()
);
create index ai_character_references_character on public.ai_character_references(character_id);
alter table public.ai_character_references enable row level security;
revoke all on public.ai_character_references from anon;
grant select, insert, update, delete on public.ai_character_references to authenticated;
grant all on public.ai_character_references to service_role;
create policy "Authors manage character references" on public.ai_character_references for all to authenticated
  using (private.has_role('author'::public.app_role, (select auth.uid())))
  with check (private.has_role('author'::public.app_role, (select auth.uid())));
