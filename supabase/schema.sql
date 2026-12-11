-- =============================================================================
-- Little Space ♡ — Complete PostgreSQL Schema, Triggers, RPCs & Strict RLS
-- Run this file in your Supabase SQL Editor.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

-- User profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 80),
  avatar_url text,
  whatsapp_number text,
  created_at timestamptz not null default now()
);

-- Shared couple workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  invite_code text not null unique check (char_length(trim(invite_code)) between 4 and 32),
  anniversary_date date,
  special_event_title text,
  special_event_date date,
  love_note_content text,
  love_note_updated_by uuid references public.profiles(id) on delete set null,
  love_note_updated_at timestamptz,
  created_at timestamptz not null default now()
);

-- Workspace membership (strictly max 2 members per workspace; 1 workspace per user in MVP)
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  constraint workspace_members_workspace_user_unique unique (workspace_id, user_id),
  constraint workspace_members_single_workspace_per_user unique (user_id)
);

-- Shared tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  due_time text,
  subtasks jsonb not null default '[]'::jsonb,
  repeat_rule text not null default 'none' check (repeat_rule in ('none', 'daily', 'weekly')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Shared little notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  content text not null default '',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Shared couple bucket list
create table if not exists public.bucket_list (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  category text not null default '',
  is_completed boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete cascade,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------

create index if not exists idx_workspace_members_workspace_id
  on public.workspace_members (workspace_id);

create index if not exists idx_workspace_members_user_id
  on public.workspace_members (user_id);

create index if not exists idx_tasks_workspace_id
  on public.tasks (workspace_id);

create index if not exists idx_tasks_workspace_status
  on public.tasks (workspace_id, status);

create index if not exists idx_tasks_workspace_due_date
  on public.tasks (workspace_id, due_date);

create index if not exists idx_tasks_assigned_to
  on public.tasks (assigned_to);

create index if not exists idx_notes_workspace_updated_at
  on public.notes (workspace_id, updated_at desc);

create index if not exists idx_bucket_list_workspace_completed
  on public.bucket_list (workspace_id, is_completed);

-- -----------------------------------------------------------------------------
-- 3. TRIGGERS & UTILITY FUNCTIONS
-- -----------------------------------------------------------------------------

-- Keep updated_at fresh on tasks and notes
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Partner'
  );

  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(v_display_name, 80),
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enforce strictly at most 2 members per workspace (race-condition safe)
create or replace function public.enforce_max_two_members()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_count integer;
begin
  -- Serialize concurrent joins to the same workspace
  perform pg_advisory_xact_lock(hashtext(new.workspace_id::text));

  select count(*)
    into v_member_count
    from public.workspace_members
   where workspace_id = new.workspace_id;

  if v_member_count >= 2 then
    raise exception 'This workspace already has the maximum of 2 members.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_max_two_members on public.workspace_members;
create trigger trg_enforce_max_two_members
  before insert on public.workspace_members
  for each row execute function public.enforce_max_two_members();

-- -----------------------------------------------------------------------------
-- 4. RLS HELPER FUNCTIONS (SECURITY DEFINER to avoid recursive RLS lookups)
-- -----------------------------------------------------------------------------

create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.workspace_members
     where workspace_id = p_workspace_id
       and user_id = auth.uid()
  );
$$;

create or replace function public.shares_workspace_with(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_profile_id = auth.uid()
    or exists (
      select 1
        from public.workspace_members wm_me
        join public.workspace_members wm_other
          on wm_me.workspace_id = wm_other.workspace_id
       where wm_me.user_id = auth.uid()
         and wm_other.user_id = p_profile_id
    );
$$;

-- -----------------------------------------------------------------------------
-- 5. WORKSPACE ONBOARDING RPC FUNCTIONS
-- -----------------------------------------------------------------------------

-- Generate a readable, unique couple invite code (e.g., LITTLE-4K9M)
create or replace function public.generate_invite_code()
returns text
language plpgsql
as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix text := '';
  v_i integer;
  v_code text;
begin
  loop
    v_suffix := '';
    for v_i in 1..6 loop
      v_suffix := v_suffix || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    end loop;
    v_code := 'LS-' || v_suffix;

    exit when not exists (
      select 1 from public.workspaces where invite_code = v_code
    );
  end loop;

  return v_code;
end;
$$;

-- Create a new couple workspace and add the current user as owner
create or replace function public.create_workspace(p_name text)
returns public.workspaces
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_name text := trim(coalesce(p_name, ''));
  v_workspace public.workspaces;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if char_length(v_clean_name) < 1 or char_length(v_clean_name) > 80 then
    raise exception 'Workspace name must be between 1 and 80 characters.' using errcode = '22023';
  end if;

  -- Ensure profile exists even if user predated trigger
  insert into public.profiles (id, display_name)
  values (v_uid, 'Partner')
  on conflict (id) do nothing;

  if exists (select 1 from public.workspace_members where user_id = v_uid) then
    raise exception 'You already belong to a workspace.' using errcode = 'P0001';
  end if;

  insert into public.workspaces (name, invite_code)
  values (v_clean_name, public.generate_invite_code())
  returning * into v_workspace;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace.id, v_uid, 'owner');

  return v_workspace;
