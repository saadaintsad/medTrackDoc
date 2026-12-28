# Progress

Last updated: 28 Dec 2026

## Phases
| # | Phase | Status |
|---|---|---|
| 1 | Setup | Done |
| 2 | Database | Done |
| 3 | Login | Next |
| 4 | Find patient | Not started |
| 5 | Write and save a prescription | Not started |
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

## Known problems
- The demo passwords are easy to guess and can be read in the repo. Use made-up patients only.
- Each run of `npm run check:db` uses up some ID numbers, so real IDs have gaps.
- `npm install` warns that ESLint 9 is no longer supported. It still works, and it is
  only used while developing. Move to 10 when the lint plugins support it.
- There is no browser tab icon yet, so the browser logs a harmless 404 for `favicon.ico`.
- The build needs internet, because it downloads the font from Google.

## Next step
Phase 3 (Login): log in, log out and protected pages. Use `check_doctor_login` through
`getSupabase().rpc(...)`. It needs `SESSION_SECRET`. Plan it first and wait for approval.
Phase 2 is not committed yet; the owner decides when.

For Phase 5: the server must check that the prescription ID sent back is the one it
reserved, and saving a prescription with its medicines needs one all-or-nothing function.
