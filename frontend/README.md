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

Things the designs or pages need that the contract doesn't cover yet — raise
each as a contract change. Unless the notes say otherwise, they were left out of
the pages. Most come from the
study landing page (Figma 69-1190, 69-1452), which only gets data through
`get_study_by_source_code`.

| Gap | Priority | Notes |
|---|---|---|
| Researcher display name | — | "Run by [researcher name]". The RPC deliberately returns no researcher data. |
| Maximum reward | — | "Earn up to [max reward]". No such field on `studies` or in the RPC. |
| Recruitment closed date | — | "Recruitment closed on [date]". The RPC returns no date. |
| `?code=` on `/login` | — | Keeps source tracking for existing users. Already used by the frontend; needs adding to contract §7, which only lists `?code=` on `/register`. |
| Study quotas + quota progress | — | The eligibility questions (age band, gender, location) are ordinary onboarding questions. The researcher study dashboard design shows quota progress by those answers; there are no quota columns in `studies` and nothing returns quota progress. |
| Researcher contact email | — | The "group full" result (69-1556) shows the researcher's email. `get_study_by_source_code` deliberately returns no researcher data, so C3 shows the message without it. |

**Resolved:** data-use consent (`enrolments.consented_at`, `apply_to_study` `p_consent`, rule R-R8:
a required checkbox on the onboarding form) and password reset (`/forgot-password`,
`/reset-password`, feature A7) were added to the contract on 2026-12-07.
