<<<<<<< HEAD
# Smart Study Planner

Full-stack Smart Study Planner with:
- React frontend (Vite)
- Node.js + Express backend
- MongoDB database (Mongoose)

## Features
- Secure authentication:
  - Register
  - Login
  - JWT protected APIs
- Built-in automation:
  - Auto-generate weekly tasks from subjects
  - Quick 45-minute session logging
- Subject management
- Study task management with priority, due date, estimated hours
- Study session logging
- Auto weekly plan generation based on available study hours
- Full website sections: Dashboard, Subjects, Tasks, Sessions, Planner
- Delete support for subjects, tasks, and sessions
- Dashboard analytics:
  - Pending workload
  - Total study hours completed
  - Completion percentage

## Project Structure
```text
smart-study-planner/
  client/   # React frontend
  server/   # Express API + MongoDB
```

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Start MongoDB (pick one):

- Option A (recommended, zero-install): Docker

```bash
docker compose up -d
```

- Option B: Local MongoDB service (already installed on your machine)

3. Run app from root:
```bash
npm run dev
```

4. Open frontend:
- `http://localhost:5173`

Backend base URL:
- `http://localhost:5000/api`

## Local MongoDB (Zero Config)
- Backend default local MongoDB URI:
  - `mongodb://127.0.0.1:27017/smart-study-planner`
- Agar tumhare system par local MongoDB service running hai, to app bina `.env` ke direct chal jayega.
- Optional: agar custom DB use karni ho to `server/.env` me `MONGO_URI` set kar sakte ho.

## If you used Docker MongoDB
- DB already runs on `mongodb://127.0.0.1:27017/smart-study-planner`
- Stop it anytime:

```bash
docker compose down
```

## Auth Notes
- `JWT_SECRET` optional hai, but production ke liye `server/.env` me set karo.
- Saara data user-specific hai. Har user ko apna private planner milega.

## Minimum Input Mode
- Task create karte time sirf `title + subject` bhi do, baaki fields auto-fill ho jayengi.
- Session me quick button se direct 45-min session add kar sakte ho.
=======
# smart-study-planner
Smart Study Planner is a productivity-focused web application that allows students to schedule study sessions, set goals, track progress, and improve time management using an intuitive interface.
>>>>>>> fb4f455b2abcae90fcc29b04d237e1039d210b8d
