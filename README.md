## Kanban Task Board (React + JS + Supabase)

### Setup
1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root with your Supabase credentials:

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

3. Start the dev server:

```bash
npm run dev
```

### Supabase schema (tasks)

```sql
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null default 'todo' check (status in ('todo','in_progress','in_review','done')),
  user_id uuid not null,
  description text,
  priority text check (priority in ('low','normal','high')),
  due_date date,
  assignee_id uuid,
  created_at timestamp with time zone default now()
);

alter table public.tasks enable row level security;

create policy "Allow read own tasks"
on public.tasks for select
to anon
using (user_id = auth.uid());

create policy "Allow insert own tasks"
on public.tasks for insert
to anon
with check (user_id = auth.uid());

create policy "Allow update own tasks"
on public.tasks for update
to anon
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Allow delete own tasks"
on public.tasks for delete
to anon
using (user_id = auth.uid());
```

#### Archive support
Add an `archived` flag and (optionally) index it for faster filtering.

```sql
alter table public.tasks
add column if not exists archived boolean not null default false;

-- Optional: index
create index if not exists tasks_user_archived_idx on public.tasks (user_id, archived);
```

### Supabase schema (labels + task_labels)

```sql
create table if not exists public.labels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text default '#6366f1',
  user_id uuid not null,
  created_at timestamp with time zone default now(),
  unique (user_id, name)
);

create table if not exists public.task_labels (
  task_id uuid not null references public.tasks(id) on delete cascade,
  label_id uuid not null references public.labels(id) on delete cascade,
  user_id uuid not null,
  created_at timestamp with time zone default now(),
  primary key (task_id, label_id)
);

alter table public.labels enable row level security;
alter table public.task_labels enable row level security;

-- Use authenticated role for policies (anonymous sessions are authenticated)
create policy "labels read own" on public.labels
for select to authenticated using (user_id = auth.uid());
create policy "labels insert own" on public.labels
for insert to authenticated with check (user_id = auth.uid());
create policy "labels update own" on public.labels
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "labels delete own" on public.labels
for delete to authenticated using (user_id = auth.uid());

create policy "task_labels read own" on public.task_labels
for select to authenticated using (user_id = auth.uid());
create policy "task_labels insert own" on public.task_labels
for insert to authenticated with check (user_id = auth.uid());
create policy "task_labels delete own" on public.task_labels
for delete to authenticated using (user_id = auth.uid());
```

### Supabase schema (team members, comments, activity)

```sql
-- Team members (per user/guest)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  color text default '#0ea5e9',
  created_at timestamp with time zone default now()
);

alter table public.members enable row level security;
create policy if not exists "members read own" on public.members
for select to authenticated using (user_id = auth.uid());
create policy if not exists "members write own insert" on public.members
for insert to authenticated with check (user_id = auth.uid());
create policy if not exists "members write own update" on public.members
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy if not exists "members write own delete" on public.members
for delete to authenticated using (user_id = auth.uid());

-- Optional: index for user/member
create index if not exists members_user_idx on public.members (user_id);

-- Comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null,
  body text not null,
  created_at timestamp with time zone default now()
);

alter table public.comments enable row level security;
create policy if not exists "comments read own" on public.comments
for select to authenticated using (user_id = auth.uid());
create policy if not exists "comments insert own" on public.comments
for insert to authenticated with check (user_id = auth.uid());

create index if not exists comments_task_idx on public.comments (task_id, created_at);

-- Activity log
create table if not exists public.task_activity (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null,
  type text not null, -- e.g. status_changed, due_changed, archived, restored, label_added, label_removed, assignee_changed, created
  details jsonb,
  created_at timestamp with time zone default now()
);

alter table public.task_activity enable row level security;
create policy if not exists "activity read own" on public.task_activity
for select to authenticated using (user_id = auth.uid());
create policy if not exists "activity insert own" on public.task_activity
for insert to authenticated with check (user_id = auth.uid());

create index if not exists task_activity_task_idx on public.task_activity (task_id, created_at);
```

### Note
This project uses direct Supabase client calls from the frontend with anonymous auth. Do not expose any service role keys.

