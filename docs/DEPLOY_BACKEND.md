# Put the backend online (Render + Neon, free)

About 30 minutes, once. After that, every push to `main` updates the server by itself.

- **Neon** keeps the database (PostgreSQL). Free: 1 GB, doesn't expire.
- **Render** runs the Django server. Free: it **sleeps after 15 minutes** with no visitors and
  takes about a minute to wake up. While it sleeps, the website quietly shows its built-in demo
  data. Before real students test, switch Render to the $7/month plan to stop the sleeping
  (Render → the service → Settings → Instance type). No code changes needed.

You need: the GitHub account with the AsmanPrep repo. No payment card.

## 1. Database: Neon

1. Go to [neon.com](https://neon.com) → **Sign up** → **Continue with GitHub**.
2. Create a project:
   - Name: `asmanprep`
   - Postgres version: the default
   - Region: **AWS Europe Central 1 (Frankfurt)**, close to Render's server and to Kyrgyzstan.
3. On the project dashboard click **Connect**.
   - Turn **Connection pooling OFF**: Django keeps its own connections, and the pooled address
     can break some database features.
   - Copy the address. It looks like
     `postgresql://neondb_owner:AbC123...@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`

> 🔒 This address contains the database password. Never put it in git, a chat or a screenshot.
> If it leaks: Neon → Roles → reset the password, then paste the new address in Render.

## 2. Server: Render

1. Go to [render.com](https://render.com) → **Get started** → **GitHub**.
2. Click **New +** → **Blueprint**.
3. Pick the **AsmanPrep** repo (if it's not listed, click **Configure account** and allow it).
   Render finds `render.yaml` and shows one service: **asmanprep-api**.
4. It asks for **DATABASE_URL**: paste the Neon address from step 1.
5. Click **Apply** / **Deploy**. The first build takes 3–5 minutes. Watch it under **Logs**:
   you'll see it install packages, create the tables (`migrate`) and load the demo content.
6. When it says **Live**, copy the service address at the top, e.g.
   `https://asmanprep-api.onrender.com` (yours may have extra letters if the name was taken).
7. Check it: open https://asmanprep-api.onrender.com/api/health/ → it should say `"status": "ok"`.
   Then `/api/content/` → a long list of questions and tutors.

## 3. Your admin account

Render's free plan has no command line, so create the admin account **from your own computer**,
connected to the Neon database for one command. In VS Code, open a **new** PowerShell terminal:

```powershell
cd backend
.venv\Scripts\activate
$env:DATABASE_URL = "paste-the-neon-address-here"
python manage.py createsuperuser
```

Answer the questions (username, email, a strong password). Then **close this terminal**
(the trash-can icon), so your next commands use your local database again, not the real one.

Log in at https://asmanprep-api.onrender.com/admin/.

## 4. Website: tell Vercel where the server is

1. [vercel.com](https://vercel.com) → the AsmanPrep project → **Settings** → **Environment Variables**.
2. Add:
   - Key: `VITE_API_URL`
   - Value: `https://asmanprep-api.onrender.com` (exactly this: no `<>`, no `/` at the end)
   - Environments: **Production** only, for now.
3. **Deployments** → the newest one → **⋯** → **Redeploy**. (Vite reads this setting while
   building, so the site has to be built again.)
4. Open https://asman-prep.vercel.app/dev. Under **Content** it should say `server`.
   If it says demo data: the server was probably asleep. Wait a minute and reload.

## 5. Try it

In the online admin, change a tutor's «коротко о себе», wait a minute, reload the website.
You changed the real website without touching code.

## Good to know

- **Deploys:** every push to `main` rebuilds the server. The demo content is only loaded into an
  **empty** database, so your admin edits are never overwritten.
- **Logs:** Render → asmanprep-api → **Logs** shows errors.
- **Vercel preview links** use demo data (VITE_API_URL is set for Production only). To let them
  use the server too: add `VITE_API_URL` for Preview in Vercel, and in Render add the variable
  `DJANGO_CORS_ALLOWED_ORIGIN_REGEXES` = `^https://asman-prep-[a-z0-9-]+\.vercel\.app$`.
- **Backups:** Neon can restore the database to an earlier moment (Neon → Branches → Restore);
  the free plan only keeps a short history, so make your own copy before big changes.
