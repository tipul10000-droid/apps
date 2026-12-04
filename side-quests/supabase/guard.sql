-- Side Quests: the lock behind the write door (approved by Oren on 4.12.2026).
--
-- A task (public.sq_docs, app 'sidequests', collection 'topics') is written by SQL only through
-- public.sq_door (door.sql). This trigger refuses a direct INSERT of a task and a direct change of its
-- headline (status, stand, waiting_for, next_step), so a thread that still carries an old rule cannot
-- write a task without the journal and without his words.
--
-- Who passes:
--   * everything that arrives through PostgREST: the app (rpc sq_put), the edge functions, the cashflow app.
--     Their session user is "authenticator" and the request carries JWT claims.
--   * the door itself (the write happens inside public.sq_door).
--   * direct SQL that leaves the headline alone (links, steps, flags of a scheduled run),
--     and every other collection.
-- Who is refused: direct SQL as "postgres" (the SQL connector of a Claude thread, the SQL editor, a cron
--   function) that inserts a task or changes its headline. The error text says how to write through the door.
--
-- Off switch (only with Oren's OK):  alter table public.sq_docs disable trigger sq_topics_guard;
-- Loading rows in bulk (a restore): disable the trigger first, enable it after.
--
-- Test before every change of this file, inside ONE transaction that is rolled back: a direct headline
-- UPDATE and a direct INSERT are refused; a bookkeeping UPDATE passes; the door (apply and create) passes;
-- a write with request.jwt.claims set passes; the cron functions sq_travel_guard and sq_trip_costs run clean.
-- Never test through sq_put / sq_auth with a key.

create or replace function public.sq_topics_guard() returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
declare
  v_ctx text;
begin
  -- The app, the edge functions and the cashflow app come through PostgREST. They always pass.
  if session_user <> 'postgres' then return new; end if;
  if coalesce(current_setting('request.jwt.claims', true), '') <> ''
     or coalesce(current_setting('request.jwt.claim.role', true), '') <> '' then
    return new;
  end if;
  -- Bookkeeping that leaves the headline alone passes.
  if tg_op = 'UPDATE'
     and (new.data->>'status')      is not distinct from (old.data->>'status')
     and (new.data->>'stand')       is not distinct from (old.data->>'stand')
     and (new.data->>'waiting_for') is not distinct from (old.data->>'waiting_for')
     and (new.data->>'next_step')   is not distinct from (old.data->>'next_step') then
    return new;
  end if;
  -- The door: the write happens inside public.sq_door.
  get diagnostics v_ctx = pg_context;
  if v_ctx ~ 'sq_door\(jsonb\) ' then return new; end if;
  raise exception using
    errcode = 'P0001',
    message = 'Side Quests: a task is written only through the door public.sq_door (rule of 4.12.2026). This direct ' || tg_op || ' on topic "' || coalesce(new.id, '') || '" was refused. Do not retry it and do not work around it. Call instead: select public.sq_door($j${"id":"<topic id>","status":"<active|waiting_me|waiting_other|paused|done|archived>","stand":"..","waiting_for":"..","next_step":"..","log":"<what changed>","news":false,"said":"<his exact words, when he said something>","said_at":"<UTC ISO time of his message>","chat":"<this thread URL>"}$j$::jsonb); For a new task add "create":{"title":"..","kind":"task"}. Read the task first: select public.sq_door(''{"op":"get","id":"<topic id>","log":10}''::jsonb); When the answer has ok:false, read msg and fix the call. Rules: the header of side-quests/supabase/door.sql (repo apps), and in the All Arounder project /mnt/project-files/automations/_common.md.';
end
$fn$;

drop trigger if exists sq_topics_guard on public.sq_docs;
create trigger sq_topics_guard before insert or update on public.sq_docs
  for each row when (new.app = 'sidequests' and new.collection = 'topics')
  execute function public.sq_topics_guard();

comment on function public.sq_topics_guard() is
  'Side Quests: refuses a direct SQL INSERT or headline change of a task (collection topics). Tasks are written through public.sq_door. Source: repo apps, side-quests/supabase/guard.sql';
