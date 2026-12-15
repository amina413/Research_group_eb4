# Frontend

Owner: Mina. Vite + React + TypeScript. Runs entirely on mock data until backend
features are ready.

## Getting started

From inside `frontend/`:

```bash
npm install
cp .env.example .env.local   # mocks on by default
npm run dev                  # http://localhost:5173/Research_group_eb4/
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server. A "Dev" panel (bottom corner, dev only) switches the signed-in role. |
| `npm test` | Vitest + Testing Library against the real route tree and mock services |
| `npm run lint` | oxlint |
| `npm run build` | Type-check and production build (pages are code-split per route) |

Mock accounts: `participant@example.com`, `researcher@example.com`,
`admin@example.com`, password `password123`. Mock data is kept in
`localStorage`; clear it to start again from the seed data.

`/contract` is imported as `@contract/...` (alias in `vite.config.ts` and
`tsconfig.app.json`).

## Pages

| Area | Routes | Features |
|---|---|---|
| Public | `/`, `/join/:code`, `/login`, `/register`, `/forgot-password`, `/reset-password` | A1, A2, A7, C1, C2 |
| Participant | `/onboarding/:studyId`, `/participant/pending`, `/participant`, `/participant/tasks/:taskId`, `/participant/rewards` | C3, C4, D1–D7, D9 |
| Researcher | `/researcher`, `/researcher/studies/new`, `/researcher/studies/:studyId` (+ `/tasks`, `/participants`, `/rewards`) | B1–B7, C5–C8, E4 |
| Admin | `/admin`, `/admin/users` | E1–E4, A6 |
| Any signed-in user | `/settings` | A4, A5 |

Every page runs on mock data. D8 (email reminders) is backend-only.

## Mock vs real data

`VITE_USE_MOCKS=true` → `src/services/mock/*`
`VITE_USE_MOCKS=false` → `src/services/supabase/*`

Switching a feature to the real backend = implement its file in
`services/supabase/`. Pages, hooks and components don't change.

## Contract gaps

Every gap listed here earlier was raised as a contract change and is now built (below).
`docs/06-design.md` §1 "Gaps and how they were handled" lists every design item and its
status. Minimum participants, a separate closing date and a "Past studies" table were
left out by decision.

- Data-use consent (`enrolments.consented_at`, `apply_to_study` `p_consent`, rule R-R8:
a required checkbox on the onboarding form) and password reset (`/forgot-password`,
`/reset-password`, feature A7) were added to the contract on 2026-12-07, and `?code=` on `/login` is now documented.
- Public contact name and email (`studies.contact_name`, `contact_email`),
"Earn up to £X" (`max_reward_pence`, `includes_device` from `get_study_by_source_code`), the
recruitment closed date (`studies.recruitment_closed_at`) and quotas (`study_quotas`,
`get_study_stats.quotas`, rule R-R9).
- Rewards owed per study (`get_study_stats.rewards_owed_*`) and per participant
(`get_participation_summary.owed_pence`), "Active this week" (`get_study_stats.active_this_week`).
- Withdraw from a study (`withdraw_enrolment`, `enrolments.withdrawn_at`, R-R10, D10) and
the reminder email setting (`profiles.email_reminders`, R-M10, D8).
