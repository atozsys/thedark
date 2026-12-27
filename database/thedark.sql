-- The Dark: storage for rooms, inside an existing Supabase project.
-- Paste all of this into the SQL Editor and press Run. Safe to run again.
-- It only creates things named thedark_*, and touches no other table.
--
-- Message bodies arrive already encrypted by the phones, so these tables hold
-- unreadable text. Nobody can reach the tables directly with the public key:
-- everything goes through the functions below, which check the room's secret.

begin;

create table if not exists public.thedark_rooms (
  id         text primary key check (id ~ '^[a-z0-9]{8,32}$'),
  secret     bytea not null,                 -- SHA-256 of the room's access secret
  created_at timestamptz not null default now(),
  used_at    timestamptz not null default now()
);

create sequence if not exists public.thedark_seq;

create table if not exists public.thedark_items (
  room       text not null references public.thedark_rooms (id) on delete cascade,
  id         text not null check (length(id) between 1 and 80),
  seq        bigint not null default nextval('public.thedark_seq'),
  who        text not null check (who in ('h', 'g')),
  body       text check (length(body) <= 3000000),   -- encrypted; null once deleted
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (room, id)
);
create index if not exists thedark_items_sync on public.thedark_items (room, seq);
create index if not exists thedark_items_expiry on public.thedark_items (expires_at) where expires_at is not null;

create table if not exists public.thedark_push (
  room       text not null references public.thedark_rooms (id) on delete cascade,
  who        text not null check (who in ('h', 'g')),
  endpoint   text not null check (endpoint ~ '^https://' and length(endpoint) < 1000),
  keys       jsonb not null check (length(keys::text) < 1000),
  updated_at timestamptz not null default now(),
  primary key (room, who, endpoint)
);

alter table public.thedark_rooms enable row level security;
alter table public.thedark_items enable row level security;
alter table public.thedark_push  enable row level security;
revoke all on public.thedark_rooms, public.thedark_items, public.thedark_push from public, anon, authenticated;
revoke all on sequence public.thedark_seq from public, anon, authenticated;

-- Internal: is this the right secret? Also sweeps out whatever has expired.
create or replace function public.thedark_check(p_room text, p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.thedark_rooms set used_at = now()
   where id = p_room and secret = sha256(convert_to(p_secret, 'UTF8'));
  if not found then raise exception 'thedark: no access' using errcode = '42501'; end if;
  delete from public.thedark_items where expires_at <= now();
end $$;

-- Create the room the first time; afterwards just confirm the secret.
create or replace function public.thedark_open(p_room text, p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if length(p_secret) < 40 then raise exception 'thedark: weak secret' using errcode = '22023'; end if;
  insert into public.thedark_rooms (id, secret) values (p_room, sha256(convert_to(p_secret, 'UTF8')))
    on conflict (id) do nothing;
  perform public.thedark_check(p_room, p_secret);
  return true;
end $$;

-- Save or edit one item. p_ttl is its lifetime in seconds; null keeps it.
create or replace function public.thedark_put(p_room text, p_secret text, p_id text, p_who text, p_body text, p_ttl integer default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  perform public.thedark_check(p_room, p_secret);
  if p_body is null then raise exception 'thedark: empty' using errcode = '22023'; end if;
  if (select count(*) from public.thedark_items where room = p_room) >= 5000 then
    raise exception 'thedark: room is full' using errcode = '54000';
  end if;
  -- Editing keeps the original timer and never brings back something deleted.
  insert into public.thedark_items as i (room, id, who, body, expires_at)
  values (p_room, p_id, p_who, p_body, case when p_ttl is null then null else now() + make_interval(secs => greatest(1, least(p_ttl, 2592000))) end)
  on conflict (room, id) do update
    set body = excluded.body, seq = nextval('public.thedark_seq'), updated_at = now()
    where i.body is not null and i.who = excluded.who
  returning seq into n;
  return n;
end $$;

-- Everything new since p_after. A null body means "delete this one".
create or replace function public.thedark_since(p_room text, p_secret text, p_after bigint default 0, p_limit integer default 100)
returns table (id text, seq bigint, who text, body text, expires_at timestamptz, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.thedark_check(p_room, p_secret);
  return query select i.id, i.seq, i.who, i.body, i.expires_at, i.updated_at from public.thedark_items i
    where i.room = p_room and i.seq > p_after order by i.seq limit greatest(1, least(p_limit, 200));
end $$;

-- Wipe the content for good. An empty marker stays 30 days so the other phone removes its copy too.
create or replace function public.thedark_delete(p_room text, p_secret text, p_ids text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform public.thedark_check(p_room, p_secret);
  update public.thedark_items set body = null, seq = nextval('public.thedark_seq'), updated_at = now(), expires_at = now() + interval '30 days'
   where room = p_room and id = any (p_ids) and body is not null;
  get diagnostics n = row_count;
  return n;
end $$;

-- Remove the room and everything in it.
create or replace function public.thedark_burn(p_room text, p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.thedark_check(p_room, p_secret);
  delete from public.thedark_rooms where id = p_room;
end $$;

-- Remember where to send this person's notifications.
create or replace function public.thedark_push_save(p_room text, p_secret text, p_who text, p_endpoint text, p_keys jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.thedark_check(p_room, p_secret);
  insert into public.thedark_push (room, who, endpoint, keys) values (p_room, p_who, p_endpoint, p_keys)
    on conflict (room, who, endpoint) do update set keys = excluded.keys, updated_at = now();
  delete from public.thedark_push x where x.room = p_room and x.who = p_who and x.endpoint not in
    (select y.endpoint from public.thedark_push y where y.room = p_room and y.who = p_who order by y.updated_at desc limit 5);
end $$;

revoke all on function public.thedark_check(text, text) from public, anon, authenticated;
revoke all on function public.thedark_open(text, text), public.thedark_put(text, text, text, text, text, integer),
  public.thedark_since(text, text, bigint, integer), public.thedark_delete(text, text, text[]),
  public.thedark_burn(text, text), public.thedark_push_save(text, text, text, text, jsonb) from public;
grant execute on function public.thedark_open(text, text), public.thedark_put(text, text, text, text, text, integer),
  public.thedark_since(text, text, bigint, integer), public.thedark_delete(text, text, text[]),
  public.thedark_burn(text, text), public.thedark_push_save(text, text, text, text, jsonb) to anon, authenticated;

commit;

select 'The Dark is ready' as result;
