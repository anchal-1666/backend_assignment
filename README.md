# OnlineTest Pro — Backend (Node.js, Express.js, MongoDB)

REST API for the **Mini Online Test App (MERN)**. Handles secure authentication, role-based admin question management, server-authoritative 10-minute test timers, grading, and attempt history.

- **Frontend Repository:** https://github.com/anchal-1666/ui_assignment

---

## Demo Login Credentials

Seeded automatically by running `npm run seed`:

| Role    | Email                 | Password      |
| ------- | --------------------- | ------------- |
| Student | `student@example.com` | `Student@123` |
| Admin   | `admin@example.com`   | `Admin@123`   |

---

## Tech Stack

- **Runtime & Framework:** Node.js (`>= 18`), Express.js
- **Database:** MongoDB & Mongoose
- **Security:** `bcryptjs` (salted password hashing), `jsonwebtoken` (JWT auth), CORS allowlist

---

## Setup Steps (Local Development)

### Prerequisites
- Node.js `>= 18`
- Local MongoDB (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** connection string

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/anchal-1666/backend_assignment.git
cd backend_assignment
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:

**PowerShell:**
```powershell
Copy-Item .env.example .env
```
**macOS / Linux / Git Bash:**
```bash
cp .env.example .env
```

Update `.env` with your values:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/mini_online_test
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
TEST_DURATION_MINUTES=10
QUESTIONS_PER_TEST=10
```
*(Tip: `CLIENT_URL` accepts comma-separated URLs in production, e.g. `http://localhost:5173,https://your-app.vercel.app`.)*

### 3. Seed Demo Users & Questions
Run the idempotent seed script (creates the demo student, demo admin, and 15 sample MCQs):
```bash
npm run seed
```

### 4. Start the Server
```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```
Verify health check: `GET http://localhost:5000/api/health`

---



