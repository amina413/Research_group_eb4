# 06 — Design (Figma)

> The app follows the **high-fidelity designs** and the **Design System** page.
> Colour and size values live in `frontend/src/index.css` as tokens. Use the tokens
> (`bg-primary`, `text-hero`, `rounded-md` …), never the hex values below.

Source board: [Computing Group Project design board](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=212-438), pages:

| Page | Id | Status |
|---|---|---|
| **High Fidelity Designs** | `212:438` | Current. 22 screens at 1440 × 900 (some taller) |
| **Design System** | `200:4` | Current. Type scale and components with variants |
| Wireframes | `0:1` | Superseded. Kept as the reference for screens with no high-fidelity version (§4) |

Read on 2026-12-01 from the Figma MCP (structure) and a PNG export of the board
(visuals and colour values, sampled from the pixels).

## How the board is built (read this first)

- Screens are real frames on both new pages, and the Design System page has proper
  components with variants (Button, Input/Text, Input/Password, Checkbox, Radio,
  Dropdown, Card, Progress, Progress-ring, Badge, Alert, Page heading).
- **Known issue:** on the High Fidelity page most component instances, headings and
  text sit **loose on the canvas on top of a frame**, not inside it. Exporting or
  inspecting a single frame therefore shows empty cards. Reported to the designer;
  until it's fixed, read screens from the whole-board export.
- Some frame names don't match their content: `239:850` "Daily-check-in" is **Set up
  a study**, and `250:399` "Daily-check-in-error" is **Set up a study: errors**.
- Every screen still shows the placeholder logo "[name of brand]". The app uses
  `BRAND_NAME` in `frontend/src/lib/constants.ts` until the team picks a name.

---

## 1. Screen map (high fidelity)

Link base: `https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=`

### Public and join flow

| Frame | Link | Route (04 §7) | Feature IDs |
|---|---|---|---|
| Landing page | [212-440](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=212-440) | `/` | — |
| Log in | [216-529](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=216-529) | `/login` | A2 |
| Sign up | [217-594](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=217-594) | `/register` | A1 |
| Study landing page | [220-77](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=220-77) | `/join/:code` | C1 |
| Study landing page: full | [234-389](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=234-389) | `/join/:code` | C2 |
| Eligibility questionnaire | [220-160](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=220-160) | `/onboarding/:studyId` | C3 |
| Eligibility results: approved | [220-308](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=220-308) | — (result state, see Gaps) | C3, C5 |
| Eligibility results: pending | [220-363](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=220-363) | `/participant/pending` | C4 |
| Eligibility results: full | [220-398](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=220-398) | — (result state, see Gaps) | C2, C7 |

### Participant

| Frame | Link | Route (04 §7) | Feature IDs |
|---|---|---|---|
| Dashboard: not populated | [218-676](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=218-676) | `/participant` | D1 |
| Dashboard: populated | [218-711](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=218-711) | `/participant` | D1 |
| Participant study dashboard | [227-155](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=227-155) | `/participant` (per-study; see Gaps) | D1, D3, D4 |
| Daily check-in | [227-239](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=227-239) | `/participant/tasks/:taskId` | D2 |
| Daily check-in: error | [235-551](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=235-551) | `/participant/tasks/:taskId` | D2 |
| Check-in successful | [227-336](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=227-336) | `/participant/tasks/:taskId` | D2 |
| Check-in already submitted | [235-425](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=235-425) | `/participant/tasks/:taskId` | D2 |

### Researcher

