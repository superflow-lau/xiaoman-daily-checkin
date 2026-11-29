-- 小满 · 小组打卡 schema
-- 在 Supabase SQL Editor 中整段运行一次即可。

create extension if not exists pgcrypto;

-- 用户资料
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  avatar_color text not null default '#285345',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 小组
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 32),
  invite_code text not null unique check (invite_code ~ '^[A-Z0-9]{6}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 成员：一个用户当前只能在一个小组
create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id),
  unique (user_id)
);

-- 小组共同挑战
create table if not exists public.group_challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null unique references public.groups(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 48),
  rules jsonb not null default '[]'::jsonb,
  start_date date not null default current_date,
  duration_days integer not null default 14 check (duration_days between 1 and 90),
  created_at timestamptz not null default now()
);

-- 每人每天一次小组打卡（不存日记和照片）
create table if not exists public.group_checkins (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  challenge_id uuid not null references public.group_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (challenge_id, user_id, checkin_date)
);

-- 加油：同一天对同一个人只能一次
create table if not exists public.group_nudges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  nudge_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (from_user, to_user, nudge_date)
);

create index if not exists group_members_group_idx on public.group_members(group_id);
create index if not exists group_checkins_group_date_idx on public.group_checkins(group_id, checkin_date desc);
create index if not exists group_checkins_user_date_idx on public.group_checkins(user_id, checkin_date desc);
create index if not exists group_nudges_group_date_idx on public.group_nudges(group_id, nudge_date desc);

-- 安全辅助函数（security definer 避免 RLS 递归）
create or replace function public.is_group_member(gid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_owner(gid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.groups
    where id = gid and owner_id = auth.uid()
  );
$$;

-- 创建小组：自动建立资料、成员、共同挑战
create or replace function public.create_group(
  p_name text,
  p_display_name text,
  p_challenge_title text default '一起坚持 14 天',
  p_duration integer default 14
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  gid uuid;
  code text;
  uid uuid := auth.uid();
  attempts integer := 0;
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if exists (select 1 from public.group_members where user_id = uid) then
    raise exception 'ALREADY_IN_GROUP';
  end if;
  p_name := btrim(p_name);
  p_display_name := btrim(p_display_name);
  p_challenge_title := btrim(p_challenge_title);
  if char_length(p_name) < 1 or char_length(p_display_name) < 1 then
    raise exception 'INVALID_INPUT';
  end if;

  insert into public.profiles (id, display_name)
  values (uid, left(p_display_name, 24))
  on conflict (id) do update
    set display_name = excluded.display_name, updated_at = now();

  loop
    attempts := attempts + 1;
    code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    begin
      insert into public.groups (name, invite_code, owner_id)
      values (left(p_name, 32), code, uid)
      returning id into gid;
      exit;
    exception when unique_violation then
      if attempts >= 8 then raise; end if;
    end;
  end loop;

  insert into public.group_members (group_id, user_id, role)
  values (gid, uid, 'owner');

  insert into public.group_challenges (group_id, title, start_date, duration_days)
  values (gid, left(p_challenge_title, 48), current_date, greatest(1, least(90, p_duration)));

  return gid;
end;
$$;

-- 用 6 位邀请码加入
create or replace function public.join_group(
  p_code text,
  p_display_name text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  gid uuid;
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if exists (select 1 from public.group_members where user_id = uid) then
    raise exception 'ALREADY_IN_GROUP';
  end if;
  if char_length(btrim(p_display_name)) < 1 then raise exception 'INVALID_INPUT'; end if;

  select id into gid from public.groups where invite_code = upper(btrim(p_code));
  if gid is null then raise exception 'INVALID_INVITE_CODE'; end if;

  insert into public.profiles (id, display_name)
  values (uid, left(btrim(p_display_name), 24))
  on conflict (id) do update
    set display_name = excluded.display_name, updated_at = now();

  insert into public.group_members (group_id, user_id, role)
  values (gid, uid, 'member');

  return gid;
end;
$$;

-- 退出小组；组长退出会删除整个小组
create or replace function public.leave_group()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  gid uuid;
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select group_id into gid from public.group_members where user_id = uid;
  if gid is null then return; end if;
  if exists (select 1 from public.groups where id = gid and owner_id = uid) then
    delete from public.groups where id = gid;
  else
    delete from public.group_members where group_id = gid and user_id = uid;
  end if;
end;
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_challenges enable row level security;
alter table public.group_checkins enable row level security;
alter table public.group_nudges enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (true);
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists groups_read on public.groups;
create policy groups_read on public.groups for select to authenticated using (public.is_group_member(id));
drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update to authenticated using (public.is_group_owner(id)) with check (public.is_group_owner(id));

drop policy if exists members_read on public.group_members;
create policy members_read on public.group_members for select to authenticated using (public.is_group_member(group_id));
drop policy if exists members_delete on public.group_members;
create policy members_delete on public.group_members for delete to authenticated using (user_id = auth.uid() or public.is_group_owner(group_id));

drop policy if exists challenges_read on public.group_challenges;
create policy challenges_read on public.group_challenges for select to authenticated using (public.is_group_member(group_id));
drop policy if exists challenges_write on public.group_challenges;
create policy challenges_write on public.group_challenges for update to authenticated using (public.is_group_owner(group_id)) with check (public.is_group_owner(group_id));

drop policy if exists checkins_read on public.group_checkins;
create policy checkins_read on public.group_checkins for select to authenticated using (public.is_group_member(group_id));
drop policy if exists checkins_insert on public.group_checkins;
create policy checkins_insert on public.group_checkins for insert to authenticated with check (user_id = auth.uid() and public.is_group_member(group_id));
drop policy if exists checkins_delete on public.group_checkins;
create policy checkins_delete on public.group_checkins for delete to authenticated using (user_id = auth.uid());

drop policy if exists nudges_read on public.group_nudges;
create policy nudges_read on public.group_nudges for select to authenticated using (public.is_group_member(group_id));
drop policy if exists nudges_insert on public.group_nudges;
create policy nudges_insert on public.group_nudges for insert to authenticated with check (from_user = auth.uid() and public.is_group_member(group_id));

-- 授权
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, update on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select, update on public.group_challenges to authenticated;
grant select, insert, delete on public.group_checkins to authenticated;
grant select, insert on public.group_nudges to authenticated;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_group_owner(uuid) to authenticated;
grant execute on function public.create_group(text, text, text, integer) to authenticated;
grant execute on function public.join_group(text, text) to authenticated;
grant execute on function public.leave_group() to authenticated;

-- 实时
do $$
begin
  alter publication supabase_realtime add table public.group_checkins;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.group_members;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.group_nudges;
exception when duplicate_object then null;
end $$;
