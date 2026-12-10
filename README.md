# Little Space ♡

> *A little space for the two of us ♡*

**Little Space** adalah aplikasi web couple workspace yang ringan, responsif, dan privat dengan tema **Girly Coquette & Soft Sakura Notion Aesthetic** (`#FDF8F9`, `#C06C84`, `#7D4E5D`, `Playfair Display` & `Plus Jakarta Sans`) — dirancang agar dua pasangan dapat mengelola aktivitas harian, membangun ritual bersama, menyimpan catatan manis, dan mewujudkan rencana kencan bersama secara realtime.

---

## Fitur Utama

### 1. Dashboard Coquette Notion Aesthetic (`/`)
- **Soft Sakura Banner & Sapaan Waktu Dinamis** (*Good morning / afternoon / evening, you two! ♡*) lengkap dengan tombol **Quick Add Task**.
- **Deep Berry Mauve Date Card** (`#7D4E5D`) berdampingan dengan kartu kembar **Days Together** (menghitung hari kebersamaan sejak `anniversary_date`) dan **Special Date Countdown** (`H-... hari lagi` menuju momen spesial berikutnya).
- **Pinned Daily Love Note** — sticky-note bergaya serif italic tempat pasangan bisa menulis dan menyematkan pesan penyemangat harian secara realtime.
- **Couple Habit Tracker (Ritual Bareng)** — melacak kebiasaan harian bersama dengan dua indikator hati terpisah untuk **Kamu** (interaktif) dan **Pasangan** (sinkron realtime).
- **Persistent Pomodoro Focus Timer** — kartu fokus Deep Berry Mauve dengan 3 mode (**Pomodoro 25:00**, **Short Break 05:00**, **Long Break 15:00**), tetap berjalan saat pindah halaman, menampilkan countdown di judul tab browser, serta lonceng lembut Web Audio API + toast saat sesi selesai.
- **Today's Tasks, Upcoming Deadlines, Task Progress, Recent Notes, & Shared Activity**.

### 2. Shared Tasks (`/tasks`)
- CRUD lengkap dengan konfirmasi hapus, prioritas pastel (`Low`, `Medium`, `High`), tanggal jatuh tempo, dan penugasan ke pasangan.
- Dua mode tampilan: **List View** dan **Kanban View** (`To Do`, `In Progress`, `Done`) dengan horizontal snap-scroll yang mulus di mobile.
- Pencarian dan filter berdasarkan status, prioritas, dan assignee.

### 3. Little Notes + Sunday Reset (`/notes`)
- Kartu catatan bergaya aesthetic sticky notes (blush pink, warm cream, soft lavender) lengkap dengan pembuat serta tanggal dibuat & diperbarui.
- **Sunday Reset ✨** — tombol sekali klik yang membuka form catatan baru dengan template 3 refleksi mingguan bertanggal otomatis.

### 4. Bucket List + Date Roulette (`/bucket-list`)
- Rencana kencan dan impian pasangan dengan filter kategori, toggle hati selesai, dan progress bar gradien dusty rose ke sakura pink.
- **Date Roulette (`Pick a Date ✨`)** — mengacak satu rencana yang belum selesai (mengikuti filter kategori jika aktif) dalam modal kejutan dengan tombol **Acak Lagi 🎲** dan **Let's Do This! ♡**.

### 5. Settings, Partner Management & WhatsApp H-1 (`/settings`)
- Edit profil (`display_name`) dan **Nomor WhatsApp** (otomatis menormalisasi awalan `08...` ke `628...`) untuk pengingat tugas H-1.
- **Our Milestones** — atur tanggal jadian (*Days Together*) dan momen spesial (*Countdown*).
- Manajemen pasangan & workspace: **Copy Invite Code**, **Regenerate Code**, **Remove Partner**, **Leave Workspace**, dan **Log Out**.

### 6. Pengingat WhatsApp Otomatis H-1 (Vercel Cron + Fonnte)
- Serverless endpoint [`api/cron-reminder.ts`](./api/cron-reminder.ts) dijadwalkan setiap hari pukul **08:00 WIB** (`0 1 * * *` UTC) via [`vercel.json`](./vercel.json).
- Mengirim pengingat manis ke WhatsApp pembuat tugas (`created_by`) untuk tugas yang belum selesai dan deadline-nya besok (WIB), lalu menandai `reminder_sent_at` agar tidak terkirim ulang.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, React Router DOM
- **Styling & Icons:** Tailwind CSS v4, Lucide React, Google Fonts (`Playfair Display` & `Plus Jakarta Sans`)
- **Backend, Auth & Realtime:** Supabase (PostgreSQL, Auth, Row Level Security, Realtime)
- **Automation & Messaging:** Vercel Cron Jobs, Vercel Serverless Functions (`@vercel/node`), Fonnte WhatsApp API
- **Deployment:** Vercel

