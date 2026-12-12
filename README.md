# AsmanPrep — ORT prep platform (prototype)

**AsmanPrep** (Kyrgyz _асман_, "sky") is a clickable prototype of an exam-prep platform for the
**ORT**, Kyrgyzstan's national university entrance test.

> ⚠️ Prototype, growing into a real product. A Python backend runs the content, accounts and saved
> test results; lessons, homework and payments are still demo. No real payments yet.
> All test questions are original. None are copied from real ORT tests.

## The idea

A free question bank already exists, so AsmanPrep is built around what students and parents can't get for free:

- **Live tutoring** in small groups by graduates who scored 220+ on the ORT
- **Personal progress tracking**: predicted score, weak topics, score over time
- **Reports for parents** (Telegram/WhatsApp style)
- **Kyrgyz first**, Russian second, and built for students outside Bishkek too

**Funnel:** free diagnostic test → predicted score range + weak topics → recommended group → paid package.

## What you can click

| Route             | What it shows                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `/`               | Landing page: hero, how it works, tutors, packages, free national mock test, FAQ, waitlist form    |
| `/signup`         | Fake sign-up: name, grade, region, test language, parent contact, parent consent                   |
| `/diagnostic`     | 15-question diagnostic with timer, sections, options А–Д, back/next, confirm before finishing      |
| `/results`        | Predicted score range (out of 245), section chart, weakest topics, recommended group, parent share |
| `/packages`       | Group, regional group, 1:1, platform pass and free tier, with subject/language filters             |
| `/tutors/aibek`   | Tutor profile: bio, ORT score, video placeholder, "Book a free trial lesson"                       |
| `/checkout/group` | Fake checkout: QR, Elsom, MBank, O!Dengi, bank card, then a "demo payment" success screen          |
| `/dashboard`      | Student dashboard: score chart, target progress, practice (logged-in students see their own saved results) |
| `/parent`         | Parent view and weekly report preview (logged-in parents see their child's saved results)          |
| `/tutor-panel`    | Tutor panel: group roster, attendance, homework assignment                                         |
| `/dev`            | All UI components on one page                                                                      |

Use the **KG / RU** switch in the header to change language. Your progress is saved in the browser (localStorage).

## Screenshots

| Landing                                                     | Diagnostic                                                     | Results                                                     |
| ----------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------- |
| <img src="docs/screenshots/landing-mobile.jpg" width="240"> | <img src="docs/screenshots/diagnostic-mobile.jpg" width="240"> | <img src="docs/screenshots/results-mobile.jpg" width="240"> |

| Tutor profile                                                     | Checkout                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------ |
| <img src="docs/screenshots/tutor-profile-mobile.jpg" width="240"> | <img src="docs/screenshots/checkout-mobile.jpg" width="240"> |

**Packages**

![Packages](docs/screenshots/packages-desktop.jpg)

**Student dashboard**

![Student dashboard](docs/screenshots/dashboard-desktop.jpg)

**Parent report**

![Parent report](docs/screenshots/parent-desktop.jpg)

**Tutor panel**

![Tutor panel](docs/screenshots/tutor-panel-desktop.jpg)

## Tech

- **Website (`frontend/`):** React 19 · Vite · TypeScript · Tailwind CSS v4 · React Router · Recharts · ESLint · Prettier
- **Backend (`backend/`):** Python · Django · Django Admin · ruff (in progress, see below)

## Run locally

### Website

You need **Node.js 20.19+ or 22.12+** (`frontend/.nvmrc` says 22).

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173.

| Script            | What it does                       |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Local dev server with hot reload   |
| `npm run lint`    | ESLint                             |
| `npm run build`   | Type-check and production build    |
| `npm run preview` | Serve the production build locally |
| `npm run format`  | Format all files with Prettier     |

### Backend

You need **Python 3.12+**. Step-by-step instructions (Windows and macOS) are in
[backend/README.md](backend/README.md). In short:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py load_demo_data
python manage.py runserver
```

Then open http://localhost:8000/admin/ and log in.

### Website + backend together

The website talks to the server through its own address: everything under `/api/...` is
passed on to Django (locally by Vite, online by Vercel, see `vercel.json`). So logins and
content just work when both are running:

1. Start the backend (`python manage.py runserver`) and then the website (`npm run dev`).
2. Open http://localhost:5173/dev: under **Content** it says `server` when it worked.
3. Sign up at http://localhost:5173/signup, log in at http://localhost:5173/login.

If port 8000 is busy, run Django on another port (`python manage.py runserver 8001`) and copy
`frontend/.env.example` to `frontend/.env.local` with `API_PROXY_TARGET=http://localhost:8001`.

If the backend is off, the website falls back to the demo data (the reason is in the browser
console), and sign-up/login say the server is unavailable.

## Project structure

```
frontend/              the website (runs in the browser)
  index.html           the one HTML file (React fills it)
  src/
    config.ts          brand name, tagline, colors, prices (one place)
    i18n/              ky.ts (default) and ru.ts with all UI text
    data/              typed mock data: questions, tutors, groups, packages, student
    lib/               helpers: storage, price format, scoring, dates, validation
    state/             app state (profile, diagnostic, purchase) saved in localStorage
    components/ui/     reusable UI: Button, Card, Badge, Modal, inputs…
    components/        feature components: charts, cards, Telegram preview, QR…
    pages/             one file per route
backend/               the server (Python + Django)
  manage.py            Django's control tool
  asmanprep/           project settings and URL list
  accounts/            users: students, parents, tutors (custom User model)
  progress/            saved test results; the server counts the score
  core/                small shared things, e.g. /api/health/
docs/
  PROGRESS.md          roadmap checklist
  screenshots/         images used in this README
```

## What's mocked

- **Accounts:** real (phone + password, stored on the server). Forgotten passwords are reset by
  the team in the admin for now.
- **Payments:** the checkout never charges anything. The QR code is a demo pattern.
- **Score prediction:** a simple formula over 15 questions, not calibrated on real ORT data.
- **Parent reports:** a preview of what a Telegram/WhatsApp message would look like. Nothing is sent.
- **Tutors, students, groups:** invented people with initials avatars (no real photos).
  Visitors who aren't logged in see a fixed demo student on the dashboard and parent page.
  Lessons, homework, attendance and the tutor panel are still demo (they need real groups first).
- **Dates:** the demo "today" is fixed to 7 December 2026.

## Deploy to Vercel

The repo is ready for Vercel: `vercel.json` builds the website from the `frontend/` folder and
sends every route to `index.html`, so deep links like `/results` work after a page reload.
The backend is not on Vercel: it runs on Render with a Neon PostgreSQL database.
See [docs/DEPLOY_BACKEND.md](docs/DEPLOY_BACKEND.md).

1. Go to [vercel.com](https://vercel.com) and **sign up / log in with GitHub**.
2. Click **Add New… → Project**.
3. Find **AsmanPrep** in the list and click **Import**.
   If it's not listed, click **Adjust GitHub App Permissions** and give Vercel access to the repo.
4. Check the settings (they are filled in automatically):
   - Framework Preset: **Vite**
   - Root Directory: leave it as the repo root (`vercel.json` points to `frontend/`)
5. Click **Deploy**. After about a minute you get a link like `asmanprep.vercel.app`.

**Automatic deploys:** from now on, every push to `main` deploys to the live site on its own.
Pushes to other branches and pull requests get their own preview link.

**Before a real launch:** remove the `<meta name="robots" content="noindex">` line from
`frontend/index.html` so search engines can find the site.

## Status

✅ Website prototype complete. 🚧 Python backend: B1–B3 done (Django project, catalog in the admin,
`/api/content/` used by the website).
See [docs/PROGRESS.md](docs/PROGRESS.md) for the roadmap checklist and
[CLAUDE.md](CLAUDE.md) for the full project context, exam facts and working rules.
