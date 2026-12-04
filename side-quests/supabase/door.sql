-- Side Quests: the write door (approved 4.12.2026, one new function).
-- Why: SQ went stale because every writer updated only its own copy (the task headline, its log, the
-- dashboard's own doc), paraphrased what the owner said, and never proved the write. This is the single
-- door for Claude-side writes. One call = headline (all four fields together) + log line + the owner's
-- exact words + the dashboard docs that point at the task + a receipt read back from the table.
-- The app keeps using sq_open / sq_put. Closed to anon and authenticated (callable only from the service
-- side: SQL editor, MCP, edge functions). Never deletes. Touches only sq_docs.
--
-- Ops (p->>'op', default apply):
--   inbox  what waits from the app: answered questions, approved offers, journal items not filed yet, sync request
--   find   {q, open_only?, limit?, all?}                 search tasks by words (title first, then headline, then anything);
--                                                        all:true also lists dashboard docs that hold the words
--   get    {id, log?: n|"all"} or {collection, id}       one task with everything said and decided, plus linked docs
--   apply  {id, status, stand, waiting_for, next_step, log, news, ...}   update or create a task (see below)
--   patch  {collection, id, patch, unset?, log, said?}   a dashboard doc that has no task
--   note   {said, said_at?, topics?, text?}              his words with no task yet: journal, waits to be filed
--   file   {date, at, topics?, text}                     mark a journal item as filed
--
-- apply, required: id, log (one short line), news (true = he does not know it yet, false = he said or did it),
--   and the four headline fields together (or keep_headline:true when re-checked and unchanged).
-- apply, optional: said + said_at + decision (his exact words, kept on the task and in the journal), chat, src, from,
--   set{}, unset[], append{key:[..]}, mark{key:{elementId:{..}}}, also[{collection,id,patch,unset,log,link}],
--   ack ("all" or ["collection/id"]) + ack_why, unlink[], create{title,..} + dup_ok, new_item{}, dash_news{},
--   done_at, wake_why, dry.
--
-- A log line gets the writer's name in front ("All Arounder: ...") unless it already has a known prefix.
-- A dashboard doc gets a log line only where a log belongs (it has one, or it is a dashboard record); settings never.
-- Journal rows live in sq_docs under app 'sq_journal' (collection 'days', one doc per Israel date), so they
-- are not shipped to the phone on every sync. The app sees only settings/journal_pending.

create or replace function public.sq_door(p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $fn$
declare
  v_op    text := coalesce(p->>'op','apply');
  v_ts    timestamptz := now();
  v_z     text := to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"');
  v_id    text := p->>'id';
  v_cur   jsonb;
  v_ver   int;
  v_nd    jsonb;
  v_chk   jsonb;
  v_new   boolean := false;
  v_keep  boolean := false;
  v_st    text;
  v_stand text;
  v_wf    text;
  v_ns    text;
  v_log   text := btrim(coalesce(p->>'log',''));
  v_said  text := btrim(coalesce(p->>'said',''));
  v_src   text := coalesce(nullif(p->>'chat',''),p->>'src','');
  v_sat   timestamptz;
  v_satz  text;
  v_jd    text;
  v_jitem jsonb;
  v_jchg  boolean := false;
  v_set   jsonb := coalesce(p->'set','{}'::jsonb);
  v_uns   jsonb := coalesce(p->'unset','[]'::jsonb);
  v_also  jsonb := coalesce(p->'also','[]'::jsonb);
  v_lk    jsonb := '[]'::jsonb;
  v_miss  jsonb;
  v_done  jsonb := '[]'::jsonb;
  v_el    jsonb;
  v_e     jsonb;
  v_k     text;
  v_v     jsonb;
  v_base  jsonb;
  v_toks  text[];
  v_sim   jsonb;
  v_n     int;
  v_item  jsonb;
  v_pend  jsonb;
  v_title text;
  v_txt   text;
  v_res   jsonb;
  v_from  text := coalesce(nullif(btrim(p->>'from'),''),'All Arounder');
  v_logx  text;
  v_warn  jsonb := '[]'::jsonb;
  v_lbls  text[] := '{}';
  v_lbl   text;
  -- the app reads these prefixes: a log line that starts with one of c_pfx is listed in "past updates",
  -- one that starts with c_mail lights a blue dot, and a task whose source matches c_ext shows as "new task"
  c_pfx   constant text := '^(All Arounder|Claude|סריקה|Gmail|ג׳ימייל|מייל|הוראה מהאפליקציה|סנכרון|סידור)\s*[:：]';
  c_mail  constant text := '^(Gmail|ג׳ימייל|מייל)\s*[:：]';
  c_ext   constant text := '(gmail|ג׳?ימייל|מייל|mail|סריקה|smart|סמארט|משו״?ב|mashov|אתר|portal)';
  c_st    constant text[] := array['active','waiting_me','waiting_other','paused','done','archived'];
  c_res   constant text[] := array['status','stand','waiting_for','next_step','log','said','sync','updated_at','upd','_deleted','linked','done_at','created_at'];
  c_lcol  constant text[] := array['credit','shopping','trips','work_flights','workstops','expenses','sport','cars','income','insurance','payments','housing','family','miluim','rewards','events'];
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    return jsonb_build_object('ok',false,'error','bad_input','msg','pass one JSON object');
  end if;
  if v_op not in ('inbox','find','get','apply','patch','note','file') then
    return jsonb_build_object('ok',false,'error','bad_op','msg','op is one of inbox, find, get, apply, patch, note, file');
  end if;

  -- ===== find: which task does he mean? never guess =====
  if v_op = 'find' then
    v_toks := array(select w from unnest(regexp_split_to_array(lower(btrim(coalesce(p->>'q',''))),'\s+')) w where w <> '');
    if coalesce(cardinality(v_toks),0) = 0 then
      return jsonb_build_object('ok',false,'error','bad_input','msg','find needs q');
    end if;
    return jsonb_build_object('ok',true,'rows',(
      select coalesce(jsonb_agg(to_jsonb(r) - 'rk' - 'cl' order by r.rk, r.cl, r.updated desc),'[]'::jsonb)
      from (
        select s.*, case s.hit when 'title' then 0 when 'headline' then 1 else 2 end rk,
               case when s.status in ('done','archived') then 1 else 0 end cl
        from (
          select d.id, d.data->>'title' title, coalesce(d.data->>'status','') status, d.data->>'stand' stand,
                 d.data->>'waiting_for' waiting_for, d.data->>'next_step' next_step,
                 to_char(d.updated_at at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"') updated,
                 case when (select bool_and(position(w in lower(d.id||' '||coalesce(d.data->>'title',''))) > 0) from unnest(v_toks) w) then 'title'
                      when (select bool_and(position(w in lower(coalesce(d.data->>'stand','')||' '||coalesce(d.data->>'waiting_for','')||' '||coalesce(d.data->>'next_step',''))) > 0) from unnest(v_toks) w) then 'headline'
                      else 'text' end hit
          from sq_docs d
          where d.app='sidequests' and d.collection='topics' and coalesce(d.data->>'_deleted','')<>'true'
            and (not coalesce((p->>'open_only')::boolean,false) or coalesce(d.data->>'status','') not in ('done','archived'))
            and (select bool_and(position(w in lower(d.data::text)) > 0) from unnest(v_toks) w)
        ) s
        order by rk, cl, updated desc
        limit least(coalesce((p->>'limit')::int,10),50)
      ) r))
      || case when coalesce((p->>'all')::boolean,false) then jsonb_build_object('docs',(
           select coalesce(jsonb_agg(jsonb_build_object('collection',y.collection,'id',y.id,'title',y.ttl) order by y.collection, y.id),'[]'::jsonb)
           from (select d.collection, d.id, coalesce(d.data->>'title',d.data->>'name',d.data->>'short','') ttl
                 from sq_docs d
                 where d.app='sidequests' and d.collection not in ('topics','work_calendar','workstops','push_subs','backups','instructions','voice')
                   and coalesce(d.data->>'_deleted','')<>'true'
                   and (select bool_and(position(w in lower(d.data::text)) > 0) from unnest(v_toks) w)
                 order by d.collection, d.id limit 40) y))
         else '{}'::jsonb end;
  end if;

  -- ===== inbox: his taps in the app and his words that still wait =====
  if v_op = 'inbox' then
    return jsonb_build_object('ok',true,
      'answered',(select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'title',d.data->>'title','status',d.data->>'status','q',q)),'[]'::jsonb)
        from sq_docs d cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'questions')='array' then d.data->'questions' else '[]'::jsonb end) q
        where d.app='sidequests' and d.collection='topics' and coalesce(d.data->>'_deleted','')<>'true'
          and coalesce(d.data->>'status','') not in ('done','archived')
          and jsonb_typeof(q)='object' and coalesce(q->>'answer','')<>'' and coalesce(q->>'done','')<>'true' and coalesce(q->>'superseded','')<>'true'),
      'approved',(select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'title',d.data->>'title','status',d.data->>'status','offer',o)),'[]'::jsonb)
        from sq_docs d cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'ai_offers')='array' then d.data->'ai_offers' else '[]'::jsonb end) o
        where d.app='sidequests' and d.collection='topics' and coalesce(d.data->>'_deleted','')<>'true'
          and jsonb_typeof(o)='object' and o->>'state'='approved' and coalesce(o->>'superseded','')<>'true'),
      'journal_pending',coalesce((select d.data from sq_docs d where d.app='sidequests' and d.collection='settings' and d.id='journal_pending'),'{"n":0,"items":[]}'::jsonb),
      'sync_request',coalesce((select d.data from sq_docs d where d.app='sidequests' and d.collection='settings' and d.id='sync_request'),'{}'::jsonb),
      'sync_state',coalesce((select d.data from sq_docs d where d.app='sidequests' and d.collection='settings' and d.id='sync_state'),'{}'::jsonb));
  end if;

  -- ===== get of a dashboard doc =====
  if v_op = 'get' and coalesce(p->>'collection','topics') <> 'topics' then
    select d.data, d.version into v_cur, v_ver from sq_docs d where d.app='sidequests' and d.collection=p->>'collection' and d.id=v_id;
    if v_cur is null then
      return jsonb_build_object('ok',false,'error','not_found','msg','no such doc','doc',coalesce(p->>'collection','')||'/'||coalesce(v_id,''));
    end if;
    return jsonb_build_object('ok',true,'doc',(p->>'collection')||'/'||v_id,'version',v_ver,'data',v_cur);
  end if;

  -- ===== the task row (locked for apply) and the dashboard docs that point at it =====
  if v_op in ('get','apply') then
    if coalesce(v_id,'') = '' then
      return jsonb_build_object('ok',false,'error','bad_input','msg','id is required');
    end if;
    if v_op = 'apply' then
      select d.data, d.version into v_cur, v_ver from sq_docs d where d.app='sidequests' and d.collection='topics' and d.id=v_id for update;
    else
      select d.data, d.version into v_cur, v_ver from sq_docs d where d.app='sidequests' and d.collection='topics' and d.id=v_id;
    end if;
    if v_cur is not null then
      select coalesce(jsonb_agg(jsonb_build_object('collection',d.collection,'id',d.id,
               'title',coalesce(d.data->>'title',d.data->>'name',d.data->>'short',''),
               'marks',jsonb_strip_nulls(jsonb_build_object('status',d.data->'status','st',d.data->'st','stage',d.data->'stage','todo',d.data->'todo')))
             order by d.collection, d.id),'[]'::jsonb)
        into v_lk
      from sq_docs d
      where d.app='sidequests' and d.collection = any(c_lcol) and coalesce(d.data->>'_deleted','')<>'true'
        and ( (jsonb_typeof(d.data->'topic_ids')='array' and d.data->'topic_ids' ? v_id)
           or (jsonb_typeof(d.data->'task_ids')='array' and d.data->'task_ids' ? v_id)
           or position('"topic": "'||v_id||'"' in d.data::text) > 0
           or position('"topic_id": "'||v_id||'"' in d.data::text) > 0
           or position('"tid": "'||v_id||'"' in d.data::text) > 0
           or (d.collection = 'credit' and d.id = v_cur->>'case_id')
           or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(v_cur->'linked')='array' then v_cur->'linked' else '[]'::jsonb end) l
                      where l->>'c' = d.collection and l->>'id' = d.id) );
    end if;
  end if;

  -- ===== get: everything known about one task, so nobody asks him again =====
  if v_op = 'get' then
    if v_cur is null then
      return jsonb_build_object('ok',false,'error','not_found','msg','no such task; use op find','id',v_id);
    end if;
    v_base := case when jsonb_typeof(v_cur->'log')='array' then v_cur->'log' else '[]'::jsonb end;
    v_n := case when p->>'log' = 'all' then 1000000 else coalesce((p->>'log')::int,15) end;
    return jsonb_build_object('ok',true,'id',v_id,'version',v_ver,'topic',v_cur - 'log',
      'log_n',jsonb_array_length(v_base),
      'log_tail',(select coalesce(jsonb_agg(x.e order by x.o),'[]'::jsonb)
                  from (select e, o from jsonb_array_elements(v_base) with ordinality t(e,o) order by o desc limit v_n) x),
      'linked',v_lk);
  end if;

  if v_op = 'note' then
    -- ===== note: he said something and there is no task for it (yet) =====
    if v_said = '' then
      return jsonb_build_object('ok',false,'error','bad_input','msg','note needs said: his exact words');
    end if;
    begin
      v_sat := coalesce((p->>'said_at')::timestamptz,v_ts);
    exception when others then
      return jsonb_build_object('ok',false,'error','bad_input','msg','said_at is not a timestamp');
    end;
    v_satz := to_char(v_sat at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"');
    v_jd := to_char(v_sat at time zone 'Asia/Jerusalem','YYYY-MM-DD');
    v_base := case when jsonb_typeof(p->'topics')='array' then p->'topics' else '[]'::jsonb end;
    v_jitem := jsonb_build_object('at',v_satz,'said',v_said,'src',v_src,'topics',v_base,'docs','[]'::jsonb,
      'status',case when jsonb_array_length(v_base) > 0 or p->>'status' = 'filed' then 'filed' else 'pending' end,
      'text',btrim(coalesce(p->>'text','')),'rec_at',v_z);
    v_res := jsonb_build_object('ok',true,'date',v_jd,'at',v_satz,'status',v_jitem->>'status',
      'receipt',case when v_jitem->>'status' = 'pending' then '✓ נרשם ביומן SQ, ממתין לשיוך למשימה' else '✓ נרשם ביומן SQ' end);

  elsif v_op = 'file' then
    -- ===== file: a journal item got its home =====
    v_jd := coalesce(p->>'date','');
    if btrim(coalesce(p->>'text','')) = '' and jsonb_typeof(p->'topics') is distinct from 'array' then
      return jsonb_build_object('ok',false,'error','bad_input','msg','file needs text (what was done with it) or topics');
    end if;
    select d.data into v_cur from sq_docs d where d.app='sq_journal' and d.collection='days' and d.id=v_jd for update;
    if v_cur is null or not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(v_cur->'items')='array' then v_cur->'items' else '[]'::jsonb end) e
                                    where e->>'at' = p->>'at' and e->>'status' = 'pending') then
      return jsonb_build_object('ok',false,'error','not_found','msg','no pending journal item with this date and at');
    end if;
    update sq_docs d
       set data = jsonb_set(d.data,'{items}',(
             select jsonb_agg(case when e->>'at' = p->>'at' and e->>'status' = 'pending'
                                   then e || jsonb_build_object('status','filed','filed_at',v_z,'text',btrim(coalesce(p->>'text','')),
                                          'topics',case when jsonb_typeof(p->'topics')='array' then p->'topics' else '[]'::jsonb end)
                                   else e end order by o)
             from jsonb_array_elements(d.data->'items') with ordinality t(e,o))),
           version = d.version + 1, updated_at = v_ts
     where d.app='sq_journal' and d.collection='days' and d.id=v_jd;
    v_jchg := true;
    v_res := jsonb_build_object('ok',true,'receipt','✓ שויך ביומן SQ');

  else
    -- ===== apply / patch =====
    if v_log = '' then
      return jsonb_build_object('ok',false,'error','bad_input','msg','log is required: one short Hebrew line on what changed');
    end if;
    v_logx := case when v_log ~ c_pfx then v_log else v_from || ': ' || v_log end;
    if jsonb_typeof(v_set) <> 'object' or jsonb_typeof(v_uns) <> 'array' or jsonb_typeof(v_also) <> 'array' then
      return jsonb_build_object('ok',false,'error','bad_input','msg','set is an object, unset and also are arrays');
    end if;
    if v_said <> '' then
      begin
        v_sat := coalesce((p->>'said_at')::timestamptz,v_ts);
      exception when others then
        return jsonb_build_object('ok',false,'error','bad_input','msg','said_at is not a timestamp');
      end;
      v_satz := to_char(v_sat at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"');
      v_jd := to_char(v_sat at time zone 'Asia/Jerusalem','YYYY-MM-DD');
    end if;

    if v_op = 'patch' then
      if coalesce(p->>'collection','') in ('','topics') or coalesce(v_id,'') = '' then
        return jsonb_build_object('ok',false,'error','bad_input','msg','patch needs collection (not topics: tasks go through apply) and id');
      end if;
      v_also := jsonb_build_array(jsonb_build_object('collection',p->>'collection','id',v_id,'patch',coalesce(p->'patch','{}'::jsonb),'unset',v_uns,'log',v_log));
    else
      if not (p ? 'news') or jsonb_typeof(p->'news') <> 'boolean' then
        return jsonb_build_object('ok',false,'error','bad_input','msg','news is required: true = something he does not know yet (gets a blue dot), false = he said or did it himself');
      end if;
      v_new := v_cur is null;
      if v_new then
        if jsonb_typeof(p->'create') is distinct from 'object' then
          v_toks := array(select w from unnest(string_to_array(lower(v_id),'-')) w where length(w) >= 4);
          select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'status',s.status) order by s.m desc),'[]'::jsonb) into v_sim
          from (select q.* from (
                  select d.id, d.data->>'title' title, d.data->>'status' status,
                         (select count(*) from unnest(v_toks) w where position(w in d.id) > 0) m
                  from sq_docs d where d.app='sidequests' and d.collection='topics' and coalesce(d.data->>'_deleted','')<>'true') q
                where q.m > 0 order by q.m desc limit 5) s;
          return jsonb_build_object('ok',false,'error','not_found','msg','no such task. Use op find, or pass create:{title,...} for a new one','similar',v_sim);
        end if;
        if v_id !~ '^[a-z0-9][a-z0-9_-]{2,63}$' then
          return jsonb_build_object('ok',false,'error','bad_input','msg','a new id is a short English slug: a-z, 0-9, dash');
        end if;
        v_title := btrim(coalesce(p->'create'->>'title',''));
        if v_title = '' or (p->'create') ?| c_res then
          return jsonb_build_object('ok',false,'error','bad_input','msg','create needs title, and holds no headline or log fields (they go at the top level)');
        end if;
        if not coalesce((p->>'dup_ok')::boolean,false) then
          v_toks := array(select distinct w from unnest(regexp_split_to_array(lower(v_title),'[^a-z0-9א-ת]+')) w where length(w) >= 3);
          if coalesce(cardinality(v_toks),0) >= 2 then
            select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'status',s.status,'stand',s.stand) order by s.m desc),'[]'::jsonb) into v_sim
            from (select d.id, d.data->>'title' title, d.data->>'status' status, d.data->>'stand' stand,
                         (select count(*) from unnest(v_toks) w where position(w in lower(coalesce(d.data->>'title',''))) > 0) m
                  from sq_docs d
                  where d.app='sidequests' and d.collection='topics' and coalesce(d.data->>'_deleted','')<>'true'
                    and coalesce(d.data->>'status','') not in ('done','archived')) s
            where s.m >= greatest(2,ceil(0.6 * cardinality(v_toks))::int);
            if jsonb_array_length(v_sim) > 0 then
              return jsonb_build_object('ok',false,'error','possible_duplicate','msg','an open task looks like this one. Update it instead, or pass dup_ok:true','similar',v_sim);
            end if;
          end if;
        end if;
        v_cur := jsonb_build_object('kind','task','source',coalesce(nullif(p->>'src',''),v_from),'created_at',v_z) || (p->'create');
        if not (p->>'news')::boolean and coalesce(v_cur->>'source','') ~* c_ext then
          return jsonb_build_object('ok',false,'error','news','msg','create.source says the task came from outside (mail, scan, portal), and the app shows that as a new task. With news:false give the real source (for example: שיחה), or pass news:true');
        end if;
        if not ((p->'create') ? 'fit') then
          v_warn := v_warn || jsonb_build_array('new task without fit (how, mins, when, party): it will not land in the right time window');
        end if;
        if not ((p->'create') ? 'size') then
          v_warn := v_warn || jsonb_build_array('new task without size (quick, trip, long)');
        end if;
      elsif coalesce(v_cur->>'_deleted','') = 'true' then
        return jsonb_build_object('ok',false,'error','deleted','msg','this task is marked _deleted');
      end if;

      -- the headline: all four fields are decided together, every time
      v_keep := coalesce((p->>'keep_headline')::boolean,false);
      if v_keep then
        if v_new or p ?| array['status','stand','waiting_for','next_step'] then
          return jsonb_build_object('ok',false,'error','headline','msg','keep_headline cannot come with headline fields or with create');
        end if;
        v_st := v_cur->>'status';
      else
        if not (p ?& array['status','stand','waiting_for','next_step']) then
          return jsonb_build_object('ok',false,'error','headline','msg','re-decide all four together: status, stand, waiting_for, next_step. Ask: what is still left? (keep_headline:true only when checked and unchanged)');
        end if;
        v_st := p->>'status';
        v_stand := btrim(coalesce(p->>'stand',''));
        v_wf := btrim(coalesce(p->>'waiting_for',''));
        v_ns := btrim(coalesce(p->>'next_step',''));
        if v_st is null or not (v_st = any(c_st)) then
          return jsonb_build_object('ok',false,'error','headline','msg','status is one of active, waiting_me, waiting_other, paused, done, archived');
        end if;
        if v_stand = '' then
          return jsonb_build_object('ok',false,'error','headline','msg','stand is empty');
        end if;
        if v_st in ('done','archived') and (v_wf <> '' or v_ns <> '') then
          return jsonb_build_object('ok',false,'error','headline','msg','done or archived with waiting_for or next_step: if a step is left, it is not done');
        end if;
        if v_st in ('waiting_me','waiting_other') and v_wf = '' then
          return jsonb_build_object('ok',false,'error','headline','msg','waiting_me and waiting_other need waiting_for: the one step, or who holds the ball');
        end if;
        if v_st = 'active' and v_wf = '' and v_ns = '' then
          return jsonb_build_object('ok',false,'error','headline','msg','active needs next_step');
        end if;
        if length(v_stand) > 160 then
          v_warn := v_warn || jsonb_build_array('stand is long ('||length(v_stand)||' chars): keep it to a few words, the details go to the log');
        end if;
      end if;

      if v_set ?| c_res or v_uns ?| c_res then
        return jsonb_build_object('ok',false,'error','bad_input','msg','set and unset cannot touch: status, stand, waiting_for, next_step, log, said, sync, updated_at, upd, _deleted, linked, done_at, created_at');
      end if;
      if coalesce(v_set->>'dash',case when v_new then v_cur->>'dash' end,'') <> ''
         and not exists (select 1 from sq_docs b where b.app='sidequests' and b.collection='dashboards' and b.id = coalesce(v_set->>'dash',v_cur->>'dash')) then
        v_warn := v_warn || jsonb_build_array('dash is not an existing dashboard id');
      end if;
      if v_set ? 'fit' and v_cur->'fit'->>'by' = 'oren' and v_said = '' then
        return jsonb_build_object('ok',false,'error','protected','msg','this fit was set by him (by: oren): change it only with his words (said)');
      end if;
      if v_said = '' and btrim(coalesce(p->>'wake_why','')) = ''
         and coalesce(v_cur->>'sleep_until','') > to_char(v_ts at time zone 'Asia/Jerusalem','YYYY-MM-DD')
         and (v_set ?| array['sleep_until','snooze_until'] or v_uns ?| array['sleep_until','snooze_until']) then
        return jsonb_build_object('ok',false,'error','protected','msg','a dormant task: do not wake or move it without his words (said) or wake_why');
      end if;
      if not (p->>'news')::boolean and v_logx ~ c_mail then
        return jsonb_build_object('ok',false,'error','news','msg','a log line that starts with Gmail: or מייל: lights a blue dot. With news:false reword it, or pass news:true when this is new to him');
      end if;
      if (p->>'news')::boolean and coalesce(v_st,'') in ('done','archived') and not (p ? 'new_item') and not (p ? 'dash_news') then
        return jsonb_build_object('ok',false,'error','news','msg','news on a closed task is not shown on the task: add new_item or dash_news, or pass news:false');
      end if;

      -- dashboard docs that point at this task: update them in the same call, or say they are still right
      select coalesce(jsonb_agg(l),'[]'::jsonb) into v_miss
      from jsonb_array_elements(v_lk) l
      where not exists (select 1 from jsonb_array_elements(v_also) a where a->>'collection' = l->>'collection' and a->>'id' = l->>'id')
        and coalesce(p->>'ack','') <> 'all'
        and not coalesce(jsonb_typeof(p->'ack') = 'array' and (p->'ack') ? ((l->>'collection')||'/'||(l->>'id')),false);
      if jsonb_array_length(v_miss) > 0 then
        return jsonb_build_object('ok',false,'error','linked','msg','these dashboard docs point at this task. For each one: also:[{collection,id,patch}] to update it in this call, or ack ("all" or ["collection/id"]) with ack_why when it is still right','linked',v_miss);
      end if;
      if p ? 'ack' and btrim(coalesce(p->>'ack_why','')) = '' then
        return jsonb_build_object('ok',false,'error','linked','msg','ack needs ack_why');
      end if;
    end if;

    for v_el in select value from jsonb_array_elements(v_also) loop
      if jsonb_typeof(v_el) <> 'object' or coalesce(v_el->>'collection','') in ('','topics','push_subs','backups') or coalesce(v_el->>'id','') = ''
         or jsonb_typeof(coalesce(v_el->'patch','{}'::jsonb)) <> 'object' or jsonb_typeof(coalesce(v_el->'unset','[]'::jsonb)) <> 'array' then
        return jsonb_build_object('ok',false,'error','bad_input','msg','also items are {collection (not topics), id, patch:{..}, unset:[..], log}');
      end if;
      if not exists (select 1 from sq_docs d where d.app='sidequests' and d.collection = v_el->>'collection' and d.id = v_el->>'id') then
        return jsonb_build_object('ok',false,'error','not_found','msg','no such doc: '||(v_el->>'collection')||'/'||(v_el->>'id'));
      end if;
    end loop;
    if p ? 'new_item' and (jsonb_typeof(p->'new_item') <> 'object' or btrim(coalesce(p->'new_item'->>'text','')) = '') then
      return jsonb_build_object('ok',false,'error','bad_input','msg','new_item is {text, sub?, where?, dash?, url?, ask?}');
    end if;
    if p ? 'dash_news' and (jsonb_typeof(p->'dash_news') <> 'object' or btrim(coalesce(p->'dash_news'->>'text','')) = ''
        or not exists (select 1 from sq_docs d where d.app='sidequests' and d.collection='dashboards' and d.id = p->'dash_news'->>'dash')) then
      return jsonb_build_object('ok',false,'error','bad_input','msg','dash_news is {dash (an existing dashboard id), text, item?, path?}');
    end if;

    if v_op = 'apply' then
      v_nd := v_cur || v_set;
      for v_k in select jsonb_array_elements_text(v_uns) loop
        v_nd := v_nd - v_k;
      end loop;
      v_base := case when jsonb_typeof(v_cur->'log')='array' then v_cur->'log' else '[]'::jsonb end;
      v_nd := v_nd || jsonb_build_object('updated_at',v_z,
        'sync',jsonb_build_object('at',v_z,'from',v_from,'chat',coalesce(nullif(p->>'chat',''),v_cur->'sync'->>'chat','')),
        'log',v_base || jsonb_build_array(jsonb_build_object('at',v_z,'text',v_logx)));
      if not v_keep then
        v_nd := v_nd || jsonb_build_object('status',v_st,'stand',v_stand,'waiting_for',v_wf,'next_step',v_ns);
        if v_st = 'done' then
          v_nd := v_nd || jsonb_build_object('done_at',coalesce(nullif(p->>'done_at',''),case when v_cur->>'status' = 'done' then v_cur->>'done_at' end,v_z));
        elsif v_st = 'archived' then
          if v_cur->>'status' is distinct from 'archived' and not (v_set ? 'archived_at') then
            v_nd := v_nd || jsonb_build_object('archived_at',v_z);
          end if;
        else
          v_nd := v_nd - 'done_at';
        end if;
      end if;

      if p ? 'append' then
        if jsonb_typeof(p->'append') <> 'object' then
          return jsonb_build_object('ok',false,'error','bad_input','msg','append is {key:[elements]}');
        end if;
        for v_k, v_v in select key, value from jsonb_each(p->'append') loop
          if v_k = any(c_res) or jsonb_typeof(v_v) <> 'array' then
            return jsonb_build_object('ok',false,'error','bad_input','msg','append is {key:[elements]} and not for protected fields');
          end if;
          v_base := case when jsonb_typeof(v_nd->v_k)='array' then v_nd->v_k else '[]'::jsonb end;
          for v_e in select value from jsonb_array_elements(v_v) loop
            if not exists (select 1 from jsonb_array_elements(v_base) b
                           where jsonb_typeof(v_e)='object' and jsonb_typeof(b)='object'
                             and ((v_e ? 'id' and b->>'id' = v_e->>'id') or (v_e ? 'url' and b->>'url' = v_e->>'url'))) then
              v_base := v_base || jsonb_build_array(v_e);
            end if;
          end loop;
          v_nd := jsonb_set(v_nd,array[v_k],v_base);
        end loop;
      end if;

      if p ? 'mark' then
        if jsonb_typeof(p->'mark') <> 'object' then
          return jsonb_build_object('ok',false,'error','bad_input','msg','mark is {arrayKey:{elementId:{fields}}}');
        end if;
        for v_k, v_v in select key, value from jsonb_each(p->'mark') loop
          if v_k = any(c_res) or jsonb_typeof(v_v) <> 'object' or jsonb_typeof(v_nd->v_k) is distinct from 'array'
             or exists (select 1 from jsonb_each(v_v) x where jsonb_typeof(x.value) <> 'object') then
            return jsonb_build_object('ok',false,'error','bad_input','msg','mark is {arrayKey:{elementId:{fields}}} on an existing array');
          end if;
          select count(*) into v_n from jsonb_object_keys(v_v) k
           where not exists (select 1 from jsonb_array_elements(v_nd->v_k) b where b->>'id' = k);
          if v_n > 0 then
            return jsonb_build_object('ok',false,'error','not_found','msg','mark: an element id was not found in '||v_k);
          end if;
          v_nd := jsonb_set(v_nd,array[v_k],(
            select jsonb_agg(case when jsonb_typeof(b)='object' and v_v ? (b->>'id') then b || (v_v->(b->>'id')) else b end order by o)
            from jsonb_array_elements(v_nd->v_k) with ordinality t(b,o)));
        end loop;
      end if;

      -- a closed task has no open buttons
      if not v_keep and v_st in ('done','archived') then
        if jsonb_typeof(v_nd->'questions')='array' and jsonb_array_length(v_nd->'questions') > 0 then
          v_nd := jsonb_set(v_nd,'{questions}',(
            select jsonb_agg(case when jsonb_typeof(b)='object' and coalesce(b->>'answer','')='' and coalesce(b->>'done','')<>'true' and coalesce(b->>'superseded','')<>'true'
                                  then b || '{"superseded":true}'::jsonb else b end order by o)
            from jsonb_array_elements(v_nd->'questions') with ordinality t(b,o)));
        end if;
        if jsonb_typeof(v_nd->'ai_offers')='array' and jsonb_array_length(v_nd->'ai_offers') > 0 then
          v_nd := jsonb_set(v_nd,'{ai_offers}',(
            select jsonb_agg(case when jsonb_typeof(b)='object' and b->>'state' = 'open' and coalesce(b->>'superseded','')<>'true'
                                  then b || '{"superseded":true}'::jsonb else b end order by o)
            from jsonb_array_elements(v_nd->'ai_offers') with ordinality t(b,o)));
        end if;
      end if;

      -- his exact words stay on the task
      if v_said <> '' then
        v_base := case when jsonb_typeof(v_nd->'said')='array' then v_nd->'said' else '[]'::jsonb end;
        if not exists (select 1 from jsonb_array_elements(v_base) b where b->>'at' = v_satz and b->>'said' = v_said) then
          v_nd := jsonb_set(v_nd,'{said}',v_base || jsonb_build_array(jsonb_build_object('at',v_satz,'said',v_said,
                    'text',coalesce(nullif(btrim(p->>'decision'),''),v_log),'src',v_src)));
        end if;
      end if;

      if (p->>'news')::boolean and coalesce(v_st,'') not in ('done','archived') then
        v_nd := v_nd || jsonb_build_object('upd',jsonb_build_object('at',v_z,'src',coalesce(nullif(p->>'src',''),'claude'),
                  'what',coalesce(nullif(btrim(p->>'upd_what'),''),v_log)));
      end if;

      if coalesce(p->>'chat','') <> '' then
        v_base := case when jsonb_typeof(v_nd->'links')='array' then v_nd->'links' else '[]'::jsonb end;
        if not exists (select 1 from jsonb_array_elements(v_base) b where b->>'type' = 'chat' or b->>'url' = p->>'chat') then
          v_nd := jsonb_set(v_nd,'{links}',v_base || jsonb_build_array(jsonb_build_object('label','שיחה','url',p->>'chat','type','chat')));
        end if;
      end if;

      -- a dashboard doc patched together with the task stays linked to it from now on
      v_base := case when jsonb_typeof(v_nd->'linked')='array' then v_nd->'linked' else '[]'::jsonb end;
      if jsonb_typeof(p->'unlink') = 'array' then
        select coalesce(jsonb_agg(l),'[]'::jsonb) into v_base from jsonb_array_elements(v_base) l
         where not ((p->'unlink') ? ((l->>'c')||'/'||(l->>'id')));
      end if;
      for v_el in select value from jsonb_array_elements(v_also) loop
        if (v_el->>'collection') = any(c_lcol) and coalesce((v_el->>'link')::boolean,true)
           and not exists (select 1 from jsonb_array_elements(v_lk) l where l->>'collection' = v_el->>'collection' and l->>'id' = v_el->>'id')
           and not exists (select 1 from jsonb_array_elements(v_base) l where l->>'c' = v_el->>'collection' and l->>'id' = v_el->>'id') then
          v_base := v_base || jsonb_build_array(jsonb_build_object('c',v_el->>'collection','id',v_el->>'id'));
        end if;
      end loop;
      if jsonb_array_length(v_base) > 0 or v_nd ? 'linked' then
        v_nd := jsonb_set(v_nd,'{linked}',v_base);
      end if;
    end if;

    if coalesce((p->>'dry')::boolean,false) then
      return jsonb_build_object('ok',true,'dry',true,'create',v_new,'linked',v_lk,
        'would',case when v_op = 'apply' then jsonb_build_object('status',v_nd->>'status','stand',v_nd->>'stand','waiting_for',v_nd->>'waiting_for','next_step',v_nd->>'next_step') end);
    end if;

    -- ===== the writes =====
    if v_op = 'apply' then
      if v_new then
        insert into sq_docs(app,collection,id,data,version,updated_at) values('sidequests','topics',v_id,v_nd,1,v_ts);
      else
        update sq_docs d set data = v_nd, version = d.version + 1, updated_at = v_ts
         where d.app='sidequests' and d.collection='topics' and d.id=v_id;
      end if;
    end if;

    for v_el in select value from jsonb_array_elements(v_also) loop
      update sq_docs d
         set data = (select coalesce(jsonb_object_agg(x.key,x.value),'{}'::jsonb) from jsonb_each(d.data) x
                      where not (coalesce(v_el->'unset','[]'::jsonb) ? x.key))
                 || coalesce(v_el->'patch','{}'::jsonb)
                 || case when d.data ? 'updated_at' then jsonb_build_object('updated_at',v_z) else '{}'::jsonb end
                 || case when btrim(coalesce(v_el->>'log','')) <> '' and (jsonb_typeof(d.data->'log')='array' or d.collection = any(c_lcol))
                         then jsonb_build_object('log',(case when jsonb_typeof(d.data->'log')='array' then d.data->'log' else '[]'::jsonb end)
                                || jsonb_build_array(jsonb_build_object('at',v_z,'text',
                                     case when btrim(v_el->>'log') ~ c_pfx then btrim(v_el->>'log') else v_from || ': ' || btrim(v_el->>'log') end)))
                         else '{}'::jsonb end
                 || case when v_op = 'patch' and v_said <> ''
                         then jsonb_build_object('said',(case when jsonb_typeof(d.data->'said')='array' then d.data->'said' else '[]'::jsonb end)
                                || jsonb_build_array(jsonb_build_object('at',v_satz,'said',v_said,'text',v_log,'src',v_src)))
                         else '{}'::jsonb end,
             version = d.version + 1, updated_at = v_ts
       where d.app='sidequests' and d.collection = v_el->>'collection' and d.id = v_el->>'id';
      v_done := v_done || jsonb_build_array((v_el->>'collection')||'/'||(v_el->>'id'));
      -- the receipt names the dashboard and the doc the way he knows them
      select case when x.dash is not null and x.ttl is not null then x.dash || ' (' || x.ttl || ')'
                  else coalesce(x.dash, x.ttl, (v_el->>'collection')||'/'||(v_el->>'id')) end into v_lbl
      from (select (select coalesce(nullif(b.data->>'short',''),nullif(b.data->>'title','')) from sq_docs b
                     where b.app='sidequests' and b.collection='dashboards' and (b.data->>'source' = v_el->>'collection' or b.id = v_el->>'collection')
                     order by (coalesce(b.data->>'archived','') = 'true'), b.id limit 1) dash,
                   (select coalesce(nullif(dd.data->>'title',''),nullif(dd.data->>'name',''),nullif(dd.data->>'short','')) from sq_docs dd
                     where dd.app='sidequests' and dd.collection = v_el->>'collection' and dd.id = v_el->>'id') ttl) x;
      v_lbls := v_lbls || v_lbl;
    end loop;

    if p ? 'new_item' then
      v_item := jsonb_strip_nulls(jsonb_build_object(
        'id',coalesce(nullif(p->'new_item'->>'id',''),'door-'||coalesce(v_id,'x')||'-'||to_char(v_ts at time zone 'utc','YYYYMMDDHH24MISS')),
        'at',v_z,'text',btrim(p->'new_item'->>'text'),'sub',p->'new_item'->>'sub',
        'where',coalesce(nullif(p->'new_item'->>'where',''),case when v_op = 'apply' then 'task:'||v_id else 'app' end),
        'tid',case when v_op = 'apply' then v_id end,
        'dash',p->'new_item'->>'dash','url',p->'new_item'->>'url','ask',p->'new_item'->'ask'));
      insert into sq_docs(app,collection,id,data,version,updated_at)
        values('sidequests','settings','new_items',jsonb_build_object('items',jsonb_build_array(v_item)),1,v_ts)
      on conflict (app,collection,id) do update
        set data = jsonb_set(sq_docs.data,'{items}',(case when jsonb_typeof(sq_docs.data->'items')='array' then sq_docs.data->'items' else '[]'::jsonb end) || (excluded.data->'items')),
            version = sq_docs.version + 1, updated_at = v_ts;
    end if;

    if p ? 'dash_news' then
      v_item := jsonb_strip_nulls(jsonb_build_object('at',v_z,'text',btrim(p->'dash_news'->>'text'),
        'tid',case when v_op = 'apply' then v_id end,'item',p->'dash_news'->>'item','path',p->'dash_news'->'path'));
      update sq_docs d
         set data = jsonb_set(d.data,'{news}',(
               select coalesce(jsonb_agg(x.e order by x.o),'[]'::jsonb)
               from (select e, o from jsonb_array_elements((case when jsonb_typeof(d.data->'news')='array' then d.data->'news' else '[]'::jsonb end) || jsonb_build_array(v_item))
                     with ordinality t(e,o) order by o desc limit 20) x)),
             version = d.version + 1, updated_at = v_ts
       where d.app='sidequests' and d.collection='dashboards' and d.id = p->'dash_news'->>'dash';
    end if;

    -- ===== the receipt is read back from the table =====
    if v_op = 'apply' then
      select d.data, d.version into v_chk, v_ver from sq_docs d where d.app='sidequests' and d.collection='topics' and d.id=v_id;
      if v_chk is null or (not v_keep and (v_chk->>'status' is distinct from v_st or v_chk->>'stand' is distinct from v_stand)) then
        raise exception 'sq_door: read-back mismatch on %', v_id;
      end if;
      v_txt := '✓ נכתב ל-SQ: ' || coalesce(nullif(v_chk->>'title',''),v_id) || ' · ' ||
        case v_chk->>'status' when 'active' then 'פתוח' when 'waiting_me' then 'מחכה לך' when 'waiting_other' then 'מחכה לאחרים'
             when 'paused' then 'בהקפאה' when 'done' then 'בוצע' when 'archived' then 'בארכיון' else coalesce(v_chk->>'status','') end ||
        ' · ' || coalesce(v_chk->>'stand','');
      if jsonb_array_length(v_done) > 0 then
        v_txt := v_txt || ' · גם: ' || array_to_string(v_lbls,', ');
      end if;
      v_res := jsonb_build_object('ok',true,'id',v_id,'created',v_new,'version',v_ver,
        'status',v_chk->>'status','stand',v_chk->>'stand','waiting_for',v_chk->>'waiting_for','next_step',v_chk->>'next_step',
        'log_n',jsonb_array_length(v_chk->'log'),
        'said_n',case when jsonb_typeof(v_chk->'said')='array' then jsonb_array_length(v_chk->'said') else 0 end,
        'also',v_done,'receipt',v_txt);
      if jsonb_array_length(v_warn) > 0 then
        v_res := v_res || jsonb_build_object('warn',v_warn);
      end if;
    else
      select d.data, d.version into v_chk, v_ver from sq_docs d where d.app='sidequests' and d.collection = p->>'collection' and d.id=v_id;
      v_txt := '✓ נכתב ל-SQ: ' || coalesce(v_lbls[1],(p->>'collection')||'/'||v_id) || ' · ' || v_log;
      v_res := jsonb_build_object('ok',true,'doc',(p->>'collection')||'/'||v_id,'version',v_ver,'receipt',v_txt);
    end if;

    if v_said <> '' then
      v_jitem := jsonb_build_object('at',v_satz,'said',v_said,'src',v_src,
        'topics',case when v_op = 'apply' then jsonb_build_array(v_id) else '[]'::jsonb end,
        'docs',v_done,'status','filed','text',coalesce(nullif(btrim(p->>'decision'),''),v_log),'rec_at',v_z);
    end if;
  end if;

  -- ===== the journal: every word of his, once, with where it went =====
  if v_jitem is not null then
    select d.data into v_chk from sq_docs d where d.app='sq_journal' and d.collection='days' and d.id=v_jd for update;
    if v_chk is null then
      insert into sq_docs(app,collection,id,data,version,updated_at)
        values('sq_journal','days',v_jd,jsonb_build_object('items',jsonb_build_array(v_jitem)),1,v_ts);
    elsif exists (select 1 from jsonb_array_elements(case when jsonb_typeof(v_chk->'items')='array' then v_chk->'items' else '[]'::jsonb end) e
                  where e->>'at' = v_jitem->>'at' and e->>'said' = v_jitem->>'said') then
      update sq_docs d
         set data = jsonb_set(d.data,'{items}',(
               select jsonb_agg(case when e->>'at' = v_jitem->>'at' and e->>'said' = v_jitem->>'said'
                 then e || jsonb_build_object(
                        'status',case when v_jitem->>'status' = 'filed' then 'filed' else coalesce(e->>'status','pending') end,
                        'text',coalesce(nullif(e->>'text',''),v_jitem->>'text',''),
                        'topics',(select coalesce(jsonb_agg(distinct y),'[]'::jsonb) from jsonb_array_elements(coalesce(e->'topics','[]'::jsonb) || coalesce(v_jitem->'topics','[]'::jsonb)) y),
                        'docs',(select coalesce(jsonb_agg(distinct y),'[]'::jsonb) from jsonb_array_elements(coalesce(e->'docs','[]'::jsonb) || coalesce(v_jitem->'docs','[]'::jsonb)) y))
                 else e end order by o)
               from jsonb_array_elements(d.data->'items') with ordinality t(e,o))),
             version = d.version + 1, updated_at = v_ts
       where d.app='sq_journal' and d.collection='days' and d.id=v_jd;
    else
      update sq_docs d
         set data = jsonb_set(d.data,'{items}',(case when jsonb_typeof(d.data->'items')='array' then d.data->'items' else '[]'::jsonb end) || jsonb_build_array(v_jitem)),
             version = d.version + 1, updated_at = v_ts
       where d.app='sq_journal' and d.collection='days' and d.id=v_jd;
    end if;
    v_jchg := true;
  end if;

  -- the app sees only what still waits to be filed
  if v_jchg then
    select coalesce(jsonb_agg(jsonb_build_object('date',d.id,'at',e->>'at','said',left(e->>'said',400),'src',e->>'src') order by e->>'at'),'[]'::jsonb) into v_pend
    from sq_docs d cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'items')='array' then d.data->'items' else '[]'::jsonb end) e
    where d.app='sq_journal' and d.collection='days'
      and d.id >= to_char((v_ts - interval '60 days') at time zone 'Asia/Jerusalem','YYYY-MM-DD')
      and e->>'status' = 'pending';
    insert into sq_docs(app,collection,id,data,version,updated_at)
      values('sidequests','settings','journal_pending',jsonb_build_object('n',jsonb_array_length(v_pend),'items',v_pend,'at',v_z),1,v_ts)
    on conflict (app,collection,id) do update
      set data = excluded.data, version = sq_docs.version + 1, updated_at = v_ts
      where sq_docs.data->'items' is distinct from excluded.data->'items';
  end if;

  return v_res;
end
$fn$;

revoke all on function public.sq_door(jsonb) from public, anon, authenticated;
grant execute on function public.sq_door(jsonb) to service_role;