---

## Environment Variables

Salin [`.env.example`](./.env.example) menjadi `.env` untuk pengembangan lokal, dan tambahkan seluruh variabel yang diperlukan pada **Vercel Project Settings → Environment Variables**.

| Variable | Scope | Keterangan |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Frontend & Server | Project URL dari Supabase Dashboard → Settings → API |
| `VITE_SUPABASE_ANON_KEY` | Frontend | Public `anon` key dari Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server Only** (Vercel) | Service role key khusus serverless cron `api/cron-reminder.ts` (**jangan pernah** diberi awalan `VITE_`) |
| `FONNTE_TOKEN` | **Server Only** (Vercel) | Device API token dari dashboard [Fonnte](https://fonnte.com) |
| `CRON_SECRET` | **Server Only** (Vercel) | String rahasia acak untuk autentikasi header `Authorization: Bearer <CRON_SECRET>` pada endpoint Cron |

---

## Setup Lokal & Database Supabase

### 1. Clone & Install Dependencies

```bash
git clone <your-repository-url>
cd notionx
npm install
```

### 2. Setup Database, RLS, & Realtime di Supabase

1. Buka proyek Supabase Anda → masuk ke **SQL Editor**.
2. Jalankan seluruh isi [`supabase/schema.sql`](./supabase/schema.sql) untuk instalasi baru.
   - File ini membuat 8 tabel (`profiles`, `workspaces`, `workspace_members`, `tasks`, `notes`, `bucket_list`, `habits`, `habit_logs`), foreign keys, indexes, trigger batas **maksimal 2 anggota per workspace**, RPC onboarding (`create_workspace`, `join_workspace_by_invite_code`), RLS policies ketat, kolom WhatsApp H-1, kolom Milestones/Love Note, serta mengaktifkan **Supabase Realtime** (`replica identity full` + publikasi `supabase_realtime`).
   - Jika database Anda sudah pernah disetup sebelumnya, cukup jalankan blok migrasi terbaru (**Bagian 8, 9, dan 10**) di bagian bawah [`supabase/schema.sql`](./supabase/schema.sql).
3. Di **Authentication → Providers → Email**, pastikan metode login Email/Password aktif.

### 3. Konfigurasi `.env` & Jalankan Aplikasi

```bash
cp .env.example .env
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

---

## Cara Deploy ke Vercel

Repositori ini sudah dilengkapi [`vercel.json`](./vercel.json) dengan:
- SPA rewrite yang mengecualikan `/api/` (`"/((?!api/).*)" -> "/index.html"`), sehingga refresh di halaman `/tasks`, `/notes`, `/bucket-list`, atau `/settings` tidak pernah 404 dan endpoint `/api/cron-reminder` tetap berjalan.
- Konfigurasi Vercel Cron harian (`"schedule": "0 1 * * *"` = **08:00 WIB**).

Langkah deploy:
1. Push repositori ke GitHub / GitLab / Bitbucket.
2. Buka [Vercel](https://vercel.com) → **Add New → Project** → import repositori.
3. Framework preset akan terdeteksi otomatis sebagai **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Tambahkan seluruh 5 Environment Variables di atas pada **Settings → Environment Variables**.
5. Klik **Deploy**.
6. Di **Supabase Dashboard → Authentication → URL Configuration**, tambahkan domain Vercel Anda ke **Site URL** dan **Redirect URLs**.

### Uji Manual Endpoint Pengingat WhatsApp (Opsional)

```bash
curl -X GET "https://<domain-vercel-anda>/api/cron-reminder" \
  -H "Authorization: Bearer <CRON_SECRET>"
```

---

## Scripts

| Command | Keterangan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Vite |
| `npm run typecheck` | Pemeriksaan TypeScript (`src/` & `api/`) |
| `npm run build` | Typecheck penuh + build produksi ke `dist/` |
| `npm run preview` | Preview hasil build produksi secara lokal |
