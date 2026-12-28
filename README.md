# MedTrack doctor website (NHN simulator)

A website where a doctor logs in, finds a patient by phone number or email, and writes a prescription.
The MedTrack patient app can then read that prescription through an API.

> **This is a student project.** It simulates NHN for a presentation. It is **not connected to the real
> NHN**, and it must never be used for real patients. The doctors, the hospital and all patients are
> made up.

## What it does
- Three demo doctors can log in and log out.
- A patient is found by phone or email. A new patient is created with the first prescription.
- A prescription has medicines (dose pattern such as 1 + 0 + 1), advice and a follow-up date.
- A saved prescription is read-only.
- An API gives all prescriptions of one patient, from every doctor.

## Stack
| Part | Used for |
|---|---|
| Next.js (App Router) and TypeScript | Pages, server code and the API |
| Tailwind CSS | Design |
| Supabase (PostgreSQL) | Database |
| Vercel | Hosting ([docs/deploy.md](docs/deploy.md)) |

## Run it on your PC
You need Node.js 24 and a free Supabase project.

1. In the Supabase SQL Editor, run [docs/schema.sql](docs/schema.sql) once, then
   [docs/schema-phase-5.sql](docs/schema-phase-5.sql).
2. Copy `.env.example` to `.env.local` and fill in the values. Never put `.env.local` in git.

   | Setting | What it is |
   |---|---|
   | `SUPABASE_URL` | The address of your Supabase project |
   | `SUPABASE_SECRET_KEY` | The secret key of your Supabase project |
   | `SUPABASE_PUBLISHABLE_KEY` | The public key. Only `npm run check:db` uses it |
   | `SESSION_SECRET` | A long random text that signs the login cookie |
   | `PRESCRIPTION_API_KEY` | A long random text that the MedTrack backend must send |

   To make a random text, run this twice and use a different result for each:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
3. Install the packages and start the site:

   ```
   npm install
   npm run dev
   ```
4. Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run lint` | Checks the code for mistakes |
| `npm run build` | Checks that the real build works (needs internet for the font) |
| `npm run check:db` | Checks the database, then deletes its own test data |

## Demo logins
| Username | Password | Doctor |
|---|---|---|
| `doc-001` | `d0001` | Dr. Farhana Kabir, Medicine |
| `doc-002` | `d0002` | Dr. Tanvir Hasan, Cardiology |
| `doc-003` | `d0003` | Dr. Nusrat Alam, Orthopaedics |

## How it connects to the MedTrack app
The app is a separate project.

```
Doctor website  ->  database  ->  API  ->  MedTrack backend  ->  MedTrack app
```

1. The patient types a phone number or email in the app and confirms it with a one-time code.
2. The MedTrack backend calls `GET /api/prescriptions?phone=...` or `?email=...` with a secret key.
3. The backend sends the prescriptions to the app.

The key belongs on the backend, never inside the app. The full guide is [docs/api.md](docs/api.md).

## Known limits
- The demo passwords are public and easy to guess. Anyone who has them and the site's address can log
  in and write prescriptions. Use made-up patients only.
- There is no limit on wrong passwords or on API requests.
- Log out removes the login from that browser only. A stolen login cookie works until its 12 hours end.
- A saved prescription can't be changed or deleted on the website.
- Prescription numbers can have gaps, because opening the form already reserves a number.
- The API has the phone or email in its address, so server logs can show it.
- The API gives at most the newest 1000 prescriptions of one patient.

## More documents
- [docs/project-plan.md](docs/project-plan.md): plan, database and API format
- [docs/design.pdf](docs/design.pdf): the screens
- [docs/deploy.md](docs/deploy.md): put it on Vercel
- [docs/test-checklist.md](docs/test-checklist.md): test it by hand, and clear the test data
- [PROGRESS.md](PROGRESS.md): what is done, decisions and known problems
