-- A reader could insert a question that already carried an "author" answer.
alter policy "Readers ask questions as themselves" on public.reader_questions
  with check (
    (select auth.uid()) = user_id
    and status = 'open'
    and answer is null
    and answered_by is null
    and answered_at is null
  );
