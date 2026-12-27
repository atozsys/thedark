-- The Dark: accounts, friends and encrypted chats, inside an existing Supabase project.
-- Paste ALL of this into the SQL Editor and press Run. Safe to run again.
-- It only creates or changes things named thedark_*, and touches no other table.
--
-- The phones encrypt chats, labels and slambook answers before sending, so those
-- columns hold unreadable text. Usernames, display names, bios, who is friends
-- with whom, and times are readable here. The public key cannot reach any table
-- directly: everything goes through the functions, which check a sign-in token
-- or a room secret.

begin;

-- ---------- tables ----------
create table if not exists public.thedark_users (
  username     text primary key check (username ~ '^[a-z][a-z0-9_]{2,19}$'),
  name         text not null check (length(name) between 1 and 30),
  bio          text not null default '' check (length(bio) <= 140),
  look         jsonb not null default '{}' check (length(look::text) < 200),
  pub          text not null check (length(pub) < 500),      -- public key
  vault        text not null check (length(vault) < 2000),   -- private key, locked with the password
  secret       bytea not null,
  fails        integer not null default 0,
  locked_until timestamptz,
  hidden       boolean not null default false,
  admin        boolean not null default false,
  banned       boolean not null default false,
  created_at   timestamptz not null default now(),
  seen_at      timestamptz not null default now()
);
create table if not exists public.thedark_sessions (
  token    bytea primary key,
  username text not null references public.thedark_users on delete cascade,
  used_at  timestamptz not null default now()
);
create table if not exists public.thedark_links (
  a text not null references public.thedark_users on delete cascade,
  b text not null references public.thedark_users on delete cascade,
  asked_by text not null,
  friends boolean not null default false,
  mine_a text check (length(mine_a) < 2000), mine_b text check (length(mine_b) < 2000),  -- private labels, encrypted
  note_a text check (length(note_a) < 2000), note_b text check (length(note_b) < 2000),  -- labels shown to the other, encrypted
  created_at timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
create index if not exists thedark_links_b on public.thedark_links (b);
create table if not exists public.thedark_blocks (
  who text not null references public.thedark_users on delete cascade,
  whom text not null references public.thedark_users on delete cascade,
  primary key (who, whom)
);
create table if not exists public.thedark_reports (
  id bigint generated always as identity primary key,
  by_user text not null, about text not null references public.thedark_users on delete cascade,
  reason text not null check (length(reason) between 1 and 500),
  done boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.thedark_devices (
  endpoint text primary key check (length(endpoint) < 1000),
  username text not null references public.thedark_users on delete cascade,
  used_at timestamptz not null default now()
);
create table if not exists public.thedark_config (key text primary key, value jsonb not null);

create table if not exists public.thedark_rooms (
  id text primary key check (id ~ '^[a-z0-9]{8,32}$'),
  secret bytea not null,
  created_at timestamptz not null default now(), used_at timestamptz not null default now()
);
create sequence if not exists public.thedark_seq;
create table if not exists public.thedark_items (
  room text not null references public.thedark_rooms (id) on delete cascade,
  id text not null check (length(id) between 1 and 80),
  seq bigint not null default nextval('public.thedark_seq'),
  who text not null check (who in ('h', 'g')),
  body text check (length(body) <= 3000000),  -- encrypted; null once deleted
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (room, id)
);
alter table public.thedark_items add column if not exists created_at timestamptz not null default now();
create index if not exists thedark_items_sync on public.thedark_items (room, seq);
create index if not exists thedark_items_expiry on public.thedark_items (expires_at) where expires_at is not null;

-- Left over from the first version of this script; nothing ever used them.
drop table if exists public.thedark_push;
drop function if exists public.thedark_open(text, text), public.thedark_put(text, text, text, text, text, integer),
  public.thedark_since(text, text, bigint, integer), public.thedark_burn(text, text),
  public.thedark_push_save(text, text, text, text, jsonb);

-- ---------- internal helpers ----------
create or replace function public.thedark_hash(t text) returns bytea language sql immutable set search_path = '' as $$ select sha256(convert_to(t, 'UTF8')) $$;

create or replace function public.thedark_who(p_token text) returns text
language plpgsql security definer set search_path = '' as $$
declare u text;
begin
  update public.thedark_sessions s set used_at = now() from public.thedark_users x
   where s.token = public.thedark_hash(p_token) and x.username = s.username and not x.banned and s.used_at > now() - interval '90 days'
  returning s.username into u;
  if u is null then raise exception 'thedark: signed out' using errcode = '28000'; end if;
  update public.thedark_users set seen_at = now() where username = u and seen_at < now() - interval '20 seconds';
  return u;
end $$;

create or replace function public.thedark_check(p_room text, p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Updating the row also makes writers in one room take turns, so nothing is missed when syncing.
  update public.thedark_rooms set used_at = now() where id = p_room and secret = public.thedark_hash(p_secret);
  if not found then raise exception 'thedark: no access' using errcode = '42501'; end if;
  delete from public.thedark_items where expires_at <= now();
end $$;

create or replace function public.thedark_blocked(x text, y text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.thedark_blocks where (who = x and whom = y) or (who = y and whom = x)) $$;

create or replace function public.thedark_token(p_user text) returns text
language plpgsql security definer set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.thedark_sessions (token, username) values (public.thedark_hash(t), p_user);
  delete from public.thedark_sessions where used_at < now() - interval '90 days';
  return t;
end $$;

-- ---------- accounts ----------
create or replace function public.thedark_signup(p_user text, p_secret text, p_name text, p_look jsonb, p_pub text, p_vault text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if length(p_secret) < 40 then raise exception 'thedark: weak secret' using errcode = '22023'; end if;
  insert into public.thedark_users (username, name, look, pub, vault, secret) values (p_user, p_name, p_look, p_pub, p_vault, public.thedark_hash(p_secret))
    on conflict do nothing;
  if not found then return '{"ok": false, "why": "taken"}'; end if;
  return jsonb_build_object('ok', true, 'token', public.thedark_token(p_user));
end $$;

create or replace function public.thedark_login(p_user text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u public.thedark_users;
begin
  select * into u from public.thedark_users where username = p_user for update;
  if u.username is null then return '{"ok": false, "why": "wrong"}'; end if;
  if u.locked_until > now() then return '{"ok": false, "why": "wait"}'; end if;
  if u.secret <> public.thedark_hash(p_secret) then
    update public.thedark_users set fails = case when fails >= 9 then 0 else fails + 1 end,
      locked_until = case when fails >= 9 then now() + interval '5 minutes' end where username = p_user;
    return '{"ok": false, "why": "wrong"}';
  end if;
  if u.banned then return '{"ok": false, "why": "banned"}'; end if;
  update public.thedark_users set fails = 0, locked_until = null, seen_at = now() where username = p_user;
  return jsonb_build_object('ok', true, 'token', public.thedark_token(p_user), 'name', u.name, 'bio', u.bio, 'look', u.look, 'pub', u.pub, 'vault', u.vault, 'admin', u.admin, 'hidden', u.hidden);
end $$;

create or replace function public.thedark_logout(p_token text) returns void language sql security definer set search_path = '' as
$$ delete from public.thedark_sessions where token = public.thedark_hash(p_token) $$;

create or replace function public.thedark_profile(p_token text, p_name text, p_bio text, p_look jsonb, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u text := public.thedark_who(p_token);
begin update public.thedark_users set name = p_name, bio = p_bio, look = p_look, hidden = p_hidden where username = u; end $$;

create or replace function public.thedark_password(p_token text, p_old text, p_new text, p_vault text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u text := public.thedark_who(p_token);
begin
  if length(p_new) < 40 then raise exception 'thedark: weak secret' using errcode = '22023'; end if;
  update public.thedark_users set secret = public.thedark_hash(p_new), vault = p_vault where username = u and secret = public.thedark_hash(p_old);
  if not found then return false; end if;
  delete from public.thedark_sessions where username = u and token <> public.thedark_hash(p_token);
  return true;
end $$;

create or replace function public.thedark_delete_me(p_token text, p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u text := public.thedark_who(p_token);
begin delete from public.thedark_users where username = u and secret = public.thedark_hash(p_secret); return found; end $$;

-- ---------- people ----------
create or replace function public.thedark_find(p_token text, p_q text) returns table (username text, name text, bio text, look jsonb, pub text)
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token); q text := lower(trim(p_q));
begin
  if length(q) < 2 then return; end if;
  return query select u.username, u.name, u.bio, u.look, u.pub from public.thedark_users u
    where u.username <> me and not u.banned and not public.thedark_blocked(me, u.username)
      and (u.username = q or (not u.hidden and (starts_with(u.username, q) or starts_with(lower(u.name), q))))
    order by (u.username = q) desc, u.username limit 20;
end $$;

-- Ask someone. If they already asked you, you are friends straight away.
create or replace function public.thedark_ask(p_token text, p_user text, p_mine text, p_note text) returns text
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token); l public.thedark_links; first boolean := me < p_user;
begin
  if me = p_user or public.thedark_blocked(me, p_user) or not exists (select 1 from public.thedark_users where username = p_user and not banned) then return 'no'; end if;
  if (select count(*) from public.thedark_links where asked_by = me and not friends) >= 30 then return 'slow'; end if;
  insert into public.thedark_links (a, b, asked_by) values (least(me, p_user), greatest(me, p_user), me) on conflict do nothing;
  update public.thedark_links set friends = friends or asked_by <> me,
    mine_a = case when first then p_mine else mine_a end, note_a = case when first then p_note else note_a end,
    mine_b = case when first then mine_b else p_mine end, note_b = case when first then note_b else p_note end
   where a = least(me, p_user) and b = greatest(me, p_user) returning * into l;
  return case when l.friends then 'friends' else 'asked' end;
end $$;

create or replace function public.thedark_label(p_token text, p_user text, p_mine text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  if me < p_user then update public.thedark_links set mine_a = p_mine, note_a = p_note where a = me and b = p_user;
  else update public.thedark_links set mine_b = p_mine, note_b = p_note where a = p_user and b = me; end if;
end $$;

-- Say no to a request, cancel one, or stop being friends. Optionally block.
create or replace function public.thedark_unfriend(p_token text, p_user text, p_block boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  delete from public.thedark_links where a = least(me, p_user) and b = greatest(me, p_user);
  if p_block then insert into public.thedark_blocks (who, whom) values (me, p_user) on conflict do nothing; end if;
end $$;
create or replace function public.thedark_blocklist(p_token text) returns setof text language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token); begin return query select whom from public.thedark_blocks where who = me order by whom; end $$;
create or replace function public.thedark_unblock(p_token text, p_user text) returns void language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token); begin delete from public.thedark_blocks where who = me and whom = p_user; end $$;

create or replace function public.thedark_report(p_token text, p_user text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  if (select count(*) from public.thedark_reports where by_user = me and created_at > now() - interval '1 day') < 20 then
    insert into public.thedark_reports (by_user, about, reason) values (me, p_user, p_reason);
  end if;
end $$;

create or replace function public.thedark_people(p_token text)
returns table (username text, name text, bio text, look jsonb, pub text, friends boolean, asked_me boolean, mine text, note text, seen integer)
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  return query select u.username, u.name, u.bio, u.look, u.pub, l.friends, l.asked_by <> me,
    case when l.a = me then l.mine_a else l.mine_b end, case when l.a = me then l.note_b else l.note_a end,
    case when l.friends then extract(epoch from now() - u.seen_at)::integer end
  from public.thedark_links l join public.thedark_users u on u.username = case when l.a = me then l.b else l.a end
  where (l.a = me or l.b = me) and not u.banned;
end $$;

-- ---------- rooms ----------
create or replace function public.thedark_open(p_token text, p_room text, p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform public.thedark_who(p_token);
  if length(p_secret) < 40 then raise exception 'thedark: weak secret' using errcode = '22023'; end if;
  insert into public.thedark_rooms (id, secret) values (p_room, public.thedark_hash(p_secret)) on conflict (id) do nothing;
  perform public.thedark_check(p_room, p_secret);
  return true;
end $$;

-- Save or edit one item. p_ttl is its lifetime in seconds; null keeps it.
create or replace function public.thedark_put(p_room text, p_secret text, p_id text, p_who text, p_body text, p_ttl integer default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  perform public.thedark_check(p_room, p_secret);
  if coalesce(p_body, '') = '' then raise exception 'thedark: empty' using errcode = '22023'; end if;
  if (select count(*) from public.thedark_items where room = p_room) >= 20000
     or (p_id like 'f:%' and (select coalesce(sum(octet_length(body)), 0) from public.thedark_items where room = p_room and id like 'f:%') > 60000000) then
    raise exception 'thedark: room is full' using errcode = '54000';
  end if;
  -- Editing keeps the original timer and never brings back a deleted message.
  insert into public.thedark_items as i (room, id, who, body, expires_at)
  values (p_room, p_id, p_who, p_body, case when p_ttl is null then null else now() + make_interval(secs => greatest(1, least(p_ttl, 2592000))) end)
  on conflict (room, id) do update
    set body = excluded.body, seq = nextval('public.thedark_seq'), updated_at = now(), expires_at = case when i.body is null then excluded.expires_at else i.expires_at end
    where i.who = excluded.who and (i.body is not null or i.id not like 'm:%')
  returning seq into n;
  -- "seal:x:h" and "seal:x:g" open for each other only once both exist.
  if p_id like 'seal:%' and n is not null then
    update public.thedark_items set seq = nextval('public.thedark_seq') where room = p_room and body is not null
      and id = left(p_id, length(p_id) - 1) || case p_who when 'h' then 'g' else 'h' end;
  end if;
  return n;
end $$;

-- What changed after p_after. body: null = deleted, '' = sealed until you answer too.
create or replace function public.thedark_since(p_room text, p_secret text, p_who text, p_after bigint default 0)
returns table (id text, seq bigint, who text, body text, left_s integer, age_s integer)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.thedark_check(p_room, p_secret);
  return query select i.id, i.seq, i.who,
      case when i.body is not null and i.id like 'seal:%' and i.who <> p_who and not exists (select 1 from public.thedark_items o
        where o.room = p_room and o.who = p_who and o.body is not null and o.id = left(i.id, length(i.id) - 1) || p_who) then '' else i.body end,
      extract(epoch from i.expires_at - now())::integer, extract(epoch from now() - i.created_at)::integer
    from public.thedark_items i
    where i.room = p_room and i.seq > p_after and i.id not like 'f:%'
      and (p_after > 0 or (i.body is not null and (i.id not like 'm:%' or i.seq >= coalesce((select min(z.seq) from
        (select y.seq from public.thedark_items y where y.room = p_room and y.id like 'm:%' and y.body is not null order by y.seq desc limit 300) z), 0))))
    order by i.seq limit 1000;
end $$;

create or replace function public.thedark_file(p_room text, p_secret text, p_id text) returns text
language plpgsql security definer set search_path = '' as $$
begin perform public.thedark_check(p_room, p_secret); return (select body from public.thedark_items where room = p_room and id = p_id); end $$;

-- Wipe content for good. Empty markers stay 30 days so the other phone removes its copy too. No ids = the whole chat.
create or replace function public.thedark_delete(p_room text, p_secret text, p_ids text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform public.thedark_check(p_room, p_secret);
  update public.thedark_items set body = null, seq = nextval('public.thedark_seq'), updated_at = now(), expires_at = now() + interval '30 days'
   where room = p_room and body is not null and (id = any (p_ids) or (p_ids is null and (id like 'm:%' or id like 'f:%' or id like 'r:%' or id like 'yes:%')));
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.thedark_burn(p_room text, p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin perform public.thedark_check(p_room, p_secret); delete from public.thedark_rooms where id = p_room; end $$;

-- For the chat list: unread count and last message of several rooms at once.
-- p_rooms = [{"room", "secret", "who", "after"}]
create or replace function public.thedark_news(p_token text, p_rooms jsonb) returns table (room text, unread integer, last_seq bigint, last_who text, last_body text, age_s integer)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.thedark_who(p_token);
  return query
  select r.id, (select count(*)::integer from public.thedark_items i where i.room = r.id and i.id like 'm:%' and i.body is not null and (i.expires_at is null or i.expires_at > now())
        and i.who <> q.who and i.seq > greatest(q.after, coalesce((select max(m.seq) from public.thedark_items m where m.room = r.id and m.who = q.who and m.id like 'm:%'), 0))),
    x.seq, x.who, case when length(x.body) < 6000 then x.body end, extract(epoch from now() - x.created_at)::integer
  from jsonb_to_recordset(p_rooms) as q(room text, secret text, who text, after bigint)
  join public.thedark_rooms r on r.id = q.room and r.secret = public.thedark_hash(q.secret)
  left join lateral (select i.* from public.thedark_items i where i.room = r.id and i.id like 'm:%' and i.body is not null and (i.expires_at is null or i.expires_at > now()) order by i.seq desc limit 1) x on true
  limit 300;
end $$;

-- ---------- notifications ----------
create or replace function public.thedark_device(p_token text, p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  if p_endpoint !~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    raise exception 'thedark: unknown push service' using errcode = '22023'; end if;
  insert into public.thedark_devices (endpoint, username) values (p_endpoint, me) on conflict (endpoint) do update set username = me, used_at = now();
  delete from public.thedark_devices d where d.username = me and d.endpoint not in (select e.endpoint from public.thedark_devices e where e.username = me order by e.used_at desc limit 5);
end $$;
create or replace function public.thedark_undevice(p_endpoint text) returns void language sql security definer set search_path = '' as $$ delete from public.thedark_devices where endpoint = p_endpoint $$;
-- Only the notification function (service role) may call this: where to ring p_to, if p_token's owner is linked to them.
create or replace function public.thedark_targets(p_token text, p_to text) returns setof text
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  return query select d.endpoint from public.thedark_devices d where d.username = p_to and not public.thedark_blocked(me, p_to)
    and exists (select 1 from public.thedark_links l where l.a = least(me, p_to) and l.b = greatest(me, p_to));
end $$;

-- ---------- admin (never includes chats) ----------
create or replace function public.thedark_admin(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  if not exists (select 1 from public.thedark_users where username = me and admin) then raise exception 'thedark: not admin' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select coalesce(jsonb_agg(jsonb_build_object('username', u.username, 'name', u.name, 'banned', u.banned, 'admin', u.admin, 'joined', u.created_at::date,
        'seen', extract(epoch from now() - u.seen_at)::integer, 'friends', (select count(*) from public.thedark_links l where l.friends and u.username in (l.a, l.b))) order by u.created_at desc), '[]')
        from (select * from public.thedark_users order by created_at desc limit 500) u),
    'reports', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'by', r.by_user, 'about', r.about, 'reason', r.reason, 'on', r.created_at::date) order by r.id desc), '[]') from public.thedark_reports r where not r.done),
    'total', (select count(*) from public.thedark_users), 'today', (select count(*) from public.thedark_users where seen_at > now() - interval '1 day'),
    'chats', (select count(*) from public.thedark_rooms), 'bytes', pg_total_relation_size('public.thedark_items'));
end $$;
create or replace function public.thedark_admin_do(p_token text, p_what text, p_user text, p_report bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare me text := public.thedark_who(p_token);
begin
  if not exists (select 1 from public.thedark_users where username = me and admin) then raise exception 'thedark: not admin' using errcode = '42501'; end if;
  if p_what in ('ban', 'unban') and p_user <> me then
    update public.thedark_users set banned = (p_what = 'ban') where username = p_user;
    if p_what = 'ban' then delete from public.thedark_sessions where username = p_user; end if;
  elsif p_what = 'done' then update public.thedark_reports set done = true where id = p_report; end if;
end $$;
-- Run by hand in the SQL Editor:  select public.thedark_make_admin('your_username');
create or replace function public.thedark_make_admin(p_user text) returns text language plpgsql set search_path = '' as $$
begin update public.thedark_users set admin = true where username = lower(p_user);
  return case when found then p_user || ' is now admin. Sign out and in again.' else 'No such username yet. Create the account in the app first.' end; end $$;

-- ---------- lock the doors ----------
do $$
declare x record;
begin
  for x in select format('public.%I', tablename) t from pg_catalog.pg_tables where schemaname = 'public' and tablename like 'thedark\_%' loop
    execute 'alter table ' || x.t || ' enable row level security';
    execute 'revoke all on ' || x.t || ' from public, anon, authenticated';
  end loop;
  revoke all on sequence public.thedark_seq from public, anon, authenticated;
  for x in select p.oid::regprocedure::text f, p.proname n from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'thedark\_%' loop
    execute 'revoke all on function ' || x.f || ' from public, anon, authenticated';
    if x.n not in ('thedark_hash', 'thedark_who', 'thedark_check', 'thedark_blocked', 'thedark_token', 'thedark_targets', 'thedark_make_admin') then
      execute 'grant execute on function ' || x.f || ' to anon, authenticated';
    end if;
  end loop;
  grant all on public.thedark_config, public.thedark_devices to service_role;
  grant execute on function public.thedark_targets(text, text), public.thedark_undevice(text) to service_role;
end $$;

commit;
notify pgrst, 'reload schema';
select 'The Dark is ready' as result;
