# ⭐ Family Points

A warm, kid-friendly **positive-reinforcement chore & character tracker** for three
grandkids. It runs as one shared family board that the kids watch live on their
tablets while a grandparent awards points from a phone or laptop. Installable as a
PWA so each tablet can add it to the home screen.

- **Frontend:** React + Vite + Tailwind CSS
- **Backend / realtime:** Supabase (Postgres + Realtime)
- **Hosting:** Vercel
- **Installable:** PWA named “Family Points”

---

## What it does

- **Family Board** (home): a card per kid with a daily fill bar toward their own
  goal and their bank total, plus a distinct **Team Kindness** bar across the top
  for the whole family. Updates live across every tablet within ~1 second.
- **Kid Request:** tap a kid card → big category-tagged buttons of the behaviors
  that kid can earn → “Sent to Grandma” (pending, no points yet).
- **Parent Mode** (4-digit PIN): approve/deny the pending queue, manually award or
  remove points, **Team Kindness +1**, edit behaviors / rewards / team goal & bonus,
  change the PIN, and **Reset day**.
- **Rewards Store:** browse rewards and costs; redeeming takes the PIN and subtracts
  from that kid’s bank.
- **Celebrations:** a kid hitting their goal pops a star on their card; filling the
  team bar triggers a full-screen family confetti celebration and gives every kid a
  bonus.

---

## 1) Set up Supabase (one time)

You said you already have a Supabase project. Here's how to wire it up.

### a. Run the database setup

1. Open your project at <https://supabase.com/dashboard>.
2. Left sidebar → **SQL Editor** → **New query**.
3. Open [`supabase/schema.sql`](supabase/schema.sql) from this repo, copy the
   **entire** file, paste it in, and click **Run**.

That creates all tables, turns on Realtime (for `kids`, `point_log`,
`team_kindness`, and the rest), installs the point-award logic, and seeds the kids,
behaviors, chores, rewards, and the `1234` default PIN. It's safe to re-run — seeds
only insert when a table is empty.

### b. Get your Project URL and anon key

1. Left sidebar → **Project Settings** (the gear) → **API**.
2. Copy two values:
   - **Project URL** → looks like `https://abcd1234.supabase.co`
   - **Project API keys → `anon` `public`** → a long token starting with `eyJ…`

> The `anon` key is meant to be public and is safe to ship in a frontend. **Never**
> put the `service_role` key in this app.

---

## 2) Run it locally (optional)

```bash
npm install
cp .env.example .env       # then paste your two values into .env
npm run dev                # http://localhost:5173
```

`.env`:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT-ref.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...your-anon-key...
```

If the env vars are missing the app shows a friendly “add your keys” screen instead
of crashing.

---

## 3) Deploy to Vercel

The repo is ready to deploy as-is (Vite is auto-detected: build `npm run build`,
output `dist`).

1. Go to <https://vercel.com/new> and **Import** this Git repo.
2. Framework preset: **Vite** (auto-detected). Leave build/output defaults.
3. **Environment Variables** — add both, for Production (and Preview):
   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | your Project URL |
   | `VITE_SUPABASE_ANON_KEY` | your anon public key |
4. Click **Deploy**. Vercel gives you a live URL like
   `https://family-points-xxxx.vercel.app`.

> These are **build-time** variables (Vite inlines `VITE_*` at build). If you add or
> change them later, trigger a **redeploy** so the new values are baked in.

---

## 4) Verify realtime sync

1. Open the live URL in **two** browser windows side by side (or a tablet + laptop).
2. In window A: tap a kid → tap a behavior → “Sent to Grandma”.
3. In window A: open **Parent Mode** (PIN `1234`) → **Approve** the request.
4. Window B’s board updates within ~1 second — the kid’s bar grows with no refresh.
   Fill the Team Kindness bar and both windows fire the family celebration together.

---

## 5) Add to a tablet home screen (PWA)

**iPad / iPhone (Safari):**
1. Open the live URL in **Safari**.
2. Tap the **Share** button (square with an up-arrow).
3. Scroll down → **Add to Home Screen** → name stays **Family Points** → **Add**.

**Android tablet (Chrome):**
1. Open the live URL in **Chrome**.
2. Tap the **⋮** menu → **Install app** (or **Add to Home screen**) → **Install**.

The app gets the star icon named **Family Points** and opens full-screen like a
native app. Do this on each of the three tablets.

---

## Default PIN & resetting the day

- Default Parent PIN is **`1234`** — change it in **Parent Mode → Settings**.
- **Reset day** (Parent Mode → Settings) zeroes all daily bars and the team bar but
  keeps the banks. The `daily_reset_time` (default 6:00am) is stored as your
  preference; tap **Reset day** to do it, or wire up the optional auto-reset below.

<details>
<summary>Optional: automatic daily reset at 6am with pg_cron</summary>

Supabase supports `pg_cron`. In the SQL editor:

```sql
create extension if not exists pg_cron;
-- 6:00am UTC daily; adjust the hour for your timezone
select cron.schedule('family-points-daily-reset', '0 6 * * *', $$ select reset_day(); $$);
```
</details>

---

## Project structure

```
supabase/schema.sql      Tables, RLS, realtime, seed data, award/redeem RPCs
src/lib/supabase.js      Supabase client (reads VITE_ env vars)
src/lib/api.js           All reads/writes + RPC calls
src/hooks/useFamilyData  Loads everything + live realtime + celebration detection
src/components/          Board, KidCard, TeamKindnessBar, KidRequest, ParentMode,
                         RewardsStore, PinPad, Celebration, ui primitives
scripts/generate-icons   Regenerate PWA icons (npm run icons)
```

## Security note

This is a single shared family board with **no individual logins** by design. The
public `anon` key can read/write the data, and Parent Mode is gated by a PIN in the
UI — appropriate for a fridge/tablet board among family, not a hardened multi-tenant
app. Keep the `service_role` key out of the frontend.
