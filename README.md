# Little Space ♡

> *A little space for the two of us ♡*

**Little Space** is a lightweight, responsive, private couple workspace web application for two people to organize daily tasks, save little notes, and check off shared bucket list plans together.

---

## Features

- **Dashboard (`/`)** — Personalized couple greeting, today's tasks with one-tap completion, upcoming deadlines, task & bucket list progress, recent notes, shared activity summary, and quick-add task modal.
- **Shared Tasks (`/tasks`)** — Full CRUD with List View and horizontally scrollable Kanban View (`To Do`, `In Progress`, `Done`), due dates, priorities (`Low`, `Medium`, `High`), partner assignment, search, and filters.
- **Little Notes (`/notes`)** — Compact shared note cards with search, create/edit/delete, author indicator, and creation/update timestamps.
- **Bucket List (`/bucket-list`)** — Shared couple plans with categories, completion toggle, completion dates, and dynamic progress tracking.
- **Private Couple Workspace & Auth** — Email/password authentication via Supabase, onboarding flow to create a workspace (with unique invite code) or join a partner's workspace, strictly capped at **2 members per workspace** with PostgreSQL Row Level Security (RLS).
- **Live Partner Sync** — Powered by Supabase Realtime subscriptions (`tasks`, `notes`, `bucket_list`, `workspace_members`) with automatic tab-focus refresh.
- **Mobile-First Responsive UI** — Compact desktop left sidebar and mobile bottom navigation bar with a warm pastel design system.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, React Router DOM
- **Styling:** Tailwind CSS v4, Lucide React
- **Backend & Auth:** Supabase (PostgreSQL, Auth, RLS, Realtime)
- **Deployment:** Vercel

---

## Local Development Setup

### 1. Clone & Install Dependencies

```bash
git clone <your-repository-url>
cd notionx
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your Supabase project credentials from **Supabase Dashboard → Project Settings → API**:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Security note:** Never expose or commit your Supabase `service_role` key in frontend code or `.env` files.

### 3. Setup Supabase Database & RLS

1. Open your Supabase project and go to **SQL Editor**.
2. Paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) and click **Run**.
   - This creates all 6 tables (`profiles`, `workspaces`, `workspace_members`, `tasks`, `notes`, `bucket_list`), foreign keys, indexes, auto-profile & max-2-member triggers, workspace RPC functions (`create_workspace`, `join_workspace_by_invite_code`), strict RLS policies, and Realtime publication setup.
3. In **Authentication → Providers → Email**, make sure Email/Password sign-in is enabled.
   - *(Optional for quick testing)* You can disable **Confirm email** in **Authentication → Providers → Email** if you want immediate login after registration.

### 4. Run the App Locally

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

---

## Testing the Two-Partner Flow

1. Register **Partner A**, then create a new workspace on `/onboarding` and copy the generated invite code (e.g., `LS-7K9M2P`).
2. Open a private/incognito window, register **Partner B**, choose **Join with Code**, and paste the invite code.
3. Add or complete a task, note, or bucket list item on one window and see it sync to the other partner's workspace.
4. *(Security check)* If a 3rd account tries to join with the same invite code, the database trigger and UI block it with a clear *"workspace is already full (maximum 2 members)"* message.

---

## Deploy to Vercel

This repository includes [`vercel.json`](./vercel.json) with SPA rewrites so direct visits and page refreshes on `/tasks`, `/notes`, `/bucket-list`, and `/settings` work without 404 errors.

1. Push your repository to GitHub, GitLab, or Bitbucket.
2. Go to [Vercel](https://vercel.com), click **Add New → Project**, and import your repository.
3. Framework preset will be auto-detected as **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **Deploy**.
6. In **Supabase Dashboard → Authentication → URL Configuration**, add your Vercel deployment URL to **Site URL** and **Redirect URLs**.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript type checking (`tsc -b --noEmit`) |
| `npm run build` | Typecheck and build production bundle into `dist/` |
| `npm run preview` | Preview production build locally |
