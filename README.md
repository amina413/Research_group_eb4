# Participant Recruitment & Retention App

A web app that helps affective computing researchers **recruit a diverse set of study
participants** (with a trackable QR code or link for each recruitment source) and **keep
them engaged** over a long study (completion progress, plus a reward at every 10%
milestone).

KV6014 group project. Repository: <https://github.com/amina413/Research_group_eb4>

> **Current status: frontend only.** The app is currently just the frontend, and it runs
> on **mock data** stored in your browser. Nothing is sent to a server. The frontend is
> fully set up to get its data from a **Supabase** backend: the Supabase client,
> environment variables, the mock/Supabase switch, the shared data contract and a service
> function for every action are all in place. Once the backend is built, each feature is
> connected without changing any pages (see §8 and §12).

## Quick start

**Option 1: use the deployed app (nothing to install)**

1. Open <https://amina413.github.io/Research_group_eb4/>
2. Sign in with one of these test accounts (all passwords are `password123`):

   | Role | Email | What you get access to |
   |---|---|---|
   | Participant | `participant@example.com` | Joining studies, daily tasks, progress and rewards |
   | Researcher | `researcher@example.com` | Creating and managing studies, approving participants, stats and exports |
   | Admin | `admin@example.com` | All studies, all users and role changes |

   Or register a new account (it will be a participant) or open a study link such as
   <https://amina413.github.io/Research_group_eb4/join/LIBPOST1>.

The deployed app uses mock data too. Anything you change is saved only in your browser,
so other people won't see it, and clearing site data resets it (§10).

**Option 2: run it locally** (needs Git and Node.js 20.19 or later)

```bash
git clone https://github.com/amina413/Research_group_eb4.git
cd Research_group_eb4/frontend
npm ci
cp .env.example .env.local     # Windows: copy .env.example .env.local
npm run dev
```

Then open <http://localhost:5173/Research_group_eb4/> (the `/Research_group_eb4/` part
is required) and sign in with the accounts above. When you run the app locally, a
**Developer tools** button lets you switch roles in one click. Full steps are in §5.

---

## Contents

