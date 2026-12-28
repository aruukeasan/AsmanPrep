# Progress

Roadmap for the AsmanPrep prototype. Tick a step when it is built, linted, built for production, committed and pushed.

- [x] **0. Project setup:** CLAUDE.md, docs/PROGRESS.md, README.md, .gitignore
- [x] **1. Scaffold:** Vite + React + TS, Tailwind, React Router, ESLint, Prettier; placeholder pages and routes for every screen
- [x] **2. Design system:** src/config.ts; Button, Card, Badge, ProgressBar, Input, Select, Modal; mobile-first Layout (header with logo + language switch, footer with "Prototype — demo data" badge); /dev page with all components
- [x] **3. i18n:** Kyrgyz (default) + Russian, working language switch, choice remembered
- [x] **4. Mock data:**
  - [x] 15+ original questions with explanations across all 4 main-test sections (incl. quantity comparisons)
  - [x] 5 tutors (initials avatars, ORT score 215–235, university, subjects, teaching language, rating, bio)
  - [x] 4 groups with level, schedule and seats left
  - [x] packages with prices from config
  - [x] demo student with mock results 118 → 131 → 142
  - [x] realistic Kyrgyz names and cities (Bishkek, Osh, Jalal-Abad, Karakol, Naryn, Talas, Batken)
- [x] **5. Landing page:** hero + CTA, problem section, how it works (3 steps), tutor highlights, package preview, free national mock test banner, FAQ, waitlist form with success message
- [x] **6. Sign-up (fake):** name, grade (10/11), region, test language, parent's phone/Telegram, parent-consent checkbox for under-18s
- [x] **7. Diagnostic test:** 12–15 questions, one per screen, options А–Д, timer, progress bar, section indicator, back/next, confirm-before-finish
- [x] **8. Results:** predicted score range (245 scale) with estimate note; section bar chart; 3 weakest topics; explanations; recommended group card; "Send to parent" with mock Telegram preview
- [x] **9. Tutoring packages and tutor profiles:** group / regions / 1:1 / platform pass / free tier; filters by subject and teaching language; tutor profile pages with bio, score, video placeholder, "Book a free trial lesson"
- [x] **10. Checkout (fake):** summary; QR, Elsom, MBank, O!Dengi, bank card; installments note; "Demo — no real payment" success screen
- [x] **11. Student dashboard:** score chart, progress to target, weak topics, upcoming lessons with "Join lesson", homework, streak, practice by section/topic
- [x] **12. Parent report:** weekly Telegram/WhatsApp-style report preview + simple parent view page
- [x] **13. Tutor panel:** group roster with latest score and weak topics, attendance marking, homework assignment
- [x] **14. Polish:** 375px + desktop check; layout, contrast, form labels, keyboard navigation, console errors; prices with spaces
- [x] **15. Deploy prep:** Vercel-ready, README deploy steps + screenshots section, instructions for auto-deploy on push

## Phase 2 — Python backend (Django)

- [x] **B1. Backend setup:** website moved to `frontend/`; Django project in `backend/` with custom user model (roles), admin panel in Russian, `/api/health/`, tests, ruff
- [x] **B2. Database tables + admin:** questions, tutors, groups, packages as Django models; manage them in the admin; `load_demo_data` fills them with the website's demo content
- [x] **B3. API:** website loads questions, tutors and packages from the Python server (`/api/content/`; falls back to demo data when the server doesn't answer)
- [x] **B4. Login and roles:** real sign-up/login for students, parents, tutors (phone + password; parents link to children with the student's invite code; tutor accounts made by the team in the admin; `/api/...` goes through the website's own address)
- [x] **B5. Saving results:** diagnostic results and dashboard history stored on the server
  (`progress` app; the server counts the score; logged-in students and parents see real data on
  `/dashboard` and `/parent`; a test taken before signing up is saved after sign-up)
  - [x] Family safety: invite codes expire after 7 days; a student can make a new code (the old
    one stops working at once) and remove any linked parent from `/dashboard`; the login lockout is
    kept in the database (`LoginLock`), so a server restart doesn't reset it
- [ ] **B6. Telegram bot (aiogram):** weekly parent reports and lesson reminders
- [ ] **B7. Payments:** manual confirmation in the admin first, then a local provider
- [x] **B8. Server hosting:** PostgreSQL + backend deployed (Render or Railway), auto-deploy from GitHub
  - [x] Code ready: `render.yaml`, `backend/build.sh`, PostgreSQL via `DATABASE_URL`, WhiteNoise, HTTPS settings
  - [x] Live: https://asmanprep-api.onrender.com (Render free + Neon); website reaches it through `/api` on its own address (`vercel.json`, since B4)

### 3-week schedule (from 2026-12-10, ~2 h/day, 6 days/week)

Goal: a real working platform (logins, saved results, parent view + Telegram report, tutor panel,
manual payments, online with PostgreSQL). Not in scope yet: real payment provider, score calibration, mobile app.

| Week | Days | Work                                                |
| ---- | ---- | --------------------------------------------------- |
| 1    | 1    | Merge B1; owner runs backend locally in VS Code     |
| 1    | 2    | Owner: Django tutorial parts 1–2                    |
| 1    | 3–4  | B2 (owner writes the `catalog` app)                 |
| 1    | 5    | B3                                                  |
| 1    | 6    | B8 early: backend + PostgreSQL online               |
| 2    | 1–3  | B4 (login, roles, parent ↔ child link, permissions) |
| 2    | 4–5  | B5 + dashboard and parent page on real data         |
| 2    | 6    | Catch-up + tests                                    |
| 3    | 1    | Tutor panel on real data                            |
| 3    | 2–3  | B6 Telegram bot                                     |
| 3    | 4    | B7 manual payments                                  |
| 3    | 5    | Privacy policy, parent consent, remove demo labels  |
| 3    | 6    | Test with 3–5 real students/parents, fix issues     |

If time runs short, cut in this order: Telegram reminders, then tutor homework. Login, saved results
and the parent view are the core.
