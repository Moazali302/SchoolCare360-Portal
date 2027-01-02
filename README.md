# SchoolCare360

### A role-based school management portal built for the education community

SchoolCare360 is an Angular web application for managing school operations through purpose-built portals. The current frontend brings authentication, school administration, and platform-level management together in a responsive, modular interface, backed by configurable API endpoints.

> **Project status:** Active development. School-admin and super-admin workflows are under development; teacher and parent dashboards are currently placeholders.

---

## At a glance

| | |
|---|---|
| **Application** | Role-based school management frontend |
| **Framework** | Angular 21 |
| **Language** | TypeScript |
| **UI** | Angular Material, Tailwind CSS, AG Grid |
| **API** | REST API, configured through Angular environments |

## Portal experience

- **Authentication** — Login, registration, OTP verification, and password recovery flows.
- **School administration** — Dashboard, teacher directory, and teacher creation.
- **Platform administration** — School directory and details, school creation, subscriptions, announcements, complaints, demo requests, analytics, and dashboard.
- **Teacher and parent areas** — Role-protected dashboard routes are present; their dashboards are not yet implemented.

Authenticated routes use role-aware guards. The application also centralizes API concerns such as authentication, token refresh, loading indicators, and error handling through HTTP interceptors.

## Built with

- **Angular 21** — Standalone components, feature-based routing, and lazy-loaded route groups.
- **TypeScript** — Typed application models and services.
- **Angular Material** and **Tailwind CSS** — UI components and utility-first styling.
- **AG Grid** — Data-grid capabilities.
- **RxJS** — Asynchronous data and API workflows.
- **ngx-toastr** — Application notifications.

## Getting started

### Prerequisites

- Node.js compatible with Angular 21 (Node.js 20.19 or later is recommended)
- npm 10 or later
- Access to a SchoolCare360 API for workflows that load server data

### Install and run

```bash
git clone https://github.com/Moazali302/Taleem-Hub_portal.git
cd Taleem-Hub_portal
npm install
npm start
```

Open [http://localhost:4200](http://localhost:4200) in your browser.

### API configuration

The default development API URL in `src/environments/environment.ts` is `http://localhost:3000/v1`. To run the frontend against the deployed API, use `npm run start:remote`; this uses `src/environments/environment.remote.ts` (`https://taleem-hub-api.onrender.com/v1`). Production builds use `src/environments/environment.prod.ts`.

The backend must allow the frontend's origin through CORS. Environment files are included in browser builds, so do not put credentials, private tokens, or other secrets in them.

## Available scripts

| Command | Description |
|---|---|
| `npm start` | Start the Angular development server |
| `npm run start:remote` | Start the frontend using the deployed API |
| `npm run build` | Create a production build |
| `npm test` | Run the configured unit tests |
| `npm run watch` | Rebuild on changes using the development configuration |

## Project structure

```text
src/
├── app/
│   ├── core/          # Authentication, guards, interceptors, models, and services
│   ├── features/      # Auth, admin, super-admin, teacher, and parent features
│   └── shared/        # Reusable layouts and UI components
├── environments/      # Development and production API configuration
├── main.ts            # Application bootstrap
└── styles.css         # Global styles
```

## Deployment

`.github/workflows/frontend-pipeline.yml` builds and tests every push and pull request of `Development` and `main`. A push to `Development` that passes is then deployed to the development environment on Vercel, and the run only succeeds once the portal serves the new version. `main` is only checked: production gets its own hosting and deploy job later.

Set up once:

1. GitHub → Settings → Environments → `development`: limit it to the branch `Development` and add the secrets `VERCEL_TOKEN` (Vercel → Account Settings → Tokens), `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (both in `.vercel/project.json` after `npx vercel link`).
2. GitHub → Settings → Secrets and variables → Actions → Variables: `PORTAL_URL`, the address of the portal.
3. Vercel → Project → Settings → Git: disconnect the repository, so that a push is not deployed a second time without the checks.
4. Add the GitHub variable `DEPLOY_ENABLED` = `true`. Nothing is deployed by the pipeline before that.

Deploy the API first when a release needs both. Undo a bad release with Vercel → Deployments → Instant Rollback.

## Development notes

- Feature routes are organized by portal and loaded through Angular routing.
- Access to admin, teacher, parent, and super-admin route groups is protected by authentication and role guards.
- The frontend expects a compatible API for server-backed data. This repository contains the Angular client; it does not include the backend service.
- Production builds use environment replacement and configured bundle/style budgets.

## License

No license is currently included in this repository. Please contact the project owner for usage and distribution permissions.

---

<p align="center"><strong>SchoolCare360</strong> · Building better tools for school communities</p>
