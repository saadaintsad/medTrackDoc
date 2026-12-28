# Progress

Last updated: 28 Dec 2026

## Phases
| # | Phase | Status |
|---|---|---|
| 1 | Setup | Done |
| 2 | Database | Done |
| 3 | Login | Done, waiting for the owner's test |
| 4 | Find patient | Done, waiting for the owner's test |
| 5 | Write and save a prescription | Done, waiting for the owner's test |
| 6 | API | Done, waiting for the owner's test |
| 7 | Finish (phone check, full test, deploy) | Part 1 done (check and guides). Part 2: the owner deploys |

## What was done
**Phase 1**
- Next.js project with TypeScript, Tailwind CSS, ESLint and the App Router.
- The 12 design colours in `app/globals.css`, IBM Plex Sans in `app/layout.tsx`.
- Placeholder home page in `app/page.tsx`.
- `CLAUDE.md`, `PROGRESS.md`, `.env.example` and `.gitignore`.
- Lint and build pass. The page was checked at 1440px and 390px wide.

**Phase 2**
- `docs/schema.sql`: 5 tables, ID counters, data rules, security, the 3 doctors and the
  login check function. The owner ran it in Supabase on 28 Dec 2026.
- `lib/supabase.ts`: the only file that connects to Supabase. The build fails if browser
  code imports it (tested).
- `scripts/check-database.mjs`: run it with `npm run check:db`. All 48 checks passed on the
  real database, and it deleted its test data. Lint and build pass.
- Packages added: `@supabase/supabase-js` and `server-only`.

**Phase 3**
- `/` is the log in page. `/prescriptions/new` is the protected page: top bar, title and the
  doctor's details. The form comes in Phases 4 and 5.
- `lib/session.ts`: makes, checks and deletes the signed cookie (12 hours).
  `getLoggedInDoctor()` returns the doctor, or null when nobody is logged in.
- `app/actions.ts`: `login` and `logout`, which run only on the server.
- `app/login-form.tsx`, `app/top-bar.tsx` and `app/error.tsx` (shown when a page fails to load).
- Tested in Chrome on the real build: all 3 doctors, wrong logins, database not reachable,
  changed and expired cookies, no login, log out with Back/Forward/Reload, keyboard only and
  double click. Compared with the design at 1440px and 390px. Lint, build and `check:db` pass.
- Packages added: none. The cookie is signed with Node's built-in `node:crypto`.

**Phase 4**
- The Patient section on `/prescriptions/new`: search by phone, email or both. It only reads
  from the database and saves nothing.
- `lib/patient-input.ts`: `cleanPhone` and `cleanEmail`.
- `lib/patients.ts`: `searchPatient(phone, email)` returns new, found, two patients or
  different value. It also reads the age from the latest prescription.
- `app/prescriptions/new/actions.ts`: `findPatient`, the Server Action. It checks the login first.
- `app/prescriptions/new/patient-section.tsx`: boxes, messages and patient details.
- `app/input-style.ts`: the input box style, shared with the log in form.
- Tested in Chrome on the real build with made-up patients, deleted afterwards: phone and email
  formats, every search result, clearing after an edit, no login, ended login, direct requests
  without a cookie, database not reachable, double click, keyboard and Log out then Back.
  Compared with the design at 1440px and 390px; 320, 768 and 1024px also checked. Lint and
  build pass.
- Packages added: none.

**Phase 5**
- `docs/schema-phase-5.sql`: `save_prescription`, one database function that saves the patient,
  prescription, medicines and advice together or not at all. The owner ran it on 28 Dec 2026.
- `/prescriptions/new`: ID and date in the header, medicines, advice, follow-up date and Save.
- `/prescriptions/RX-1001`: the read-only saved page, only for the doctor who wrote it.
- `lib/signature.ts`: the reserved ID is signed together with the doctor's ID, so the server can
  refuse any other ID without a new table.
- `lib/prescription-input.ts`: checks every value on the server.
- Tested in Chrome on the real build with made-up patients, deleted afterwards: saving, wrong values
  sent straight to the server, five saves at once, failures halfway, offline, database not
  reachable, ended login, another doctor, two doctors adding the same patient, leaving warnings
  and keyboard only. Compared with the design at 1440px and 390px; no sideways scrolling from
  320px up. Lint, build and `check:db` pass.
- Packages added: none.

**Phase 6**
- `GET /api/prescriptions?phone=...` or `?email=...`: all prescriptions of one patient from every
  doctor, newest first. It only reads. The guide for the app is `docs/api.md`.
- `app/api/prescriptions/route.ts`: checks the key, then the phone or email, then reads the database.
- `lib/api-key.ts`: compares the key safely. If no key is set, every request is refused.
- `lib/prescriptions.ts`: new `findAllPrescriptions`. `lib/patients.ts`: `findBy` is now called
  `findPatientBy` and the API uses it too.
- Tested on the real build with made-up patients, deleted afterwards: wrong and missing keys, no key
  on the server, wrong input, six prescriptions from three doctors, order, empty values, unknown
  patient, database not reachable, no caching, no access for other websites, the PowerShell example,
  and the form's patient search. Lint, build and `check:db` pass.
- Packages added: none.

