create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  code text not null unique,
  title text not null default 'Meeting',
  scheduled_at timestamptz,
  scheduled_end timestamptz,
  waiting_room boolean not null default true,
  locked boolean not null default false,
  calendar_event_id uuid,
  created_at timestamptz not null default now()
);
create table public.personal_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null default 'Personal room',
  waiting_room boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.meeting_participants (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  identity text not null,
  name text not null,
  role text not null default 'guest',
  status text not null default 'waiting',
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (meeting_id, identity)
);
create table public.meeting_recordings (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  egress_id text unique,
  status text not null default 'active',
  storage_path text,
  drive_item_id uuid,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create table public.meeting_transcripts (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  segments jsonb not null default '[]'::jsonb,
  summary text,
  action_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.meetings to authenticated;
grant select, insert, update, delete on public.personal_rooms to authenticated;
grant select, insert, update, delete on public.meeting_participants to authenticated;
grant select, insert, update, delete on public.meeting_recordings to authenticated;
grant select, insert, update, delete on public.meeting_transcripts to authenticated;
grant all on public.meetings, public.personal_rooms, public.meeting_participants, public.meeting_recordings, public.meeting_transcripts to service_role;
alter table public.meetings enable row level security;
alter table public.personal_rooms enable row level security;
alter table public.meeting_participants enable row level security;
alter table public.meeting_recordings enable row level security;
alter table public.meeting_transcripts enable row level security;
create policy "owner manages meetings" on public.meetings for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner manages personal rooms" on public.personal_rooms for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner reads participants" on public.meeting_participants for all to authenticated using (exists (select 1 from public.meetings m where m.id = meeting_id and m.owner_id = auth.uid())) with check (exists (select 1 from public.meetings m where m.id = meeting_id and m.owner_id = auth.uid()));
create policy "owner reads recordings" on public.meeting_recordings for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner reads transcripts" on public.meeting_transcripts for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
alter table public.calendar_events add column if not exists meeting_id uuid references public.meetings(id) on delete set null;
alter table public.booking_event_types add column if not exists add_meet_link boolean not null default true;
alter publication supabase_realtime add table public.meeting_participants;
alter publication supabase_realtime add table public.meetings;