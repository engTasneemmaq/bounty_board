# Bounty Board Frontend

[![CI](https://github.com/engTasneemmaq/bounty_board/actions/workflows/ci.yml/badge.svg)](https://github.com/engTasneemmaq/bounty_board/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel)](https://bounty-board-tasnim.vercel.app/)

React web application for the Bounty Board milestone and contributor platform. Integrated with [bounty_board_backend](https://github.com/engTasneemmaq/bounty_board_backend) (NestJS + PostgreSQL + JWT) via `src/services/api.js`, with automatic client-side persistence fallback when deployed standalone on Vercel.

**Live demo:** [bounty-board-tasnim.vercel.app](https://bounty-board-tasnim.vercel.app/)

## Main screens and features

- **Authentication & onboarding:** Registration, email verification, password reset, JWT session handling (`AuthContext`), protected routes (`ProtectedRoute`), and profile setup guard (`AccountSetupGuard`).
- **Bounty discovery & dashboards:** Landing page, filterable bounty exploration, contributor dashboard, assigned bounties view, milestone submission/review flows, and public/user profile pages with CV and image uploads.
- **Admin management:** Dedicated admin login and moderation views (`AdminBountiesContext`) for managing bounties, teams, and contributor accounts.
- **Dual-mode backend integration (`src/services/api.js`):** Targets real NestJS endpoints (`/auth/*`, `/bounties`, `/bounties/:id/apply`, `/profile/*`, `/metrics/landing-stats`) when `REACT_APP_API_URL` is configured, and falls back gracefully to `localStorage` preview mode when running standalone.

## Project structure

```text
src/
├── components/   # Landing, auth, account info, and dashboard views
├── context/      # Auth, Dashboard, Profile, and AdminBounties state
├── pages/        # Route-level pages (Landing, Dashboard, Profile, Admin)
├── services/     # NestJS API client (api.js) and Jest unit tests
├── shared/       # Reusable buttons, cards, modals, inputs, markdown editor, uploads
├── styles/       # Design tokens, admin layout, and toast styles
└── utils/        # Confirmation and toast helpers
```

## Local setup

```bash
git clone https://github.com/engTasneemmaq/bounty_board.git
cd bounty_board
cp .env.example .env
npm install --legacy-peer-deps
npm start
```

Set `REACT_APP_API_URL=http://localhost:3000` in `.env` while running [bounty_board_backend](https://github.com/engTasneemmaq/bounty_board_backend) locally (or via Docker Compose), or leave it unset to run standalone interactive mode.

## Build and tests

```bash
npm test -- --watchAll=false src/services/api.test.js
CI=false npm run build
```
