-- Paystack checkout. Test purchases are flagged so they never count as real sales.
alter table public.purchases add column if not exists is_test boolean not null default false;

-- The files buyers receive. Kept apart from the manuscripts used for character chat.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-downloads', 'book-downloads', false, 52428800, array['application/pdf','application/epub+zip'])
on conflict (id) do nothing;

create policy "Authors manage sale files" on storage.objects for all to authenticated
  using (bucket_id = 'book-downloads' and private.has_role('author'::public.app_role, (select auth.uid())))
  with check (bucket_id = 'book-downloads' and private.has_role('author'::public.app_role, (select auth.uid())));
