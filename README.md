<div align="center">

# FollowTrain (v1)

**Coordinate group social media following: one link, everyone joins the train, everyone follows everyone.**

![React](https://img.shields.io/badge/-React-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/-Vite-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/-Tailwind-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/-Express-000000?logo=express&logoColor=white)
![License](https://img.shields.io/badge/license-AGPLv3%20%2B%20Commercial-00D4C8.svg)

</div>

> **Archived (December 2026).** Superseded by [followtrain-v2](https://github.com/TheBooleanJulian/followtrain-v2)
> ([followtrain.thebooleanjulian.dev](https://followtrain.thebooleanjulian.dev)). This repository is read-only.
> **Demo:** [followtrain-v1.thebooleanjulian.dev](https://followtrain-v1.thebooleanjulian.dev). It runs the original UI with
> no backend, and trains are stored in your browser only.

---

## What it does

A host creates a "train" for one platform (Instagram, TikTok, Twitter, LinkedIn, Facebook or Telegram) and shares its link.
Everyone who opens the link adds their username, and the train page lists all participants, so a group can follow each
other in one pass. Trains expired after seven days.

## Screenshots

| Create a train | Share the link |
|---|---|
| ![Create a train](docs/screenshots/01-create.png) | ![Share link](docs/screenshots/02-share.png) |
| **Join from the link** | **Joined** |
| ![Join a train](docs/screenshots/03-join.png) | ![Joined confirmation](docs/screenshots/04-joined.png) |

![Train participants](docs/screenshots/05-train.png)

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS 3, lucide-react |
| Backend | Node 18+, Express, `pg` (PostgreSQL, JSONB participants), helmet, express-rate-limit |
| Hosting (while live) | Zeabur: frontend and backend as separate services |

## Run it

Demo mode (no backend; what the archive site serves):

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in frontend/dist
```

With the API (needs a PostgreSQL database):

```bash
cd backend
npm install
DATABASE_URL=postgres://... npm start          # http://localhost:3001, creates the trains table on start

cd ../frontend
VITE_API_URL=/api npm run dev                  # Vite proxies /api to localhost:3001
```

`frontend/src/api.js` decides the mode: with `VITE_API_URL` set it calls the Express API, otherwise it serves the same three
routes (`POST /trains`, `GET /trains/:id`, `POST /trains/:id/join`) from `localStorage`.

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Liveness check |
| `GET` | `/api/stats` | Active trains and participants per platform |
| `POST` | `/api/trains` | Create a train `{ name, platform, hostUsername }` |
| `GET` | `/api/trains/:id` | Fetch an unexpired train |
| `POST` | `/api/trains/:id/join` | Add `{ username }` to a train |
| `GET` | `/api/profile/:platform/:username` | Stub profile lookup (never wired to the real platform APIs) |

## Project structure

```
followtrain/
|-- backend/
|   |-- server.js          # Express API + table bootstrap
|   `-- package.json
|-- frontend/
|   |-- src/App.jsx        # the whole UI (create / share / join / joined / train views)
|   |-- src/api.js         # API client with localStorage demo mode
|   |-- index.html, vite.config.js, tailwind.config.js
|   `-- package.json
|-- docs/                  # Zeabur deployment and database notes, screenshots
`-- wrangler.jsonc         # Cloudflare Workers static assets for the archive demo
```

## Repair notes (December 2026)

Before archiving, the repository was restored to a working state:

- Every source file had been saved as UTF-16 by a PowerShell script that also stripped double quotes, backticks and
  `$variables`. That broke `package.json`, all JSX attributes, the template literals (API URLs, profile links, share URLs)
  and the SQL placeholders. All of it was converted back to UTF-8 and repaired.
- Empty placeholder files (Redis client, cache, Caddyfile, nginx config, workflow, several docs) were removed.
- The Create React App setup was replaced with Vite, and Tailwind got the config it never had, so the styles now build.
- The backend parsed JSONB columns with `JSON.parse`, which throws because `pg` already returns objects. It now accepts both.
- A `localStorage` demo mode lets the archived site run without a backend.

## Changelog

- **2026-12-22**: Repaired the corrupted sources, moved the frontend to Vite, added demo mode, screenshots and the archive site. Archived.
- **2026-09-22**: Switched to dual AGPLv3 + commercial licensing.
- **2025-12**: Initial MVP: Express API on PostgreSQL, React frontend, Zeabur deployment.

## License

This project is dual licensed.

- Community Edition: [GNU Affero General Public License v3 (AGPLv3)](LICENSE). Free to use, modify, and self-host. If you distribute a modified version or run it as a network service, you must make the corresponding source available.
- Commercial License: for organisations that want to embed, modify, or distribute this software without AGPLv3's obligations. See [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md).

---

<div align="center">
<sub>Built by <a href="https://github.com/TheBooleanJulian">@TheBooleanJulian</a></sub>
</div>