1. [What the system does](#1-what-the-system-does)
2. [System details](#2-system-details)
3. [Usernames and passwords](#3-usernames-and-passwords)
4. [Sample data](#4-sample-data)
5. [Installation (re-installing the product)](#5-installation-re-installing-the-product)
6. [Running, testing and building](#6-running-testing-and-building)
7. [Deployment](#7-deployment)
8. [Connecting the real backend (Supabase)](#8-connecting-the-real-backend-supabase)
9. [Trying the system: a short walkthrough](#9-trying-the-system-a-short-walkthrough)
10. [Troubleshooting](#10-troubleshooting)
11. [Repository layout](#11-repository-layout)
12. [Project status](#12-project-status)
13. [Team and further documentation](#13-team-and-further-documentation)

---

## 1. What the system does

There are three types of user, and each one has its own area of the app.

| Role | What they can do |
|---|---|
| **Participant** | Opens a study from a QR code or link, registers, completes the onboarding questionnaire and gives data-use consent, waits for approval, then completes daily tasks and surveys. Sees their completion %, earnings and next milestone, unlocks rewards, gets in-app notifications and a falling-behind warning, and can withdraw from the study. |
| **Researcher** | Creates and publishes studies, sets eligibility, target, dates and quotas, generates a QR code or link per recruitment source, and builds the onboarding questionnaire, surveys and daily tasks. Also sets the payment threshold and a reward for each 10% milestone, approves or rejects applicants, watches recruitment and participation stats, exports CSV files, and marks rewards as issued. |
| **Admin** | Sees all studies and all users, changes user roles, approves participants on any study, and marks rewards as issued. |

All users can edit their profile, change their email-reminder setting, reset a forgotten
password and delete their account.

**Design:** the app's screens are built from Figma designs created by Jack, our designer.
[`docs/06-design.md`](docs/06-design.md) maps each Figma frame to its page.

The full feature list (IDs A1–E4) is in [`docs/02-features.md`](docs/02-features.md), and
the rules the app enforces are in [`docs/03-business-rules.md`](docs/03-business-rules.md).

---

## 2. System details

| Item | Detail |
|---|---|
| Type | Single-page web app, responsive (works on mobile and desktop browsers) |
| Frontend | Vite 8, React 19, TypeScript, Tailwind CSS 4 + shadcn/ui, React Router 7, TanStack Query, React Hook Form + Zod, qrcode.react, Recharts, Papa Parse (CSV), canvas-confetti, Framer Motion |
| Backend (planned) | Supabase: Postgres, Auth, Row Level Security, Postgres functions + pg_cron, Edge Functions (`delete-account`, `send-email` via Resend) |
| Data mode | **Mock mode** (default): all data lives in the browser's `localStorage`, so no server or database is needed. **Supabase mode**: data comes from a Supabase project (see §8). |
| Base path | The app is served under `/Research_group_eb4/` (set in `frontend/vite.config.ts`) |
| Hosting | GitHub Pages, deployed automatically from `main` by `.github/workflows/deploy.yml` |
| Live URL | <https://amina413.github.io/Research_group_eb4/> (mock mode) |
| Tests | Vitest + Testing Library: 15 test files, 154 tests, all passing (15 Dec 2026) |
| Supported browsers | Current Chrome, Edge, Firefox and Safari |
| Shared names | Every table, column, enum, function and route name is defined in [`docs/04-data-contract.md`](docs/04-data-contract.md) and mirrored in `contract/` (TypeScript types used by the frontend) |

### Environment variables (`frontend/.env.local`)

| Variable | Meaning | Mock mode value |
|---|---|---|
| `VITE_USE_MOCKS` | `true` = use mock data in the browser; `false` = use Supabase | `true` |
| `VITE_SUPABASE_URL` | Supabase project URL | leave empty |
| `VITE_SUPABASE_ANON_KEY` | Supabase public "anon" key | leave empty |
| `VITE_APP_URL` | Base URL written into QR codes and links, **including** the base path | `http://localhost:5173/Research_group_eb4` |

`.env.local` is never committed. A template is provided in `frontend/.env.example`.

---

## 3. Usernames and passwords

These are the log-in details **for the app itself**, not for GitHub or any hosting
platform. They work locally in mock mode and on the live GitHub Pages site.

| Role | Email (username) | Password | Name shown | Signs in to |
|---|---|---|---|---|
| Participant | `participant@example.com` | `password123` | Pat Participant | `/participant` (or the join flow if not enrolled) |
| Researcher | `researcher@example.com` | `password123` | Rae Researcher | `/researcher` |
| Admin | `admin@example.com` | `password123` | Ada Admin | `/admin` |

There are also **40 generated participant accounts**, which fill the researcher and admin
tables with realistic data. They all use the password `password123`, and their emails
follow the pattern `firstname.lastname.N@example.com` (for example
`amara.ahmed.1@example.com`). The full list is on the admin's **Manage users** page.
Some useful ones to sign in with:

| Email | Password | State |
|---|---|---|
| `amara.ahmed.1@example.com` | `password123` | Approved on Daily Mood & Sleep, with tasks in progress |
| `sam.green.19@example.com` | `password123` | Pending approval on Daily Mood & Sleep |
| `chloe.khan.23@example.com` | `password123` | Rejected from Daily Mood & Sleep |
| `dev.fraser.24@example.com` | `password123` | Approved on Step Count & Focus |
| `leah.brown.32@example.com` | `password123` | Completed the Morning Routine Pilot |
| `rosa.hughes.38@example.com` | `password123` | Not enrolled in any study |

Other notes:

- **New accounts:** anyone can register at `/register`. New accounts are always
  participants (rule A1); an admin can change the role on `/admin/users`.
- **Changed passwords and new accounts** are saved in that browser's `localStorage` only.
  Clearing site data (§10) puts all accounts back to the table above.
- **Password reset** in mock mode does not send an email. The "reset link" opens straight
  away in the same browser so the flow can be tested.
- **Developer panel:** when you run the app locally (`npm run dev`), a "Developer tools"
  button appears in the bottom corner. It signs you in as any role in one click and can
  put the participant into a chosen enrolment state (not enrolled, pending, approved,
  approved with progress, rejected). It is not included in the deployed site.
- These are **test credentials only**. They must never be used for real or production
  Supabase accounts.

---

## 4. Sample data

Mock mode starts with this seed data (`frontend/src/mocks/`):

| Study | Status | Target | Join link codes |
|---|---|---|---|
| Daily Mood & Sleep Study | Recruiting | 50 | `LIBPOST1` (Library poster), `INSTAMS1` (Instagram) |
| Step Count & Focus Study | Full | 8 | `GYMFULL1` (Gym flyer) |
| Morning Routine Pilot | Completed | 6 | `MORNING1` |
| Hydration Diary (draft) | Draft | 30 | `HYDRATE1` |

All four studies belong to the researcher account. A study's public landing page is at
`/join/<code>`. These join links work with the mock data, both on the deployed site and
locally (codes are case-sensitive):

| Code | Deployed link | What you'll see |
|---|---|---|
| `LIBPOST1` | <https://amina413.github.io/Research_group_eb4/join/LIBPOST1> | Study page with a **Join** button. Sign up or sign in, then complete onboarding |
| `INSTAMS1` | <https://amina413.github.io/Research_group_eb4/join/INSTAMS1> | Same study, but the sign-up is counted under the "Instagram" source |
| `GYMFULL1` | <https://amina413.github.io/Research_group_eb4/join/GYMFULL1> | "This study is full" page |
| `MORNING1` | <https://amina413.github.io/Research_group_eb4/join/MORNING1> | "No longer accepting participants" page |
| `HYDRATE1` | <https://amina413.github.io/Research_group_eb4/join/HYDRATE1> | "We couldn't find that study" (draft studies aren't public until published) |

For local use, replace `https://amina413.github.io` with `http://localhost:5173`, for
example <http://localhost:5173/Research_group_eb4/join/LIBPOST1>. Any new link a
researcher creates in the app also works, but only in the same browser.

The Mood & Sleep study already has 18 approved, 4 pending and 1 rejected participant,
with daily check-ins and weekly surveys in progress. Its rewards are vouchers at each
10% milestone, and the final reward at 100% is "Keep your wearable".

---

## 5. Installation (re-installing the product)

These steps install the app from scratch on a new machine. In mock mode **no database,
backend or accounts on any external service are needed**.

### 5.1 Prerequisites

| Software | Version | Check with |
|---|---|---|
| Git | any recent version | `git --version` |
| Node.js | 20.19 or later (tested on 20 and 24) | `node -v` |
| npm | 10 or later (comes with Node.js) | `npm -v` |

Node.js can be downloaded from <https://nodejs.org> (choose the LTS version).

### 5.2 Get the code

```bash
git clone https://github.com/amina413/Research_group_eb4.git
cd Research_group_eb4
```

If you were given a zip file instead, unzip it and open a terminal in the unzipped folder.

### 5.3 Install the dependencies

```bash
cd frontend
npm ci        # installs the exact versions in package-lock.json
```

(`npm install` also works, but `npm ci` gives the same versions that were tested.)

### 5.4 Create the environment file

```bash
cp .env.example .env.local
```

On Windows (Command Prompt) use `copy .env.example .env.local`.

Then open `.env.local` and make sure it contains:

```
VITE_USE_MOCKS=true
VITE_APP_URL=http://localhost:5173/Research_group_eb4
```

### 5.5 Start the app

```bash
npm run dev
```

Open <http://localhost:5173/Research_group_eb4/> and sign in with one of the accounts in
§3.

### 5.6 Check the installation

```bash
npm test          # expect: 15 test files, 154 tests passed
npm run build     # expect: no errors; output in frontend/dist/
```

---

## 6. Running, testing and building

Run all of these from inside `frontend/`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server at <http://localhost:5173/Research_group_eb4/>, with the developer panel |
| `npm test` | Runs all tests once (Vitest + Testing Library, against the real routes and mock services) |
| `npm run test:watch` | Re-runs tests as files change |
| `npm run lint` | Checks the code with oxlint |
| `npm run build` | Type-checks, then builds an optimised production version into `frontend/dist/` (each page is loaded separately to keep the first download small) |
| `npm run preview` | Serves the built `dist/` folder locally to check the production build |

---

## 7. Deployment

The frontend is deployed to **GitHub Pages** by the workflow
`.github/workflows/deploy.yml`:

1. Every push to `main` (or a manual run from the repo's **Actions** tab) starts the workflow.
2. It installs dependencies with Node 20, runs `npm run build` with `VITE_USE_MOCKS=true`,
   and publishes `frontend/dist/`.
3. The site appears at <https://amina413.github.io/Research_group_eb4/>.

The build copies `index.html` to `404.html`, so links straight to a page (for example
`/join/LIBPOST1` from a QR code) still open the app.

**To deploy a fork or a new copy of the repository:**

1. In the repo's **Settings → Pages**, set **Source** to **GitHub Actions**.
2. If the repository has a different name, change `base` in `frontend/vite.config.ts` to
   `'/<new-repo-name>/'` and update `VITE_APP_URL` to match.
3. Push to `main`.

Any other static host (Netlify, Vercel) also works. Use `npm run build` as the build
command, `frontend/dist` as the output folder, and add a rule that sends unknown paths to
`index.html`.

---

## 8. Connecting the real backend (Supabase)

> **Status:** the Supabase backend has not been built yet. The database migrations are
> still to be written. Until then, use mock mode. This section explains how to connect
> it once it exists.

1. **Create the database.** Either use a free Supabase project at
   <https://supabase.com>, or run one locally with Docker:

   ```bash
   cd backend
   npx supabase start
   npx supabase db reset      # applies migrations and backend/supabase/seed.sql
   ```

   See [`backend/README.md`](backend/README.md) for the migration order.

2. **Deploy the Edge Functions** `delete-account` and `send-email`. `send-email` needs a
   Resend API key, stored as a Supabase secret and never in the code.

3. **Point the frontend at it.** In `frontend/.env.local`:

   ```
   VITE_USE_MOCKS=false
   VITE_SUPABASE_URL=<project URL from Supabase → Project Settings → API>
   VITE_SUPABASE_ANON_KEY=<anon public key from the same page>
   ```

4. **Create the first admin.** Register through the app (new accounts are participants),
   then set that user's `profiles.role` to `admin` in the Supabase table editor. From
   then on, the admin can change other users' roles in the app.

Each frontend feature switches to Supabase when its function in
`frontend/src/services/supabase/index.ts` is filled in. Pages and components don't
change. [`frontend/BACKEND-HANDOFF.md`](frontend/BACKEND-HANDOFF.md) lists every action
and the backend call it needs.

**Security:** the anon key is a public key and is protected by Row Level Security. The
Supabase **service role** key, database passwords and the Resend key must never be put
in the frontend or committed to Git.

---

## 9. Trying the system: a short walkthrough

1. **Recruit.** Sign in as `researcher@example.com`, open **Daily Mood & Sleep Study**,
   look at the recruitment dashboard (applied / approved / target, sign-ups by source),
   and download a QR code.
2. **Apply.** Sign out and open `/join/LIBPOST1`. Register a new account (or sign in as
   `participant@example.com`), then complete the onboarding questionnaire and consent.
   You'll see the "waiting for approval" page.
3. **Approve.** Sign in as the researcher again, open the study's **Participants** page,
   and approve the new applicant.
4. **Take part.** Sign in as the participant. The dashboard shows today's tasks,
   completion %, earnings and the next milestone. Complete the daily check-in.
5. **Rewards.** In the developer panel (local only), choose "Approved, with progress"
   to see unlocked milestones and the rewards page. The researcher can then mark rewards
   as issued.
6. **Administer.** Sign in as `admin@example.com` to see all studies, manage users and
   change roles.

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| Blank page or 404 at `http://localhost:5173/` | Include the base path: <http://localhost:5173/Research_group_eb4/> |
| `npm ci` fails | Check `node -v` is 20.19 or later, delete `frontend/node_modules`, and run `npm ci` again |
| Data looks wrong or you want to start again | Clear the site's data in the browser (DevTools → Application → Storage → **Clear site data**), or run `Object.keys(localStorage).filter(k => k.startsWith('kv6014.')).forEach(k => localStorage.removeItem(k))` in the console, then reload |
| Can't sign in with a test account | The account may have been deleted or its password changed in this browser. Clear site data as above. |
| QR codes point to the wrong address | Set `VITE_APP_URL` in `.env.local` (including `/Research_group_eb4`) and restart `npm run dev` |
| Port 5173 is already in use | Vite picks the next free port and prints it in the terminal; use that address |
| "Not implemented yet: …" error | `VITE_USE_MOCKS` is `false` but that feature isn't connected to Supabase yet. Set it back to `true`. |

---

## 11. Repository layout

```
Research_group_eb4/
├── README.md                 # This file
├── .github/
│   └── workflows/deploy.yml  # Builds and deploys the frontend to GitHub Pages
├── docs/
│   ├── 01-overview.md        # Purpose, roles, journey, stack, team
│   ├── 02-features.md        # Features by epic, ID and priority
│   ├── 03-business-rules.md  # Rules and where each one is enforced
│   ├── 04-data-contract.md   # Exact table/column/enum/RPC/route names
│   ├── 05-workflow.md        # Branches, ownership, contract change process
│   └── 06-design.md          # Figma frames → routes, and design gaps
├── contract/                 # Shared TypeScript types and route names (FE + BE)
│   ├── database.types.ts
│   └── routes.ts
├── frontend/                 # Vite + React + TypeScript app (owner: Mina)
│   ├── README.md             # Frontend developer notes
│   ├── BACKEND-HANDOFF.md    # Every action → backend call
│   ├── .env.example
│   └── src/
│       ├── pages/            # One folder per area: public, participant, researcher, admin, account
│       ├── features/         # Components, hooks and form rules per domain (role guards in features/auth)
│       ├── components/       # Shared UI (shadcn/ui in components/ui)
│       ├── services/mock/    # Mock implementation (localStorage)
│       ├── services/supabase/# Real implementation (being connected)
│       ├── mocks/            # Seed data for mock mode
│       └── routes/           # Route tree
└── backend/                  # Supabase (owner: Rusho)
    ├── README.md
    └── supabase/
        ├── migrations/       # SQL schema changes (to be written)
        ├── functions/        # Edge Functions: delete-account, send-email
        ├── tests/            # pgTAP tests for RLS and functions
        └── seed.sql          # Local test data (same IDs as the frontend mocks)
```

---

## 12. Project status

As of 15 December 2026:

| Area | Status |
|---|---|
| Frontend | **Complete on mock data.** Every feature in `docs/02-features.md` (A1–A7, B1–B7, C1–C8, D1–D10, E1–E4) has a working page; 154 tests pass. D8 email sending runs on the backend; the frontend has the on/off setting. |
| Data contract | Agreed and kept up to date in `docs/04-data-contract.md` and `contract/`. |
| Backend | Scaffolded only. The migrations, RLS policies, RPCs and Edge Functions are still to be written. |
| Frontend ↔ backend | The frontend is set up for Supabase (client, environment variables, the `VITE_USE_MOCKS` switch, and a service function for each action in `frontend/src/services/supabase/index.ts`), but for now it runs on mock data. Each function gets its Supabase call as the backend delivers that feature. |

Left out on purpose (see `docs/06-design.md`): minimum participant numbers, a separate
closing date for new participants, a "Past studies" list, and wearable/smartwatch
integration.

---

## 13. Team and further documentation

| Person | Role |
|---|---|
| Jordy | Project manager |
| Mina | Secondary PM, frontend developer |
| Rusho | Backend developer |
| Jack | Designer |
| Hussain | Cyber security consultant |

- Frontend developer notes: [`frontend/README.md`](frontend/README.md)
- Backend developer notes: [`backend/README.md`](backend/README.md)
- How we work (branches, reviews, contract changes): [`docs/05-workflow.md`](docs/05-workflow.md)
