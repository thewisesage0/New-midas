-- A character's reply in the Reader Room. Only the server (service role) can post as a character.
create or replace function public.send_room_character_message(p_character_id uuid, p_text text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payload jsonb;
begin
  select jsonb_build_object(
    'id', gen_random_uuid(),
    'userId', 'character:' || c.id,
    'username', replace(c.name, ' ', '_'),
    'displayName', c.name,
    'avatarPath', c.avatar_path,
    'role', 'character',
    'text', left(btrim(p_text), 1200),
    'createdAt', now()
  )
  into v_payload
  from public.ai_characters c
  where c.id = p_character_id and c.is_active and btrim(coalesce(p_text, '')) <> '';

  if v_payload is null then
    raise exception 'Character not available' using errcode = 'P0002';
  end if;

  perform realtime.send(v_payload, 'reader-message', 'yakira-reader-room', true);
  return v_payload;
end;
$$;

revoke all on function public.send_room_character_message(uuid, text) from public, anon, authenticated;
grant execute on function public.send_room_character_message(uuid, text) to service_role;
