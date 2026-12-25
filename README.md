# Bounty Board Frontend

[![CI](https://github.com/engTasneemmaq/bounty_board/actions/workflows/ci.yml/badge.svg)](https://github.com/engTasneemmaq/bounty_board/actions/workflows/ci.yml)

React web application for the Bounty Board milestone and contributor platform. Built to pair with [bounty_board_backend](https://github.com/engTasneemmaq/bounty_board_backend), covering contributor onboarding, bounty discovery, role applications, milestone tracking, and admin review workflows.

## Main screens and features

- **Authentication & onboarding:** Registration, email verification, password reset, protected routes (`ProtectedRoute`), and profile setup guard (`AccountSetupGuard`).
- **Bounty discovery & dashboards:** Landing page, filterable bounty exploration, contributor dashboard, assigned bounties view, and public/user profile pages with CV and image upload.
- **Admin management:** Dedicated admin login and moderation views (`AdminBountiesContext`) for managing bounties and contributor accounts.
- **UI stack:** React 19, React Router v7, Ant Design, Tailwind CSS, React Hook Form, Lucide icons, and toast notifications.

## Project structure

```text
src/
├── components/   # Landing, auth, account info, and dashboard views
├── context/      # Auth, Dashboard, Profile, and AdminBounties state
├── pages/        # Route-level pages (Landing, Dashboard, Profile, Admin)
├── shared/       # Reusable buttons, cards, modals, inputs, markdown editor, uploads
├── styles/       # Design tokens, admin layout, and toast styles
└── utils/        # Confirmation and toast helpers
```

## Local setup

```bash
git clone https://github.com/engTasneemmaq/bounty_board.git
cd bounty_board
npm install --legacy-peer-deps
npm start
```

The dev server starts on `http://localhost:3000`. Make sure [bounty_board_backend](https://github.com/engTasneemmaq/bounty_board_backend) is running locally (or via Docker Compose) for live API calls.

## Build and tests

```bash
npm run build
npm test -- --watchAll=false
```
