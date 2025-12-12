# Accountè Dashboard

Modern React + Vite starter configured with Tailwind CSS and Firebase.

## Getting Started

1. Install dependencies:
	```bash
	npm install
	```
2. Copy `.env.local` if needed and adjust values for any other environments.
3. Run the dev server:
	```bash
	npm run dev
	```

## Environment Variables

Credentials live in `.env.local` and are consumed via the `VITE_FIREBASE_*` variables inside `src/utils/firebase.js`.

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...
```

## Firebase CLI Deployment

Run these commands when you are ready to configure and deploy with Firebase Hosting:

```
npm install -g firebase-tools
firebase login
firebase init
firebase deploy
```