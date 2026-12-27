# Progress

Last updated: 27 Dec 2026

## Phases
| # | Phase | Status |
|---|---|---|
| 1 | Setup | Done |
| 2 | Database | Next |
| 3 | Login | Not started |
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

## Known problems
- `npm install` warns that ESLint 9 is no longer supported. It still works, and it is
  only used while developing. Move to 10 when the lint plugins support it.
- There is no browser tab icon yet, so the browser logs a harmless 404 for `favicon.ico`.
- The build needs internet, because it downloads the font from Google.

## Next step
Phase 2 (Database): Supabase tables, security and the three doctors. Plan it first and
wait for approval. Nothing has been committed yet; the owner decides when.
