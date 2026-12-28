# MedTrack doctor website

A website where a doctor logs in and writes a prescription. It acts as a dummy
NHN server (NHN simulator) for a student project. The MedTrack patient app is in
a separate repo and will read prescriptions from this site's API.

## Stack
Next.js (App Router), TypeScript, Tailwind CSS, ESLint.
Later phases add Supabase (database) and Vercel (hosting).

## Run and check
- `npm install`: install packages (first time only)
- `npm run dev`: start the site at http://localhost:3000
- `npm run lint`: check the code for mistakes
- `npm run build`: check that the real build works (needs internet for the font)
- `npm run check:db`: check the database (needs `.env.local`)

## Where things are
- `app/`: pages. Colours and font are set in `app/globals.css` and `app/layout.tsx`.
- `lib/supabase.ts`: the only file that connects to the database (server only)
- `lib/signature.ts`: signs the login cookie and the reserved prescription ID (server only)
- `lib/session.ts`: the login cookie. Protected pages and actions call `getLoggedInDoctor()` first.
- `app/actions.ts`: log in and log out (server only)
- `lib/patient-input.ts`: cleans a typed phone or email
- `lib/patients.ts`: finds a patient by phone or email (server only)
- `lib/prescription-input.ts`: checks everything typed in the form, with all limits
- `lib/prescriptions.ts`: reserves, saves and reads prescriptions (server only)
- `lib/api-key.ts`: checks the key sent to the API (server only)
- `lib/dates.ts`: today in Dhaka and dates like 25 Dec 2026
- `app/prescriptions/new/`: the Write a prescription page. `prescription-form.tsx` holds everything
  typed, `actions.ts` finds the patient and saves, and each section has its own file.
- `app/prescriptions/[id]/`: the read-only saved prescription
- `app/icon.svg`: the browser tab icon
- `app/api/prescriptions/route.ts`: the API for the MedTrack backend
- `app/unsaved-work.ts`: the warning before leaving with something not saved
- `scripts/check-database.mjs`: the database check
- `docs/schema.sql`: all tables, rules, security and the three doctors
- `docs/schema-phase-5.sql`: the function that saves a whole prescription. Run it after `schema.sql`.
- `docs/api.md`: how the MedTrack backend uses the API
- `docs/deploy.md`: how to put the website on Vercel
- `docs/test-checklist.md`: tests by hand, and the SQL that clears all test data
- `docs/project-plan.md`: plan, database and API format
- `docs/design.pdf`: PC and phone screens
- `README.md`: what the project is and how to run it
- `PROGRESS.md`: what is done and what is next

## Rules
- At the start of each session read `PROGRESS.md` and `docs/project-plan.md`.
- Do only the phase I ask for. Plan first and wait for my approval.
- Keep code simple and readable. I am a student and must explain it in a presentation.
- Follow the design in `docs/design.pdf`.
- Before writing Next.js code, read the relevant guide for our installed version in `node_modules/next/dist/docs/`.
- Never put secrets in code or git. Never show secret keys to the browser.
- Use made-up patients only.
- Ask me before adding a package that is not in the approved plan, or changing `docs/project-plan.md`.
- Do not commit or push unless I ask.
