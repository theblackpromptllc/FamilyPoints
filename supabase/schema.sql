-- ============================================================================
-- Family Points — Supabase schema, seed data, realtime & business logic
-- ----------------------------------------------------------------------------
-- Run this ONCE in your Supabase project:
--   Supabase Dashboard -> SQL Editor -> New query -> paste this whole file -> Run
-- It is safe to re-run: tables use IF NOT EXISTS and seeds only insert when the
-- table is empty, so you won't get duplicate rows.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------
create table if not exists kids (
  id           uuid primary key default gen_random_uuid(),
  name         text    not null,
  age          int     not null default 0,
  daily_goal   int     not null default 10,
  daily_points int     not null default 0,
  bank_points  int     not null default 0,
  sort_order   int     not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists behaviors (
  id            uuid primary key default gen_random_uuid(),
  label         text    not null,
  points        int     not null default 1,
  category      text    not null default 'Responsibility',
  assigned_kid  uuid    references kids(id) on delete cascade,  -- null = all kids
  team_kindness boolean not null default false,                 -- counts toward team bar
  active        boolean not null default true,
  sort_order    int     not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists point_log (
  id          uuid primary key default gen_random_uuid(),
  kid_id      uuid not null references kids(id) on delete cascade,
  behavior_id uuid references behaviors(id) on delete set null,
  points      int  not null default 0,
  status      text not null default 'pending',  -- pending | approved | denied
  note        text,
  created_at  timestamptz not null default now()
);

create table if not exists rewards (
  id         uuid primary key default gen_random_uuid(),
  label      text not null,
  cost       int  not null default 10,
  active     boolean not null default true,
  sort_order int  not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists redemptions (
  id         uuid primary key default gen_random_uuid(),
  kid_id     uuid not null references kids(id) on delete cascade,
  reward_id  uuid references rewards(id) on delete set null,
  cost       int  not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists team_kindness (
  id                  uuid primary key default gen_random_uuid(),
  team_daily_points   int     not null default 0,
  team_goal           int     not null default 10,
  bonus_per_kid       int     not null default 5,
  bonus_awarded_today boolean not null default false
);

create table if not exists settings (
  id              uuid primary key default gen_random_uuid(),
  parent_pin      text not null default '1234',
  daily_reset_time time not null default '06:00'
);

create index if not exists point_log_status_idx on point_log (status, created_at);
create index if not exists behaviors_assigned_idx on behaviors (assigned_kid);

-- ----------------------------------------------------------------------------
-- Row Level Security
-- This is a single shared family board with no individual logins, so the public
-- anon key is allowed to read and write everything. Parent-only actions are
-- gated by a PIN in the app UI. Never expose your service_role key in the app.
-- ----------------------------------------------------------------------------
alter table kids          enable row level security;
alter table behaviors     enable row level security;
alter table point_log     enable row level security;
alter table rewards       enable row level security;
alter table redemptions   enable row level security;
alter table team_kindness enable row level security;
alter table settings      enable row level security;

do $$
declare t text;
begin
  foreach t in array array['kids','behaviors','point_log','rewards','redemptions','team_kindness','settings']
  loop
    execute format('drop policy if exists "family_all" on %I', t);
    execute format(
      'create policy "family_all" on %I for all to anon, authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Realtime
-- REPLICA IDENTITY FULL lets the client see the full OLD row on updates, which
-- is how the board detects "a kid just crossed their goal" / "team bonus fired"
-- to trigger celebrations.
-- ----------------------------------------------------------------------------
alter table kids          replica identity full;
alter table team_kindness replica identity full;
alter table point_log     replica identity full;

do $$
declare t text;
begin
  foreach t in array array['kids','behaviors','point_log','rewards','redemptions','team_kindness','settings']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Business logic (atomic, race-safe RPCs called from the app)
-- ----------------------------------------------------------------------------

-- Add to the shared team bar and, if the goal is reached for the first time
-- today, give every kid the bonus and flag the celebration.
create or replace function bump_team_kindness(p_amount int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare t team_kindness%rowtype;
begin
  update team_kindness
     set team_daily_points = greatest(0, team_daily_points + p_amount);

  select * into t from team_kindness limit 1;

  if t.team_daily_points >= t.team_goal and not t.bonus_awarded_today then
    update kids
       set daily_points = daily_points + t.bonus_per_kid,
           bank_points  = bank_points  + t.bonus_per_kid;
    update team_kindness set bonus_awarded_today = true;
  end if;
end;
$$;

-- Approve a pending request: credit the kid and, if the behavior counts toward
-- team kindness, bump the team bar by 1.
create or replace function approve_request(p_log_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  l point_log%rowtype;
  b behaviors%rowtype;
begin
  select * into l from point_log where id = p_log_id and status = 'pending';
  if not found then
    return;
  end if;

  update kids
     set daily_points = daily_points + l.points,
         bank_points  = bank_points  + l.points
   where id = l.kid_id;

  update point_log set status = 'approved' where id = p_log_id;

  if l.behavior_id is not null then
    select * into b from behaviors where id = l.behavior_id;
    if found and b.team_kindness then
      perform bump_team_kindness(1);
    end if;
  end if;
end;
$$;

create or replace function deny_request(p_log_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update point_log set status = 'denied' where id = p_log_id and status = 'pending';
end;
$$;

-- Manual award (positive points) or remove (negative points). Never goes below 0.
create or replace function award_points(p_kid_id uuid, p_points int, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update kids
     set daily_points = greatest(0, daily_points + p_points),
         bank_points  = greatest(0, bank_points  + p_points)
   where id = p_kid_id;

  insert into point_log (kid_id, behavior_id, points, status, note)
  values (p_kid_id, null, p_points, 'approved', coalesce(p_note, 'Manual adjustment'));
end;
$$;

-- Redeem a reward: requires enough bank points, subtracts the cost, logs it.
create or replace function redeem_reward(p_kid_id uuid, p_reward_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c int;
  bank int;
begin
  select cost into c from rewards where id = p_reward_id;
  if c is null then
    raise exception 'Reward not found';
  end if;

  select bank_points into bank from kids where id = p_kid_id;
  if bank is null then
    raise exception 'Kid not found';
  end if;
  if bank < c then
    raise exception 'Not enough points';
  end if;

  update kids set bank_points = bank_points - c where id = p_kid_id;
  insert into redemptions (kid_id, reward_id, cost) values (p_kid_id, p_reward_id, c);
end;
$$;

-- Reset the day: zero the daily bars and the team bar, keep the banks.
create or replace function reset_day()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update kids set daily_points = 0;
  update team_kindness
     set team_daily_points = 0,
         bonus_awarded_today = false;
end;
$$;

grant execute on function
  bump_team_kindness(int),
  approve_request(uuid),
  deny_request(uuid),
  award_points(uuid, int, text),
  redeem_reward(uuid, uuid),
  reset_day()
to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Seed data (only runs when a table is empty)
-- ----------------------------------------------------------------------------

-- Kids
insert into kids (name, age, daily_goal, sort_order)
select * from (values
  ('Richard', 11, 15, 0),
  ('Jace',     6, 10, 1),
  ('Amira',    5, 10, 2)
) as v(name, age, daily_goal, sort_order)
where not exists (select 1 from kids);

-- Team kindness (single row)
insert into team_kindness (team_daily_points, team_goal, bonus_per_kid, bonus_awarded_today)
select 0, 10, 5, false
where not exists (select 1 from team_kindness);

-- Settings (single row)
insert into settings (parent_pin, daily_reset_time)
select '1234', '06:00'
where not exists (select 1 from settings);

-- Rewards
insert into rewards (label, cost, sort_order)
select * from (values
  ('30 min extra tablet time', 10, 0),
  ('Pick dinner',              15, 1),
  ('Stay up 30 min later',     20, 2),
  ('Choose the family activity', 30, 3)
) as v(label, cost, sort_order)
where not exists (select 1 from rewards);

-- Shared behaviors (assigned_kid = null)
insert into behaviors (label, points, category, assigned_kid, team_kindness, sort_order)
select v.label, v.points, v.category, null, v.team_kindness, v.sort_order
from (values
  ('Cleaned up after myself',                              2, 'Responsibility', false, 0),
  ('Listened the first time',                              2, 'Listening',      false, 1),
  ('Talked kindly to a brother or sister, no name-calling',2, 'Kindness',       true,  2),
  ('Helped someone without being asked',                   2, 'Kindness',       false, 3),
  ('Stayed calm when upset instead of yelling',            3, 'Respect',        false, 4)
) as v(label, points, category, team_kindness, sort_order)
where not exists (select 1 from behaviors);

-- Richard-only behaviors (Big Brother)
insert into behaviors (label, points, category, assigned_kid, team_kindness, sort_order)
select v.label, v.points, 'Big Brother', (select id from kids where name = 'Richard'),
       v.team_kindness, v.sort_order
from (values
  ('Helped a younger sibling without being asked',          3, false, 10),
  ('Showed Jace or Amira how to do something with patience',3, false, 11),
  ('Cooled down a sibling argument instead of joining it',  3, true,  12)
) as v(label, points, team_kindness, sort_order)
where exists (select 1 from kids where name = 'Richard')
  and not exists (select 1 from behaviors where category = 'Big Brother');

-- Chores (assigned per kid)
insert into behaviors (label, points, category, assigned_kid, sort_order)
select v.label, v.points, 'Chores', (select id from kids where name = v.kid), v.sort_order
from (values
  ('Put my toys away',              2, 'Amira',   20),
  ('Put my clothes in the hamper',  2, 'Amira',   21),
  ('Made my bed',                   2, 'Jace',    22),
  ('Cleared my plate after eating', 2, 'Jace',    23),
  ('Took out the trash',            3, 'Richard', 24),
  ('Loaded or unloaded the dishwasher', 3, 'Richard', 25),
  ('Helped with laundry',           3, 'Richard', 26)
) as v(label, points, kid, sort_order)
where not exists (select 1 from behaviors where category = 'Chores');
