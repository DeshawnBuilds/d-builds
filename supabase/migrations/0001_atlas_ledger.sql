-- ATLAS Ledger: append-only, hash-chained tables with single-owner access.
-- Applied to the "ATLAS Ledger" Supabase project on 2026-12-09.

-- ---------- owner ----------
create table public.atlas_owner (
  id boolean primary key default true check (id),
  user_id uuid,
  claim_hash text not null,
  claimed_at timestamptz
);
alter table public.atlas_owner enable row level security; -- no policies: reachable only through the functions below

create function public.atlas_is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atlas_owner where user_id = (select auth.uid()));
$$;

create function public.atlas_owner_claimed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atlas_owner where user_id is not null);
$$;

create function public.atlas_claim(code text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return false; end if;
  update public.atlas_owner
     set user_id = (select auth.uid()), claimed_at = now()
   where user_id is null
     and claim_hash = encode(sha256(convert_to(code, 'UTF8')), 'hex');
  return found;
end $$;

-- ---------- ledger tables ----------
create table public.atlas_calls (
  id text primary key,
  num int not null unique,
  title text not null,
  mechanism text not null,
  evidence jsonb not null default '[]',
  invalidation jsonb not null default '[]',
  confidence text,
  horizon text,
  watchlist text,
  layer text,
  logged_on date not null,
  research_as_of date,
  check_on date not null,
  check_note text,
  probability numeric check (probability is null or (probability >= 0 and probability <= 1)),
  created_at timestamptz not null default now()
);

create table public.atlas_entries (
  id text primary key default gen_random_uuid()::text,
  call_id text not null references public.atlas_calls(id),
  kind text not null check (kind in ('note','tag','score','amend','recheck','probability')),
  timing text check (timing is null or timing in ('early','between','late')),
  verdict text check (verdict is null or verdict in ('right','wrong','partly')),
  next_check date,
  probability numeric check (probability is null or (probability >= 0 and probability <= 1)),
  text text not null default '',
  at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.atlas_checks (
  id text primary key default gen_random_uuid()::text,
  hunch text not null,
  scope text,
  assessed_by text,
  sources jsonb not null default '[]',
  result jsonb not null default '{}',
  at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.atlas_positions (
  id text primary key default gen_random_uuid()::text,
  call_id text not null references public.atlas_calls(id),
  skip boolean not null default false,
  reason text,
  ticker text,
  name text,
  benchmark text,
  edge text,
  price_question text,
  exit_rule text,
  note text,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.atlas_plans (
  id text primary key default gen_random_uuid()::text,
  call_id text references public.atlas_calls(id),
  ticker text not null,
  instrument text not null check (instrument in ('stock','put','call')),
  side text not null default 'long' check (side in ('long','short')),
  thesis_line text not null,
  trigger_text text,
  entry_low numeric,
  entry_high numeric,
  stop numeric,
  target numeric,
  time_stop date,
  account numeric,
  risk_pct numeric,
  qty numeric,
  max_loss numeric,
  reward_risk numeric,
  strike numeric,
  expiry date,
  premium numeric,
  contracts int,
  breakeven numeric,
  premortem text,
  checklist jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table public.atlas_fills (
  id text primary key default gen_random_uuid()::text,
  position_id text references public.atlas_positions(id),
  plan_id text references public.atlas_plans(id),
  kind text not null default 'open' check (kind in ('open','close')),
  ticker text not null,
  price numeric not null check (price > 0),
  bench_ticker text,
  bench_price numeric check (bench_price is null or bench_price > 0),
  qty numeric,
  source text not null default 'typed',
  note text,
  at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.atlas_chain (
  seq bigint generated always as identity primary key,
  tbl text not null,
  row_id text not null,
  row_hash text not null,
  prev_hash text not null,
  at timestamptz not null default now()
);

create index atlas_entries_call_idx on public.atlas_entries (call_id, at);
create index atlas_positions_call_idx on public.atlas_positions (call_id);
create index atlas_plans_call_idx on public.atlas_plans (call_id);
create index atlas_fills_position_idx on public.atlas_fills (position_id);
create index atlas_fills_plan_idx on public.atlas_fills (plan_id);

-- ---------- append-only + hash chain ----------
create function public.atlas_no_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'ATLAS ledger rows are append-only (% on %)', tg_op, tg_table_name;
end $$;

create function public.atlas_chain_append() returns trigger
language plpgsql security definer set search_path = '' set timezone = 'UTC' as $$
declare prev text; h text;
begin
  perform pg_advisory_xact_lock(727001);
  select row_hash into prev from public.atlas_chain order by seq desc limit 1;
  prev := coalesce(prev, 'genesis');
  h := encode(sha256(convert_to(prev || '|' || tg_table_name || '|' || to_jsonb(new)::text, 'UTF8')), 'hex');
  insert into public.atlas_chain (tbl, row_id, row_hash, prev_hash) values (tg_table_name, new.id, h, prev);
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['atlas_calls','atlas_entries','atlas_checks','atlas_positions','atlas_plans','atlas_fills'] loop
    execute format('create trigger %I after insert on public.%I for each row execute function public.atlas_chain_append()', t || '_chain', t);
    execute format('create trigger %I before update or delete on public.%I for each row execute function public.atlas_no_change()', t || '_lock', t);
    execute format('create trigger %I before truncate on public.%I for each statement execute function public.atlas_no_change()', t || '_notrunc', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select public.atlas_is_owner()))', t || '_owner_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select public.atlas_is_owner()))', t || '_owner_add', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke update, delete, truncate on public.%I from authenticated', t);
  end loop;
end $$;

create trigger atlas_chain_lock before update or delete on public.atlas_chain
  for each row execute function public.atlas_no_change();
create trigger atlas_chain_notrunc before truncate on public.atlas_chain
  for each statement execute function public.atlas_no_change();
alter table public.atlas_chain enable row level security;
create policy atlas_chain_owner_read on public.atlas_chain for select to authenticated
  using ((select public.atlas_is_owner()));
revoke all on public.atlas_chain from anon;
revoke insert, update, delete, truncate on public.atlas_chain from authenticated;

-- Recomputes every hash from the stored rows. Returns hashes and counts only.
create function public.atlas_verify_chain()
returns table (ok boolean, checked bigint, head text, broken_seq bigint)
language plpgsql security definer set search_path = '' set timezone = 'UTC' as $$
declare r record; prev text := 'genesis'; payload text; h text; n bigint := 0;
begin
  for r in select * from public.atlas_chain order by seq loop
    execute format('select to_jsonb(t)::text from public.%I t where id = $1', r.tbl) into payload using r.row_id;
    h := encode(sha256(convert_to(prev || '|' || r.tbl || '|' || coalesce(payload, ''), 'UTF8')), 'hex');
    if payload is null or r.prev_hash <> prev or r.row_hash <> h then
      return query select false, n, prev, r.seq;
      return;
    end if;
    prev := r.row_hash;
    n := n + 1;
  end loop;
  return query select true, n, prev, null::bigint;
end $$;

-- ---------- function access ----------
revoke execute on function public.atlas_no_change() from public, anon, authenticated;
revoke execute on function public.atlas_chain_append() from public, anon, authenticated;
revoke execute on function public.atlas_claim(text) from public, anon;
revoke execute on function public.atlas_is_owner() from public, anon;
revoke execute on function public.atlas_owner_claimed() from public, anon;
revoke execute on function public.atlas_verify_chain() from public, anon;
grant execute on function public.atlas_claim(text) to authenticated;
grant execute on function public.atlas_is_owner() to authenticated;
grant execute on function public.atlas_owner_claimed() to authenticated;
grant execute on function public.atlas_verify_chain() to authenticated;