**Phase 7, part 1**
- Every page checked in Chrome at 320, 390, 768, 1024 and 1440px against the design, also with very
  long texts. No sideways scrolling. Not yet tested on a real phone.
- Fixed: a dose like 9.5 + 9.5 + 9.5 touched the text beside it on the saved page; the email box was too
  narrow at 768px; the Remove button of an advice line was hard to tap.
- Full test in Chrome with made-up patients, deleted afterwards: wrong login, log in, new patient, save,
  saved page, write another, known patient, save, log out, another doctor, and the API returned
  exactly what was typed. Lint, build and `check:db` pass.
- All code read again: no security problem found that was not already known.
- New: `app/icon.svg`, `README.md`, `docs/deploy.md` and `docs/test-checklist.md`. The SQL that clears
  the test data was tested on a temporary database, not on the real one.
- Packages added: none. `package.json` now says Node.js 24, and Vercel follows it.

## Decisions made
- The package name is `medtrack-doctor-web`, because this folder's name has capital letters.
- `docs/design.pdf.pdf` was renamed to `docs/design.pdf`. Its contents did not change.
- Phones get a white page and PCs a grey one, as in the design. The switch is at 768px wide (`md`).
- TypeScript stays on version 5: the Next.js lint tools do not support version 7.
- ESLint stays on version 9: some lint plugins do not list support for version 10.
- Tailwind is connected with `@tailwindcss/postcss`, as approved. The setup tool now
  uses `@tailwindcss/turbopack` by default, so `postcss.config.mjs` came from the
  tool's own template.
- `CLAUDE.md` is the only rules file. Two settings in `next.config.ts` stop `npm run dev`
  from creating `AGENTS.md`: `agentRules: false` and `experimental.agentUpgrade: false`.
  The second is experimental, so check it again after a Next.js update.
- The names in `.env.example` are a first choice. Later phases can change them.
- The doctors and their demo passwords are hardcoded in `docs/schema.sql`. The database
  stores only hashes.
- Extra columns: `position` keeps medicines and advice in the typed order; `created_at`
  sorts prescriptions from the same day.
- Gender is Male, Female or Other. Strength may be empty. Doses go in half-tablet steps.
- New tables need their own `grant` lines: Supabase no longer gives permissions by itself.
- `SUPABASE_PUBLISHABLE_KEY` is used only by the check script, never by the website.
- The cookie holds only the doctor's id, the end time and the signature. The doctor's details
  are read from the database each time a page opens.
- The login is checked inside each protected page, not in `proxy.ts`. Every new protected page
  and Server Action must call `getLoggedInDoctor()` first.
- After a wrong login the password box is emptied. The design shows dots there.
- Opening or reloading the form uses up one prescription number.
- On a phone the top bar has no doctor's name, as in the design.
- A phone may be `01` and any 9 digits, the same as the database rule.
- If the patient has a different phone or email, the error shows only the patient ID, not the
  saved value.
- If the login ends during a search, a message with a link is shown instead of jumping to the
  log in page, so Phase 5 will not lose a half-written prescription.
- Changing the phone or email hides the name, gender and age. A new patient's typed details come
  back if the next search also says "new patient". They are never put on a known patient.
- Limits: age 0 to 130, dose 0 to 10, days 1 to 365, names 100 letters, strength 50, advice 300,
  follow-up within 2 years, 30 medicines and 20 advice lines.
- If the form is open past midnight, it changes to the new date and the doctor saves again.
- If Save is pressed again after a lost answer, the first save counts. The form says that later
  changes were not saved.
- Enter in a box does not save, because a saved prescription can't be changed.
- Medicines are rows from 1280px wide and cards below that, because a row does not fit.
- "Write another" is a normal link, not Next.js `Link`: the form starts empty with a new ID, and the
  browser can warn when Back is pressed.
- API errors look like `{"error": {"code": "...", "message": "..."}}`. The codes are in `docs/api.md`.
- The API sends no CORS headers, so browsers block other websites.

## Known problems
- The API puts the phone or email in the address, so hosting logs can show it.
- There is no limit on the number of API requests.
- The API gives at most the newest 1000 prescriptions of a patient (the usual Supabase limit).
- When the database can't be reached, the API needs about 7 seconds or more to say so.
- Log out deletes the cookie from that browser only. A copy stolen earlier would work until its
  12 hours end. Fixing that needs a sessions table.
- Some phone browsers, mainly on iPhone, may not warn before closing or reloading the page.
- There is no limit on wrong password tries.
- The demo passwords are easy to guess and can be read in the repo. Use made-up patients only.
- Each run of `npm run check:db` uses up some ID numbers, so real IDs have gaps.
- `npm install` warns that ESLint 9 is no longer supported. It still works, and it is
  only used while developing. Move to 10 when the lint plugins support it.
- An address that does not exist shows the plain 404 page of Next.js, not our design.
- The build needs internet, because it downloads the font from Google.

## Next step
Phase 7, part 2, done by the owner:
1. Commit and push part 1.
2. Follow `docs/deploy.md` to put the website on Vercel.
3. Follow `docs/test-checklist.md` on a PC and a real phone.
4. Put the real address in `docs/api.md`.
5. Before the presentation: check that Supabase is not paused, and clear the test data.