| Frame | Link | Route (04 §7) | Feature IDs |
|---|---|---|---|
| Researcher home: populated ("My studies") | [238-632](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=238-632) | `/researcher` | B1 |
| Researcher home: not populated | [239-787](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=239-787) | `/researcher` | B1 |
| All studies list (two tab states) | [252-563](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=252-563), [255-800](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=255-800) | `/researcher` | B1 |
| Set up a study (frame named "Daily-check-in") | [239-850](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=239-850) | `/researcher/studies/new` | B1, B7 |
| Set up a study: errors (frame named "Daily-check-in-error") | [250-399](https://www.figma.com/design/hpdikB8oOaQQlg3jVEKtWF/Computing-Group-Project-design-board?node-id=250-399) | `/researcher/studies/new` | B1, R-M3 |
| Publish your study | on the board right of Set up a study; frame not identified by name | `/researcher/studies/new` (confirm step) | B2 |

Unidentified frames: `Frame 14` (`220:117`, 490 × 700) and `Frame 15` (`239:805`, 1440 × 400).

### Gaps and how they were handled

Updated 9 December 2026. Every screen and feature below is now built. Where the app
differs from the design, the reason is given.

**Screens with no high-fidelity version.** These were built from the design system (§2), the
patterns in §3, and the wireframe in §4 where there is one:

| Screen | Built at |
|---|---|
| Blocked: wrong role | Any protected route ("Go to my area") |
| Rejected applicant | `/participant` (badge, reason, join-by-code box) |
| Withdrawn participant | `/participant` ("You've left {study}") |
| Publish success / share | `/researcher/studies/:studyId` after publishing (link, code, QR) |
| Researcher study dashboard | `/researcher/studies/:studyId` (tiles, sources, quotas, participant progress) |
| Approve / reject applicants | `/researcher/studies/:studyId/participants` |
| Rewards / claims | `/researcher/studies/:studyId/rewards` and `/admin` |
| Admin overview, admin users | `/admin`, `/admin/users` |
| Settings, delete account, reminder emails | `/settings` |

**Result states with no route of their own:**
- "Eligibility results: approved" shows as the welcome message on `/participant`.
- "Eligibility results: full" shows on `/join/:code` and on the onboarding form.
- "Eligibility results: eligible" (`69-1463`) isn't used: there's no automatic eligibility
  check. Everyone who applies waits for a researcher (R-R5), so they see "Pending approval".
- The per-study participant dashboard is `/participant`, since a participant takes part
  in one study at a time.

**Design vs contract differences**

| Design item | Status |
|---|---|
| Demographic quotas (age band, gender, location) | Built: `study_quotas`, `get_study_stats.quotas`, rule R-R9 |
| Maximum reward, budget line, earnings per milestone | Built: worked out from `rewards.amount_pence`; landing page uses `max_reward_pence` |
| Save as draft | Built: step-by-step set-up; a study stays `draft` until "Publish study" |
| Owed on researcher lists | Built: `get_study_stats.rewards_owed_*` (per study) and `get_participation_summary.owed_pence` (per participant) |
| Active this week (study dashboard) | Built: `get_study_stats.active_this_week` |
| Recruited | Built: "Approved / target" |
| Join by code on participant home | Built: `/participant` |
| Earnings text ("£50 earned", next step) | Built: shown as `get_participation_summary` returns it (R-P5) |
| Forgot password | Built: feature A7, `/forgot-password`, `/reset-password` |
| Terms / consent checkbox | Built: `enrolments.consented_at`, R-R8. It's on the onboarding form rather than the landing page, so consent is given when applying |
| Daily check-in questions (device, sleep, heart rate, steps) | Built: `task_questions` on the seeded daily task |
| Withdraw from a study (newest wireframes) | Built: `withdraw_enrolment`, R-R10, feature D10 |
| Email reminder setting (newest wireframes) | Built: `profiles.email_reminders`, R-M10. Sending the emails is backend work (D8) |
| Minimum participants | Not built, by decision: recruitment only stops at the target (R-R2) |
| Separate closing date for new participants | Not built, by decision: recruitment stays open until the study is full (R-R2) |
| Past studies table (several studies per participant) | Not built, by decision: one study at a time for this project |

---

## 2. Design system (tokens)

### Colours

| Token | Hex | Used for |
|---|---|---|
| `primary` | `#245B45` | Primary buttons, brand, links, progress fill, ticked controls, table rules, focus ring |
| `primary-foreground` | `#FFFFFF` | Text on primary |
| `secondary` / `accent` | `#DDEBE1` | Secondary buttons, Third-button hover, progress track, Recruiting/Active badges |
| `secondary-foreground` | `#245B45` | Text on the tint |
| `background` | `#F8FAF7` | Page background |
| `card` | `#FFFFFF` | Header, cards, inputs, Third buttons |
| `foreground` | `#26352D` | Headings and body text |
| `muted-foreground` | `#66736A` | Subtitles, placeholders, helper text, disabled text |
| `muted` | `#F2F6F3` | Subtle fills (not in the designs; lightest tint that keeps 4.5:1 for muted text) |
| `success` | `#DDEBE1` (+ `#26352D` text) | Success and information alerts |
| `warning` | `#F3EBD8` (+ `#26352D` text) | Warning alerts, Completed/Pending badges |
| `destructive` / `destructive-subtle` | `#B3261E` / `#FCE9E7` | Error alerts, input error borders and messages |
| `border` | `#DDEBE1` | Card outlines, dividers, header bottom border |
| `input` | `#66736A` | Input, select, checkbox borders |
| `chart-1…5` | `#245B45` → `#DDEBE1` | Chart series (green and tints; the designs have no charts yet) |

All text pairs meet WCAG AA; ratios are listed in `index.css`.

### Typography: Inter

| Token | Size / weight | Design system name |
|---|---|---|
| `text-hero` | 30 px semibold | Page heading |
| `text-section` | 24 px semibold | Section heading |
| `text-subsection` | 20 px semibold | Subsection heading, brand |
| `text-body` | 16 px regular / semibold | Regular body / Button text |
| `text-helper` | 14 px regular / medium | Small body / Label text |

The app uses `font-semibold` wherever the old wireframes used bold.

### Size, shape, spacing

| Token | Value | Used for |
|---|---|---|
| `h-button` | 48 px | Buttons |
| `h-input` | 48 px | Inputs and selects (320 px wide in the designs) |
| `h-nav` | 72 px | Header bar |
| `max-w-content` | 1296 px | Content width (1440 frame, 72 px margins) |
| `rounded-xs` | 4 px | Checkboxes |
| `rounded-sm` | 8 px | Buttons, inputs, selects, badges |
| `rounded-md` | 12 px | Cards, panels, alerts, stat tiles |
| `rounded-lg` | 20 px | Dialogs |
| Progress bar | 8 px tall, fully rounded | |

Radii are estimated from the export. No shadows. Desktop only (1440 px); the app
must still be responsive.

---

## 3. Components

| Component | Design system | In code |
|---|---|---|
| Header | White bar, bottom border, brand at left; links at right as Secondary buttons, the last as Primary | `components/layout/TopNav.tsx` |
| Primary button | Green fill, white text; hover, disabled (tint + muted text), focus ring | `Button` (default) |
| Secondary button | Tint fill, green text | `Button variant="secondary"` |
| Third button | White fill, green text, tint on hover | `Button variant="outline"` |
| Text / password input | 48 px, white, 1 px `input` border, red border on error; eye icon on password | `Input` |
| Dropdown | Same as input, chevron at right | `Select` |
| Checkbox, checkbox with label, radio | Green when on | `Checkbox`, `RadioGroup` |
| Card | White, 12 px radius, `border` outline, title + muted description | `Card` |
| Status badge | Recruiting, Active (tint); Completed, Pending (warm) | `components/shared/StatusBadge.tsx` |
| Alert | Success, Information (tint), Warning (warm), Error (red tint) with an icon | `Alert` (`success`, `warning`, `destructive`) |
| Progress bar, progress ring | Green on tint; ring shows % in the middle | `Progress`, `ProgressRing` |
| Table | Thin rules (green / grey), status as text or badge | `Table` |
| Filter tabs | All / Active / Draft / Closed | `Tabs` |
| Empty state | White card, centred message, Primary action | `EmptyState` |
| Page heading | 30 px semibold, often with a smaller label above (e.g. "Eligibility results") | `text-hero` |

---

## 4. Wireframes (superseded)

The greyscale wireframes on page `0:1` of an earlier copy of the board. They're
kept only as layout reference for screens with no high-fidelity version.

### Screen map

Link base: `https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=`

#### Authentication + public

| Figma frame name | Frame link | Route (04 §7) | Feature IDs (02) |
|---|---|---|---|
| Landing page | [69-1146](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1146) | `/` | — (home / about) |
| Sign up page | [69-1429](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1429) | `/register` | A1 |
| Log in page | [69-1309](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1309) | `/login` | A2, A3 |
| Blocked: wrong role | [69-1271](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1271) | — (see Gaps) | A3 |

#### Participant: home and join flow

| Figma frame name | Frame link | Route (04 §7) | Feature IDs (02) |
|---|---|---|---|
| Participant home: empty state | [69-1280](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1280) | `/participant` | D1, C1 |
| Participant home: empty state - errror | [69-1490](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1490) | `/participant` | D1, C1 |
| Participant home: populated | [69-1156](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1156) | `/participant` | D1 |
| Study landing page | [69-1190](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1190) | `/join/:code` | C1 |
| Study landing page: closed | [69-1452](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1452) | `/join/:code` | C2 |
| Eligibility questionnaire page | [69-1229](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1229) | `/onboarding/:studyId` | C3 |
| Eligibility results: pending | [69-1524](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1524) | `/participant/pending` | C4 |
| Eligibility results: eligible | [69-1463](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1463) | — (see Gaps) | C3, C5 |
| Eligibility results: group full | [69-1556](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1556) | — (see Gaps) | C2, C7 |

#### Participant: active study

| Figma frame name | Frame link | Route (04 §7) | Feature IDs (02) |
|---|---|---|---|
| Participant study dashboard | [69-1814](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1814) | `/participant` (closest; see Gaps) | D1, D5 |
| Dashboard: below payment threshold | [69-1300](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1300) | `/participant` (closest; see Gaps) | D1, D5 |
| Daily check-in screen | [69-1246](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1246) | `/participant/tasks/:taskId` | D2 |
| Check in successful | [69-1323](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1323) | `/participant/tasks/:taskId` (success state) | D2 |
| Check in: already submitted | [69-1581](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1581) | `/participant/tasks/:taskId` (state) | D2 |
| Check in: value error | [69-1992](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1992) | `/participant/tasks/:taskId` (state) | D2 |

#### Researcher

| Figma frame name | Frame link | Route (04 §7) | Feature IDs (02) |
|---|---|---|---|
| Researcher home | [69-1206](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1206) | `/researcher` | B1, B3 |
| Active studies screen (list placeholder) | [69-1375](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1375) | `/researcher` | B1 |
| Active studies screen (empty state) | [69-1396](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1396) | `/researcher` | B1 |
| Set up a study | [69-2234](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-2234) | `/researcher/studies/new` | B1, B7 |
| Researcher set up a study: errors | [69-1352](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1352) | `/researcher/studies/new` | B1 |
| Publish: confirmation | [69-1666](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1666) | `/researcher/studies/new` (confirm step) | B2 |
| Publish: success and share page | [69-1707](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1707) | `/researcher/studies/:studyId` (closest; see Gaps) | B2, B3, B4 |
| Study dashboard | [69-1366](https://www.figma.com/design/mWsqFDfyAPnlwj1GMBjtd2/Computing-Group-Project-design-board--Copy-?node-id=69-1366) | `/researcher/studies/:studyId` | C6, B3 |

#### Wireframe gaps (historical)

**Frames with no matching route**

| Frame | Note |
|---|---|
| Blocked: wrong role (`69-1271`) | No route; this is a guard state shown when a participant opens a `/researcher/*` page. It could render inside any protected route. |
| Eligibility results: eligible (`69-1463`) | No route. It's the result state after `apply_to_study`, most likely shown on `/onboarding/:studyId`. |
| Eligibility results: group full (`69-1556`) | No route. Same as above, shown when the study is `full` at the moment of applying. |
| Participant study dashboard (`69-1814`), Dashboard: below payment threshold (`69-1300`) | These are per-study dashboards, but §7 has only one `/participant` dashboard, which "Participant home" also uses. There's no `/participant/studies/:studyId`-style route. |
| Publish: confirmation (`69-1666`) | A confirmation step with no route of its own. A dialog on `/researcher/studies/new` would fit. |
| Publish: success and share page (`69-1707`) | No dedicated route. The study link, join code and QR live in §7 under `/researcher/studies/:studyId` ("overview + stats + QR codes"), but this design shows them as a separate post-publish page. |

**Routes with no frame**

| Route | Note |
|---|---|
| `/participant/rewards` | No rewards page. Reward progress appears only inside the participant study dashboard (reward steps + next milestone). |
| `/researcher/studies/:studyId/tasks` | No task / survey builder (B5, B6). |
| `/researcher/studies/:studyId/participants` | No approve / reject screen and no CSV export (C5, C8). The study dashboard has a participant table but no actions. |
| `/researcher/studies/:studyId/rewards` | No separate page. Reward rules sit inside "Set up a study" (max reward, payment threshold, earnings table). |
| `/admin` | No admin screens (E1, E3). |
| `/admin/users` | No admin screens (E2, A6). |
| `/settings` | Every nav bar has an "Account" button, but there's no settings / profile / delete-account screen (A4, A5). |

**Features with no screen at all:** A4, A5, A6, B5, B6, C5, C8, D6, D7, D8, D9, E1–E4.
All of these have since been built (see §1 Gaps).
(D3 progress % and D4 milestones are covered by the participant study dashboard
frames `69-1814` and `69-1300`.)
