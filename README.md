<!--
README for Shree — Personal Life Manager
Generated/maintained by project owner
-->

# Shree — Personal Life Manager

![version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![license](https://img.shields.io/badge/license-MIT-green.svg)
![vite](https://img.shields.io/badge/bundler-vite-orange.svg)

One-line: Shree is an AI-assisted personal life manager (expenses, tasks, wardrobe, planning) built as a PWA with React, TypeScript, Firebase and Google Gemini.

--

Table of Contents
-----------------

- [Demo](#demo)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Install](#install)
  - [Environment variables](#environment-variables)
- [Development](#development)
- [Build & Deployment](#build--deployment)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)
- [Acknowledgements](#acknowledgements)

Demo
----

Production demo: https://shree-e88a1.web.app (if available)

If you want a demo link removed or updated, tell me the correct URL.

Features
--------

- Expense & income tracking
- Account management and analysis
- Task & planner with AI assistance
- Wardrobe management with image captioning and outfit suggestions
- Charts and visualizations (Recharts)
- Offline-capable PWA (service worker + manifest)

Tech Stack
----------

- React 19 + TypeScript
- Vite
- Firebase (Auth, Firestore, Hosting)
- Google Gemini via `@google/genai` (AI features)
- Recharts

Getting started
---------------

Prerequisites

- Node.js (18+ recommended)
- npm (or yarn/pnpm)
- Firebase CLI (for deploys)

Install

```powershell
npm install
```

Environment variables
---------------------

Create a `.env` (or `.env.local`) in the project root. Do not commit this file.

Required (Firebase):

```
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Optional (AI):

```
VITE_GEMINI_API_KEY=your_google_genai_api_key
```

Notes
- The app accesses these values via `import.meta.env.VITE_*` (see `services/firebase.ts` and `services/geminiService.ts`).
- AI features will warn and degrade gracefully when `VITE_GEMINI_API_KEY` is missing.

Development
-----------

Start the dev server with hot reload:

```powershell
npm run dev
```

Open the URL printed by Vite (typically http://localhost:5173).

Build & deployment
------------------

Build for production:

```powershell
npm run build
```

Preview the production build locally:

```powershell
npm run preview
```

Deploy to Firebase (after configuring Firebase project and CLI):

```powershell
npm run deploy
```

Alternative hosts: Netlify and Vercel are supported via their standard static-site flows; `netlify.toml` exists for Netlify configuration.

Project structure
-----------------

Top-level important files and folders:

```
.
├── App.tsx
├── index.tsx
├── components/         # React UI components and pages
├── services/           # firebase.ts, geminiService.ts, storageService.ts
├── public/             # icons, manifest, service worker
└── package.json
```

Contributing
------------

Contributions are very welcome. A suggested workflow:

1. Fork the repository
2. Create a branch: `git checkout -b feat-<name>`
3. Make changes and add tests where applicable
4. Commit and push
5. Open a Pull Request with a clear description

If you'd like, I can scaffold a `CONTRIBUTING.md`, GitHub Actions CI for lint/build, and a `CODE_OF_CONDUCT.md`.

License
-------

This project is licensed under the MIT License — see `package.json`.

Acknowledgements
---------------

- Built with React, Vite, Firebase, and Google Gemini
- Icons and assets: located under `public/`

Troubleshooting
---------------

- Firebase connection issues: verify `.env` values and Firebase Console settings.
- AI errors: check `console` logs from `services/geminiService.ts` for API errors and quota/permission issues.

Contact / Support
-----------------

If you want the README edited (add screenshots, badges, a shorter marketing blurb, or change the demo URL), tell me what to include and I will update it.

---

Updated README — polished for GitHub. If you'd like a short README for the public repo (one-page quickstart) or additional badges (build/test/coverage), tell me which services you use and I will add them.

