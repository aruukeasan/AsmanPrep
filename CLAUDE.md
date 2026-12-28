# CLAUDE.md — AsmanPrep (ORT prep prototype)

This file gives future sessions everything needed to continue the project.
Read it first, then check `docs/PROGRESS.md` for what's done and what's next.

## What it is

"AsmanPrep" (Асман, Kyrgyz for "sky") is an ORT prep platform: a finished clickable prototype,
now growing into a real product as the owner's pet project.
The ORT (Общереспубликанское тестирование / Жалпы республикалык тестирлөө) is Kyrgyzstan's
national university and college entrance test.

- The website still runs on mock data (no real auth or payments yet).
- A Python/Django backend is being added step by step (see `docs/PROGRESS.md`, phase 2).
- Everything must look polished and real, and work end-to-end.

## Links

- Live website: https://asman-prep.vercel.app/ (Vercel, auto-deploys from `main`)
- Live backend: https://asmanprep-api.onrender.com (Render free, auto-deploys from `main`;
  admin at `/admin/`, content at `/api/content/`). Database: Neon PostgreSQL (Frankfurt).
- Repo: https://github.com/aruukeasan/AsmanPrep
- Sponsor pitch deck (Russian, 10 slides): https://claude.ai/artifact/WKqyCYWiH1zRvRLcGWZvsE
  Its ask figures (1.5 mln som pilot, 150 students, 12 tutors) are estimates, not facts.

## Working with the owner

- The owner is learning to code through this project. Explain what you did and why, in plain
  words; suggest small things they can try themselves.
- Small steps: one feature per branch, checked on its preview link before merging.
- The owner chose Python (Django) for the backend; the website stays React/TypeScript.

## Positioning (shape the whole product around this)

- NOT "another question bank": the government already offers a free app (Bulak) with ~12,000 questions.
- Core value: **live tutoring by high-scoring ORT graduates** + **personal progress tracking** + **reports for parents**.
- Funnel: free diagnostic test → predicted score range + weak topics → recommended tutoring group → paid package.
- **Kyrgyz-first**: ~55% of students take the ORT in Kyrgyz and have fewer good resources.
  Kyrgyz is the default language, Russian is second.
- Users: students in grades 10–11, including outside Bishkek. Payers: parents.

## Exam facts (structure only)

Write ORIGINAL questions. **Never copy real ORT tests.**

- Main test: 150 questions, 215 minutes.
  - Math 60 (Part I: 30 quantity comparisons; Part II: 30 five-option problems)
  - Analogies and sentence completion 30
  - Reading comprehension 30
  - Practical grammar 30
- Scaled max **245** for the main test (subject tests max 150). Common university threshold: **110**.
- Options labelled **А, Б, В, Г, Д**.
- Subject tests: math, physics, chemistry, biology, history, English,
  Kyrgyz language and literature, Russian language and literature.

## Tech

The repo has two parts: `frontend/` (the website) and `backend/` (Python server).
All frontend paths below (`src/...`) are inside `frontend/`.

- Backend: Python 3.12+, Django, Django Admin, ruff. Custom user model `accounts.User`
  (roles: student, parent, tutor, staff). SQLite locally; PostgreSQL (Neon) on the server.
  Settings for the server come from environment variables (`backend/.env.example`), never committed.
  The owner chose Python for the backend: keep backend code in Python.
- Frontend: React + TypeScript + Tailwind CSS + React Router + Recharts. ESLint + Prettier.
- Mock data in `src/data` (typed). Catalog content (questions, tutors, groups, packages) is read
  through `useContent()` (`src/content/`): from the backend's `/api/content/`, else the demo data.
  Dashboard and parent page show real saved results to logged-in students/parents (B5) and the
  demo student to everyone else. Tutor panel, lessons, homework and attendance are still demo.
- The website calls the server only with relative `/api/...` addresses through `apiFetch()`
  (`src/lib/api.ts`: CSRF header, JSON, error codes). Vite (`API_PROXY_TARGET`, default
  localhost:8000) and Vercel (`vercel.json` rewrite → Render) pass `/api` on, so it's one site:
  Django session cookies + CSRF, no CORS needed. `VITE_API_URL` is no longer used.
- Accounts (B4): `useAuth()` (`src/auth/`): user, login, logout, registerStudent/Parent, linkChild.
  Server errors are codes (`phone_taken`…) translated via `t.auth.errors`. Phone (normalized to
  +996…) is the username. Students have `StudentProfile` (invite code); parents link through
  `FamilyLink`. Any API showing a student's data must check `accounts.permissions.can_view_student`.
  Forms are accepted only from `DJANGO_CSRF_TRUSTED_ORIGINS` (default: the real website).
- Results (B5): `progress` app. `POST /api/results/` (students; the SERVER scores it with
  `progress/scoring.py`, a copy of `src/lib/scoring.ts`: change both together, a test pins one
  example). `GET /api/progress/[<id>/]`. Website: `useMyProgress()` (`src/progress/`) uploads a
  finished local diagnostic once a student is logged in, then loads their results;
  `useStudentProgress(id)` for parents. `StudentProfile.target_score` (default 150).
- App state in React context; persist demo progress in localStorage **wrapped in try/catch**.
- i18n: Kyrgyz (default) and Russian. **All UI text lives in translation files.**
  Natural Russian; for Kyrgyz, mark uncertain strings with `// TODO: native check`.
- Brand name, tagline, colors and prices live in ONE file: `src/config.ts`.
- Mobile-first (design for 375px first), responsive to desktop.
- Design: clean, modern, trustworthy for teens and parents, not childish.
  One accent color (mountain blue/teal), white space, rounded cards, Cyrillic-friendly font (Inter or Manrope).
