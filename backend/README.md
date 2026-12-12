# AsmanPrep backend (Python + Django)

The server for AsmanPrep: database, logins, admin panel and, later, the Telegram bot.

## First-time setup

You need **Python 3.12 or newer** ([python.org](https://www.python.org/downloads/)).
On Windows, tick **"Add python.exe to PATH"** in the installer.

Open a terminal in the `backend` folder, then:

**1. Create a virtual environment** (a private box for this project's Python libraries):

```bash
python -m venv .venv
```

**2. Turn it on.** Do this every time you open a new terminal:

```bash
# macOS / Linux
source .venv/bin/activate
# Windows
.venv\Scripts\activate
```

You'll see `(.venv)` at the start of the line.

**3. Install the libraries:**

```bash
pip install -r requirements-dev.txt
```

**4. Create the database** (a file called `db.sqlite3` on your computer):

```bash
python manage.py migrate
```

**5. Create your admin account:**

```bash
python manage.py createsuperuser
```

**6. Fill it with the demo content** (the same questions, tutors, groups and packages as the website):

```bash
python manage.py load_demo_data
```

Safe to run again: it updates what's there and never makes duplicates.

## Every day

```bash
python manage.py runserver
```

- Admin panel: http://localhost:8000/admin/
- Health check: http://localhost:8000/api/health/ (should say `"status": "ok"`)
- Website content: http://localhost:8000/api/content/ (questions, tutors, groups, packages as JSON)
- Accounts: http://localhost:8000/api/auth/me/ (who is logged in; sign-up, login and logout are under /api/auth/)
- Results: `POST /api/results/` saves a finished test; http://localhost:8000/api/progress/ shows yours (log in first)

## Useful commands

| Command                           | What it does                                     |
| --------------------------------- | ------------------------------------------------ |
| `python manage.py runserver`      | Start the server                                 |
| `python manage.py makemigrations` | After you change `models.py`: prepare the change |
| `python manage.py migrate`        | Apply database changes                           |
| `python manage.py load_demo_data` | Load the website's demo content into the database |
| `python manage.py test`           | Run the tests                                    |
| `python manage.py check`          | Look for setup problems                          |
| `ruff check .`                    | Find code problems (like ESLint)                 |
| `ruff format .`                   | Tidy code formatting (like Prettier)             |

## Folders

| Folder       | What's inside                                                    |
| ------------ | ---------------------------------------------------------------- |
| `asmanprep/` | Settings (`settings.py`) and the list of addresses (`urls.py`)   |
| `accounts/`  | Users: students, parents, tutors (`models.py`), their admin page |
| `core/`      | Small shared pieces, like the `/api/health/` check               |
| `catalog/`   | Questions, topics, tutors, study groups, packages; demo data      |
| `progress/`  | Saved test results; `scoring.py` counts the score on the server  |

Each Django "app" folder has the same files:
`models.py` (database tables), `views.py` (what the server answers),
`admin.py` (admin page), `tests.py` (tests), `migrations/` (database history, made by Django).
