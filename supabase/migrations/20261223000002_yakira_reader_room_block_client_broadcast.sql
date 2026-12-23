-- Clients keep presence, but only the database may broadcast to the room.
drop policy "Authenticated readers send to Yakira room" on realtime.messages;
create policy "Authenticated readers track presence in Yakira room"
on realtime.messages for insert to authenticated
with check (topic = 'yakira-reader-room' and extension = 'presence');
