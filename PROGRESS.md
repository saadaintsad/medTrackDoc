# Progress

Last updated: 28 Dec 2026

## Phases
| # | Phase | Status |
|---|---|---|
| 1 | Setup | Done |
| 2 | Database | Done |
| 3 | Login | Done, waiting for the owner's test |
| 4 | Find patient | Done, waiting for the owner's test |
| 5 | Write and save a prescription | Next |
| 6 | API | Not started |
| 7 | Finish (phone check, full test, deploy) | Not started |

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
- Prescription ID and issuing date are not shown yet: showing an ID uses up a number.
- On a phone the top bar has no doctor's name, as in the design.
- A phone may be `01` and any 9 digits, the same as the database rule.
- If the patient has a different phone or email, the error shows only the patient ID, not the
  saved value.
- If the login ends during a search, a message with a link is shown instead of jumping to the
  log in page, so Phase 5 will not lose a half-written prescription.
- Changing the phone or email also clears the typed name, gender and age.

## Known problems
- Log out deletes the cookie from that browser only. A copy stolen earlier would work until its
  12 hours end. Fixing that needs a sessions table.
- There is no limit on wrong password tries.
- The demo passwords are easy to guess and can be read in the repo. Use made-up patients only.
- Each run of `npm run check:db` uses up some ID numbers, so real IDs have gaps.
- `npm install` warns that ESLint 9 is no longer supported. It still works, and it is
  only used while developing. Move to 10 when the lint plugins support it.
- There is no browser tab icon yet, so the browser logs a harmless 404 for `favicon.ico`.
- The build needs internet, because it downloads the font from Google.

## Next step
The owner tests Phase 4 and decides when to commit it. Then Phase 5 (Write and save a
prescription). Plan it first and wait for approval.

For Phase 5: the server must check that the prescription ID sent back is the one it
reserved, and saving a prescription with its medicines needs one all-or-nothing function.
The patient is in `result` and `details` in `patient-section.tsx`. When saving, the server must
run `searchPatient` again, because browser data can be changed and another doctor may have added
the same patient. It must also check name, gender and age, which Phase 4 does not check.
