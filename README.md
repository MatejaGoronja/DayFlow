# DayFlow

DayFlow is a time-management web app that brings a calendar, to-do board, notes, shopping lists and reminders into one place. It was built as a full-stack MVP for the **Internet Technologies** course.

## Features

- **Today**: daily overview with a day timeline, today's tasks, upcoming items and a Pomodoro focus timer
- **Calendar**: month view, events with categories, repeating events (Pro), reminders
- **To-do**: Kanban board (drag and drop), priorities, due dates, reminders
- **Notes**: colored notes with pinning and autosave
- **Shopping**: multiple lists, product catalog, quantities, estimated total
- **Reminders**: in-app bell and toasts, plus browser notifications while the tab is open
- **Settings**: profile, time format, first day of the week, currency, theme (light, dark, system), password change, account deletion
- **Admin panel**: user list, role changes, user deletion
- **Roles**: `user`, `pro` and `admin` with different permissions

## Roles and permissions

| | user | pro | admin |
|---|---|---|---|
| Active tasks | up to 50 | unlimited | unlimited |
| Notes | up to 20 | unlimited | unlimited |
| Shopping lists | up to 3 | unlimited | unlimited |
| Repeating events | no | yes | yes |
| Admin panel | no | no | yes |

Upgrading to Pro in Settings is a demo: no payment is taken.

## Tech stack

- **Next.js** (App Router) and **React** with **TypeScript**
- **Tailwind CSS**
- **PostgreSQL** (Neon) with **Prisma** ORM
- Authentication: JWT in an httpOnly cookie (`jose`), passwords hashed with `bcryptjs`
- Route protection with `proxy.ts`
- **Docker** and **Docker Compose** for running the app together with a local PostgreSQL database

## Running with Docker

The quickest way to run DayFlow. It starts the app together with its own PostgreSQL database, so no Neon account or `.env` file is needed.

### Requirements

- Docker Desktop (running)
- Port 3000 free

### Run

```bash
git clone https://github.com/elab-development/seminarski-rad-20230443.git
cd seminarski-rad-20230443
docker compose up --build
```

On start, the database is created, the migrations are applied and the test users are seeded. The first build takes a few minutes. When the log shows that Next.js is ready, open http://localhost:3000.

Test accounts (password for all of them is `Test1234`):

| Email | Role |
|---|---|
| user@test.com | user |
| pro@test.com | pro |
| admin@test.com | admin |

Stop the app with `Ctrl+C` and `docker compose down`. To also delete the database and start from scratch, run `docker compose down -v`.

The app is meant to be opened at `http://localhost:3000`. The session cookie is marked `secure` in production mode, so signing in will not work if you open it through another address over plain HTTP.

## Running without Docker

### Requirements

- Node.js 20 or newer
- A PostgreSQL database (for example a free project on [Neon](https://neon.tech))

### Setup

```bash
git clone https://github.com/elab-development/seminarski-rad-20230443.git
cd seminarski-rad-20230443
npm install
```

Create a `.env` file based on `.env.example`:

```
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
AUTH_SECRET="a-long-random-string"
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Create the tables and seed the roles and test users:

```bash
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open http://localhost:3000.

## Project structure

```
app/                 pages and API routes (App Router)
  api/               REST API: auth, tasks, events, notes, lists, products, settings, account, admin
  dashboard/         protected pages
  admin/             admin panel
components/          UI components (landing, dashboard, admin, ui)
lib/                 Prisma client, authentication helpers, serializers
prisma/              schema, migrations and seed
proxy.ts             route protection
Dockerfile           image for the application
docker-compose.yml   app and PostgreSQL services
```

## API overview

All routes return JSON, with errors in the form `{ "error": "message" }`.

| Area | Routes |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Tasks | `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id` |
| Events | `GET/POST /api/events`, `PATCH/DELETE /api/events/:id` |
| Notes | `GET/POST /api/notes`, `PATCH/DELETE /api/notes/:id` |
| Shopping | `/api/products`, `/api/lists`, `/api/lists/:id/entries`, `/api/entries/:id` |
| Settings and account | `GET/PATCH /api/settings`, `PATCH/DELETE /api/account`, `PATCH /api/account/password`, `POST /api/account/upgrade` |
| Admin | `GET /api/admin/users`, `PATCH/DELETE /api/admin/users/:id` |

Every data route checks the session and only returns the signed-in user's own data. Admin routes return `403` for other roles.

## Data model

`Role`, `User`, `UserSettings`, `Task`, `CalendarEvent`, `Note`, `Product`, `ShoppingList`, `ShoppingEntry`. Deleting a user removes all of their data (cascade).

## Screenshots

![Today](public/dashboard_today5.png)

## Author

Mateja Goronja