- Prices are formatted with spaces: "2 000 сом". Prices set in the admin win over `config.ts`:
  use `groupPrice(group)` and `tutorHourlyRate(tutor)`.

## Code conventions

- UI strings: add to `src/i18n/ky.ts` first (it defines the shape), then `src/i18n/ru.ts`
  (TypeScript errors if a key is missing). Read them with `const { t } = useI18n()` → `t.section.key`.
  Placeholders use `fmt(t.x.y, { n: 3 })` with `{n}` in the string.
- Bilingual mock content (questions, bios) uses `Localized = { ky, ru }`; render with `useLocalize()`.
- localStorage only through `src/lib/storage.ts` (`loadJSON` / `saveJSON`, already try/catch).
- Prices only through `formatPrice()` in `src/lib/format.ts` → "2 000 сом".
- Reusable UI lives in `src/components/ui`; `/dev` shows all of it.

## Commands

Website (run inside `frontend/`):

```bash
npm install       # install dependencies
npm run dev       # local dev server (http://localhost:5173)
npm run lint      # ESLint
npm run build     # type-check + production build
npm run format    # Prettier
```

Backend (run inside `backend/`, with the `.venv` activated):

```bash
pip install -r requirements-dev.txt
python manage.py migrate          # create/update database tables
python manage.py runserver        # server at http://localhost:8000 (admin at /admin/)
python manage.py test             # tests
ruff check . && ruff format .     # lint + format
```

## Working rules (follow for EVERY step)

1. Before starting a batch of work, show a short plan (file structure + order of steps).
   Continue without waiting unless something is unclear or risky; then ask.
2. For each roadmap step:
   - Build it.
   - Run checks for what changed and fix all errors: frontend `npm run lint` + `npm run build`;
     backend `ruff check .`, `ruff format --check .`, `python manage.py test`, `python manage.py check`.
   - Tick the step in `docs/PROGRESS.md`.
   - Commit with a clear conventional message (`feat:`, `fix:`, `chore:`, `docs:`).
     Work on a feature branch (`feature/<name>`), push it, and merge to `main` via a pull request
     once the owner has checked it.
   - Write a SHORT summary:

     **Step N — <name>** ✅
     - What I built: 2–4 bullets in plain language
     - Key files: main files created or changed
     - How to check it: route to open and what to click
     - Notes: anything mocked, uncertain or worth improving (one line, or "none")
3. Keep summaries short and simple. The owner is learning: plain words, no long code dumps.
4. If a push fails (auth, remote not set), stop and tell the owner exactly what to run to fix it.
5. Never use real people's photos or real ORT test content. All questions must be original.
6. Commit messages: NO "Co-Authored-By", "Claude-Session" or "Generated with Claude Code" lines, in commits or PR descriptions.
   Commits are authored as the owner (aruukeasan).
7. At the very end: final summary (what's built, how to run locally, what's mocked, 5 next-step ideas).

## Roadmap

See `docs/PROGRESS.md`: steps 0–15 (website prototype) and the Python backend phase.

## Status

Prototype complete (steps 0–15). Deploys on Vercel via `vercel.json` (SPA rewrites to `index.html`).
README has deploy steps and screenshots (`docs/screenshots/`). Remove the `noindex` meta in
`frontend/index.html` before a real launch.
Backend: B1–B2 done (Django project, custom user model, admin, `/api/health/`; `catalog` app with
Topic, Passage, Question + AnswerOption, Tutor, StudyGroup, Package + PackageFeature, and
`python manage.py load_demo_data`, which loads `catalog/demo_data.json`, a copy of the website's mock data).
Backend B3 done: `GET /api/content/` (`catalog/api.py` turns rows into the frontend's TS shapes;
a round-trip test checks they match `demo_data.json`). CORS origins from `DJANGO_CORS_ALLOWED_ORIGINS`.
B8 (hosting): Render free web service (`render.yaml`, Frankfurt, `backend/build.sh`: collectstatic,
migrate, `load_demo_data --if-empty`) + Neon free PostgreSQL via `DATABASE_URL` (direct, not pooled).
Free Render sleeps after 15 min (website then falls back to demo data); switch to $7 Starter before real
students test. No shell on free Render: run one-off commands locally with `$env:DATABASE_URL` set.
Owner steps: `docs/DEPLOY_BACKEND.md`. B8 is live (2026-12-11).
When checking live URLs with Windows curl here, add `--ssl-no-revoke` (revocation checks fail on this network).
Background dev servers started here can outlive TaskStop: after stopping, check ports 5173/8001 and stop
leftover node/python processes you started (never the owner's own, e.g. MarketPlace on 8000).
Backend B4 done: accounts API under `/api/auth/` (me, login, logout, register/student, register/parent,
link-child, invite-code/renew, parents/<id>/remove); login lockout after 10 wrong passwords per
phone for 15 min (`LoginLock` table, admin can delete a row to unlock). Invite codes work 7 days
(`INVITE_VALID_DAYS`); a student sees who is linked and can remove them on `/dashboard`.
Backend B5 done: `progress` app (TestResult, server-side scoring, `/api/results/`, `/api/progress/`).
From B5 on the owner makes the commits and pushes: edit + run checks, then suggest commits.

This machine (Windows): Python runs as `py` (3.13); Node 26 LTS is in `C:\Program Files\nodejs`
(in Git Bash add it to PATH). Port 8000 may be taken by the owner's other project (MarketPlace):
check before starting runserver.
