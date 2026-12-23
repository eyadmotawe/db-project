# Order Processing System

Full-stack Node.js (Express + MySQL) and React (Vite) starter project.

## Structure

- `client/` — React frontend (Vite, ES Modules)
- `server/` — Node.js + Express backend (ES Modules, `mysql2`)
- `db/` — SQL scripts (`schema.sql`, `triggers.sql`, `seed.sql`)

## Getting Started

1. **Install dependencies** (from the repository root):
   ```bash
   npm install
   ```

2. **Start MySQL (Docker or Podman)** — automatically runs `db/schema.sql`, `db/triggers.sql`, and `db/seed.sql` on first boot:
   ```bash
   docker compose up -d
   # or: podman compose up -d
   ```

3. **Configure environment variables**:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Update `server/.env` if you use custom MySQL credentials.

4. **Run in development** (in two terminals):
   ```bash
   npm run dev:server
   npm run dev:client
   ```

   - Backend API: `http://localhost:5000/api` (`GET /api/health`, `GET /api/health/db`)
   - Frontend app: `http://localhost:5173`
