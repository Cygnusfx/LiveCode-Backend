# PARALLEL — Real-Time Collaborative Editor

A Google-Docs-style collaborative rich text editor built from scratch — real-time
multi-user editing, role-based document sharing, and persistent storage, backed by
CRDTs so edits never conflict or get lost, even offline.

## Features

- **Real-time collaborative editing** — multiple people typing in the same
  document simultaneously, with live cursors and presence indicators
- **Role-based access control** — Owner / Editor / Viewer roles per document,
  enforced at both the REST API and the WebSocket layer
- **Share by invite** — invite multiple people by email at once, change roles,
  remove access, or leave a document you no longer want
- **Persistent storage** — documents survive server restarts; content is saved
  to Postgres, not just held in memory
- **Live permission enforcement** — if your access is revoked or a document is
  deleted while you're actively editing, you're disconnected immediately, not
  just on next refresh
- **Full account system** — email/password auth, password reset, profile
  settings, avatar upload, full account deletion
- **Export to Word (.docx)**
<!-- - **Rate limiting** on sensitive endpoints (invites, exports, document creation) -->

## Tech Stack

| Layer | Technology |
|---|---|
| Editor | [Quill](https://quilljs.com/) (rich text) |
| Real-time sync | [Yjs](https://yjs.dev/) (CRDT) + [y-websocket](https://github.com/yjs/y-websocket) + [y-quill](https://github.com/yjs/y-quill) |
| Frontend | React + TypeScript + Vite + Tailwind CSS |
| Backend | Express + TypeScript (Node.js) |
| Database | PostgreSQL via [Prisma ORM](https://www.prisma.io/) |
| Auth | [Supabase Auth](https://supabase.com/auth) (JWT, verified via JWKS) |
| File storage | Supabase Storage (avatars) |
| WebSockets | `ws` + custom auth-gated connection handler |

## Project Structure

```
client/                  React frontend
  src/
    auth/                Auth context, route guards
    components/           Reusable UI (dialogs, cards, presence stack, etc.)
    lib/                  Supabase client, API client
    pages/                Route-level pages (Dashboard, Editor, Settings, etc.)
    types/                Shared TypeScript types

server/                  Express backend
  prisma/
    schema.prisma         Database schema
  src/
    config/               Env validation, Prisma client, Supabase admin client
    controllers/           Request handlers
    middleware/             Auth, rate limiting, error handling
    routes/                 Express route definitions
    services/               Business logic (documents, users, export)
    ws/                     WebSocket server, auth gating, persistence
    utils/                   Shared helpers (AppError, asyncHandler)
```

## Getting Started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project (for Auth + Storage)
- A PostgreSQL database (Supabase provides one, or use your own)

### 1. Clone and install

```bash
git clone <repo-url>
cd <repo>

cd server && npm install
cd ../client && npm install
```

### 2. Environment variables

**`server/.env`**
```env
PORT=4000
CLIENT_ORIGIN=http://localhost:5173

SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxx
SUPABASE_SECRET_KEY=sb_secret_xxxxxxxxxxxx

DATABASE_URL=postgresql://...?pgbouncer=true      # pooled connection
DIRECT_URL=postgresql://...                          # direct connection (migrations)
```

**`client/.env`**
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxx
VITE_API_BASE_URL=http://localhost:4000
VITE_WS_URL=ws://localhost:4000
```

### 3. Set up the database

```bash
cd server
npx prisma migrate dev
```

### 4. Set up Supabase Storage

Create a public `avatars` bucket with RLS policies restricting uploads to each
user's own folder (`avatars/{user_id}/...`). See `ARCHITECTURE.md` for the
exact policy expressions.

### 5. Run it

```bash
# terminal 1
cd server && npm run dev

# terminal 2
cd client && npm run dev
```

Visit `http://localhost:5173`.

## How It Works

See **`ARCHITECTURE.md`** for a full technical deep-dive — the CRDT sync model,
the WebSocket authentication flow, the persistence layer, and the
role/permission schema.

## License

MIT (or your choice)
