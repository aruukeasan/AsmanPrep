# AsmanPrep — ORT prep platform (prototype)

**AsmanPrep** (Kyrgyz _асман_, "sky") is a clickable prototype of an exam-prep platform for the
**ORT**, Kyrgyzstan's national university entrance test.

> ⚠️ Prototype with demo data only. There is no backend, no real accounts and no real payments.

## The idea

A free question bank already exists, so AsmanPrep is built around what students and parents can't get for free:

- **Live tutoring** in small groups by graduates who scored 220+ on the ORT
- **Personal progress tracking**: predicted score, weak topics, score over time
- **Reports for parents** (Telegram/WhatsApp style)
- **Kyrgyz first**, Russian second, and built for students outside Bishkek too

**Funnel:** free diagnostic test → predicted score range + weak topics → recommended group → paid package.

## Tech

React · Vite · TypeScript · Tailwind CSS · React Router · Recharts · ESLint · Prettier

## Run locally

You need Node.js 18+ installed.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

Other scripts: `npm run lint`, `npm run build`, `npm run preview`, `npm run format`.

## Status

🚧 In progress — scaffold done. See [docs/PROGRESS.md](docs/PROGRESS.md) for the roadmap checklist.

## Project notes

See [CLAUDE.md](CLAUDE.md) for the full project context, exam facts and working rules.
