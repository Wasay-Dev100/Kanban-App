## Kanban Task Board (React + JavaScript + Supabase)

### What this project is
- A modern single-page Kanban app built with React (Vite) and plain JavaScript.
- Backendless (no custom server): uses Supabase for Postgres + Auth.
- Anonymous guest accounts are created automatically; Row Level Security (RLS) ensures each user only sees their own data.
- Core features:
  - 4 columns (To Do, In Progress, In Review, Done) with drag-and-drop
  - Create tasks, update status on drop (optimistic), delete, archive/restore
  - Labels (create/assign) + filter by label
  - Due dates with “overdue/today/soon” indicators
  - Team members (per-user list) and assignee selection
  - Task Details panel with comments and activity timeline
  - Clear loading, error, and empty states

### Setup (local)
1) Install dependencies:
```bash
npm install
```
2) Create `.env` in the `app` directory with your Supabase credentials:
```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_ANON_KEY
```
3) Start the dev server:
```bash
npm run dev
```

### Deploy (Vercel)
- Framework: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables (Project Settings → Environment Variables):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

### Notes
- The app talks to Supabase directly from the browser. Never use service-role keys in the frontend.
- To reuse this with a fresh Supabase project, create your `tasks`, `labels`, `task_labels`, `members`, `comments`, and `task_activity` tables with owner-only RLS policies (scoped to `auth.uid()`). Keep only the publishable (anon) key in `.env`.

