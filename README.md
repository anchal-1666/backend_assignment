# OnlineTest Pro — Backend (Express + MongoDB)

REST API for the **Mini Online Test App (MERN)** providing JWT authentication, role-based access control, admin MCQ management, and a tamper-resistant timed test engine.

## Tech Stack
- **Node.js** & **Express.js**
- **MongoDB** & **Mongoose**
- **bcryptjs** (password hashing)
- **jsonwebtoken** (JWT authentication)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` from `.env.example`:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/mini_online_test
   JWT_SECRET=replace_with_a_strong_random_secret_key
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   TEST_DURATION_MINUTES=10
   QUESTIONS_PER_TEST=10
   ```
   *(For multiple allowed frontend origins in production, separate URLs with commas in `CLIENT_URL`.)*

3. Seed demo users and 15 sample MCQs (idempotent):
   ```bash
   npm run seed
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```
   Health check: `GET http://localhost:5000/api/health`

## Demo Login Credentials (Seeded)

| Role    | Email                 | Password      |
| ------- | --------------------- | ------------- |
| Student | `student@example.com` | `Student@123` |
| Admin   | `admin@example.com`   | `Admin@123`   |

## API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/signup` — Register a new student account
- `POST /api/auth/login` — Login with email & password
- `GET /api/auth/me` — Get authenticated user profile

### Admin Questions (`/api/admin/questions`, requires `admin` role)
- `GET /api/admin/questions` — List all questions
- `POST /api/admin/questions` — Create a new MCQ
- `PUT /api/admin/questions/:id` — Update an MCQ
- `DELETE /api/admin/questions/:id` — Delete an MCQ

### Tests & History (`/api/tests`, requires auth)
- `GET /api/tests/active` — Check/resume active attempt or auto-finalize expired attempt
- `POST /api/tests/start` — Start a 10-question, 10-minute test (or resume active one)
- `GET /api/tests/:attemptId` — Fetch in-progress attempt (`correctOptionIndex` omitted)
- `PUT /api/tests/:attemptId/answer` — Save answer for a question
- `POST /api/tests/:attemptId/submit` — Grade & submit test (atomic single-submit guard)
- `GET /api/tests/:attemptId/result` — Get graded score, right/wrong breakdown & answers
- `GET /api/tests/history` — List past submitted attempts

## Deploying to Render

1. Create a **MongoDB Atlas** cluster and copy the connection string (`MONGODB_URI`).
2. Create a new **Web Service** on Render connected to this backend repository:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Add environment variables (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` pointing to your deployed Vercel/Netlify frontend URL, `NODE_ENV=production`).
4. Run `npm run seed` once via Render Shell (or locally pointing `MONGODB_URI` to Atlas) to seed the demo accounts and questions.