end;
$$;

-- Join an existing workspace using a partner's invite code (strictly max 2 members)
create or replace function public.join_workspace_by_invite_code(p_invite_code text)
returns public.workspaces
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_invite_code, '')));
  v_workspace public.workspaces;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if char_length(v_code) < 4 then
    raise exception 'Please enter a valid invite code.' using errcode = '22023';
  end if;

  -- Ensure profile exists
  insert into public.profiles (id, display_name)
  values (v_uid, 'Partner')
  on conflict (id) do nothing;

  if exists (select 1 from public.workspace_members where user_id = v_uid) then
    raise exception 'You already belong to a workspace.' using errcode = 'P0001';
  end if;

  select *
    into v_workspace
    from public.workspaces
   where upper(invite_code) = v_code;

  if not found then
    raise exception 'Invite code not found. Please double-check with your partner.'
      using errcode = 'P0002';
  end if;

  -- Trigger trg_enforce_max_two_members guarantees <= 2 members atomically
  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace.id, v_uid, 'member');

  return v_workspace;
end;
$$;

grant execute on function public.create_workspace(text) to authenticated;
grant execute on function public.join_workspace_by_invite_code(text) to authenticated;

-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.bucket_list enable row level security;

-- PROFILES
drop policy if exists "profiles_select_self_or_partner" on public.profiles;
create policy "profiles_select_self_or_partner"
  on public.profiles
  for select
  to authenticated
  using (public.shares_workspace_with(id));

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- WORKSPACES
drop policy if exists "workspaces_select_member" on public.workspaces;
create policy "workspaces_select_member"
  on public.workspaces
  for select
  to authenticated
  using (public.is_workspace_member(id));

drop policy if exists "workspaces_update_member" on public.workspaces;
create policy "workspaces_update_member"
  on public.workspaces
  for update
  to authenticated
  using (public.is_workspace_member(id))
  with check (public.is_workspace_member(id));

-- WORKSPACE_MEMBERS
drop policy if exists "workspace_members_select_same_workspace" on public.workspace_members;
create policy "workspace_members_select_same_workspace"
  on public.workspace_members
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "workspace_members_delete_self" on public.workspace_members;
create policy "workspace_members_delete_self"
  on public.workspace_members
  for delete
  to authenticated
  using (user_id = auth.uid());

-- TASKS
drop policy if exists "tasks_select_member" on public.tasks;
create policy "tasks_select_member"
  on public.tasks
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "tasks_insert_member" on public.tasks;
create policy "tasks_insert_member"
  on public.tasks
  for insert
  to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and created_by = auth.uid()
    and (assigned_to is null or public.shares_workspace_with(assigned_to))
  );

drop policy if exists "tasks_update_member" on public.tasks;
create policy "tasks_update_member"
  on public.tasks
  for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (
    public.is_workspace_member(workspace_id)
    and (assigned_to is null or public.shares_workspace_with(assigned_to))
  );

drop policy if exists "tasks_delete_member" on public.tasks;
create policy "tasks_delete_member"
  on public.tasks
  for delete
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- NOTES
drop policy if exists "notes_select_member" on public.notes;
create policy "notes_select_member"
  on public.notes
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "notes_insert_member" on public.notes;
create policy "notes_insert_member"
  on public.notes
  for insert
  to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and created_by = auth.uid()
  );

drop policy if exists "notes_update_member" on public.notes;
create policy "notes_update_member"
  on public.notes
  for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "notes_delete_member" on public.notes;
create policy "notes_delete_member"
  on public.notes
  for delete
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- BUCKET_LIST
drop policy if exists "bucket_list_select_member" on public.bucket_list;
create policy "bucket_list_select_member"
  on public.bucket_list
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "bucket_list_insert_member" on public.bucket_list;
create policy "bucket_list_insert_member"
  on public.bucket_list
  for insert
  to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and created_by = auth.uid()
  );

drop policy if exists "bucket_list_update_member" on public.bucket_list;
create policy "bucket_list_update_member"
  on public.bucket_list
  for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "bucket_list_delete_member" on public.bucket_list;
create policy "bucket_list_delete_member"
  on public.bucket_list
  for delete
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- -----------------------------------------------------------------------------
-- 7. REALTIME REPLICATION (Optional — enables instant partner sync)
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notes'
  ) then
    alter publication supabase_realtime add table public.notes;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bucket_list'
  ) then
    alter publication supabase_realtime add table public.bucket_list;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'workspace_members'
  ) then
    alter publication supabase_realtime add table public.workspace_members;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 8. WORKSPACE MANAGEMENT POLICIES (Remove Partner, Regenerate Code, Leave)
