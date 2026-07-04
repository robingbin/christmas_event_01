# Christmas Competition Management System — PRD

## Original Problem Statement
Build a simple, fast, and reliable web app for managing a Tamil church's Christmas cultural competitions (சொத்தவிளை C.S.I. திருச்சபை). Volunteer-friendly, festive Christmas theme, real-time updates via Socket.IO, three roles (Admin / Registration Team / Judge), public TV display, no login required for public display.

## Architecture

- **Backend**: FastAPI (`server.py`) mounted inside a `python-socketio` ASGI wrapper (`app`). Uvicorn serves both HTTP and WebSocket. All REST endpoints under `/api`, Socket.IO under `/api/socketio`.
- **DB**: MongoDB (`motor` async driver). Collections: `users`, `categories`, `registrations`, `settings`. UUID-based `id` field on all documents.
- **Auth**: JWT bearer (24h × 7 days), bcrypt password hashing. Default users seeded on startup.
- **Frontend**: React (JS) + Tailwind + shadcn/ui + Sonner. `react-snowfall` for snow. `@dnd-kit` for drag-drop queue reorder. `socket.io-client` for live updates. Google Fonts: Playfair Display + Outfit + Noto Sans Tamil.
- **Theme**: Deep Evergreen (#0B3B24), Cranberry Red (#9E1B22), Warm Gold (#D4AF37), Cream (#FDFBF7). Dark bokeh public display; light cream admin.

## Personas

- **Public / Audience**: View live competition status on TV/projector (`/`) — no login.
- **Registration Team**: Volunteer at the front desk (`/register-panel`).
- **Judge**: Judge/MC on stage (`/judge`).
- **Admin**: Event organiser (`/admin`) — full control.

## Implemented (2026-02-04)

- [x] Public display with editable Tamil title, NOW / NEXT / Waiting List / Completed sections, bilingual labels, snow, string lights.
- [x] Real-time Socket.IO updates on every state change (all connected devices refresh instantly).
- [x] Login with 3 roles (admin, registration, judge). JWT + bcrypt.
- [x] Registration form (church, category, incharge, mobile) → generates per-category token (KAS-001, KAJ-001, …).
- [x] Judge panel: NOW / NEXT cards + huge Mark Completed button with confirmation.
- [x] Admin: stats cards, registrations table (search, add, edit, delete, complete), drag-drop queue, drag-drop completed reorder, categories CRUD + active toggle, users CRUD + password reset + active toggle, settings (title, logo URL, banner URL), CSV export, reset-event.
- [x] Role-based route guards + backend endpoint role checks.
- [x] `data-testid` attributes on interactive elements.

## Prioritised Backlog

- P1: File upload for logo/banner (currently URL only).
- P1: Persist Socket.IO reconnection UX with a small "Live"/"Reconnecting" indicator.
- P2: Print-friendly registration slip on token success.
- P2: Bulk import registrations via CSV.
- P2: Per-category leaderboard for completed performances.
- P2: Sound notification when a new participant is called on public display.

## Deployment Notes

Deployment target: church's Synology NAS with self-hosted MongoDB. To switch, update `MONGO_URL` in `backend/.env` — no code changes required.