-- Safe to run standalone in Supabase SQL Editor on top of existing schema.
-- -----------------------------------------------------------------------------

-- Allow workspace members to remove themselves (Leave Workspace) or their partner (Remove Partner)
drop policy if exists "workspace_members_delete_self" on public.workspace_members;
drop policy if exists "workspace_members_delete_member" on public.workspace_members;
create policy "workspace_members_delete_member"
  on public.workspace_members
  for delete
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- Allow workspace members to update workspace metadata (including regenerating invite_code)
drop policy if exists "workspaces_update_member" on public.workspaces;
create policy "workspaces_update_member"
  on public.workspaces
  for update
  to authenticated
  using (public.is_workspace_member(id))
  with check (public.is_workspace_member(id));

-- -----------------------------------------------------------------------------
-- 9. WHATSAPP H-1 REMINDER COLUMNS (Vercel Cron + Fonnte)
-- Safe to run standalone in Supabase SQL Editor on top of existing schema.
-- -----------------------------------------------------------------------------

alter table public.profiles
  add column if not exists whatsapp_number text;

alter table public.tasks
  add column if not exists reminder_sent_at timestamptz;

create index if not exists idx_tasks_due_date_reminder
  on public.tasks (due_date, status)
  where reminder_sent_at is null;

-- -----------------------------------------------------------------------------
-- 10. MILESTONES, PINNED DAILY LOVE NOTE & COUPLE HABIT TRACKER (+ REALTIME)
-- Safe to run standalone in Supabase SQL Editor on top of existing schema.
-- -----------------------------------------------------------------------------

-- Workspace milestone & love note columns
alter table public.workspaces
  add column if not exists anniversary_date date,
  add column if not exists special_event_title text,
  add column if not exists special_event_date date,
  add column if not exists love_note_content text,
  add column if not exists love_note_updated_by uuid references public.profiles(id) on delete set null,
  add column if not exists love_note_updated_at timestamptz;

-- Couple daily habits table
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  icon text not null default '♡',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Daily completion logs per partner per habit
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null,
  created_at timestamptz not null default now(),
  constraint habit_logs_unique_per_day unique (habit_id, user_id, log_date)
);

create index if not exists idx_habits_workspace_id
  on public.habits (workspace_id);

create index if not exists idx_habit_logs_workspace_date
  on public.habit_logs (workspace_id, log_date);

-- RLS for habits
alter table public.habits enable row level security;

drop policy if exists "habits_select_member" on public.habits;
create policy "habits_select_member"
  on public.habits
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "habits_insert_member" on public.habits;
create policy "habits_insert_member"
  on public.habits
  for insert
  to authenticated
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "habits_update_member" on public.habits;
create policy "habits_update_member"
  on public.habits
  for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "habits_delete_member" on public.habits;
create policy "habits_delete_member"
  on public.habits
  for delete
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- RLS for habit_logs
alter table public.habit_logs enable row level security;

drop policy if exists "habit_logs_select_member" on public.habit_logs;
create policy "habit_logs_select_member"
  on public.habit_logs
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "habit_logs_insert_member" on public.habit_logs;
create policy "habit_logs_insert_member"
  on public.habit_logs
  for insert
  to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and user_id = auth.uid()
  );

drop policy if exists "habit_logs_update_member" on public.habit_logs;
create policy "habit_logs_update_member"
  on public.habit_logs
  for update
  to authenticated
  using (
    public.is_workspace_member(workspace_id)
    and user_id = auth.uid()
  )
  with check (
    public.is_workspace_member(workspace_id)
    and user_id = auth.uid()
  );

drop policy if exists "habit_logs_delete_member" on public.habit_logs;
create policy "habit_logs_delete_member"
  on public.habit_logs
  for delete
  to authenticated
  using (
    public.is_workspace_member(workspace_id)
    and user_id = auth.uid()
  );

-- Enable FULL replica identity and Realtime publication for instant couple sync
alter table public.workspaces replica identity full;
alter table public.habits replica identity full;
alter table public.habit_logs replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'workspaces'
  ) then
    alter publication supabase_realtime add table public.workspaces;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'habits'
  ) then
    alter publication supabase_realtime add table public.habits;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'habit_logs'
  ) then
    alter publication supabase_realtime add table public.habit_logs;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 11. TASK DUE TIME, SUBTASKS CHECKLIST & REPEAT RULE
-- Safe to run standalone in Supabase SQL Editor on top of existing schema.
-- -----------------------------------------------------------------------------

alter table public.tasks
  add column if not exists due_time text,
  add column if not exists subtasks jsonb not null default '[]'::jsonb,
  add column if not exists repeat_rule text not null default 'none';
