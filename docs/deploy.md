# Put the website on Vercel

Checked against the Vercel docs on 28 Dec 2026. Button names can change a little over time.

## Before you start
- The latest code is on GitHub, in the `main` branch.
- `npm run lint`, `npm run build` and `npm run check:db` pass on your PC.
- Log in to Vercel with **the same GitHub account that owns the repo and makes the commits**. On the
  free Hobby plan, Vercel can block a deployment when the commit was made by somebody else.

## 1. Import the project
1. Open https://vercel.com/new and connect your GitHub account.
2. Choose the `medTrackDoc` repo. If it is not in the list, give Vercel access to it on GitHub.
3. Vercel should recognise Next.js by itself. Do not change the build settings.
4. **Do not press Deploy yet.** Add the settings first.

## 2. Add the settings
Open **Environment Variables** and add these four. The names must be exactly the same. Copy each value
yourself from `.env.local` on your PC.

| Name | Add it to Vercel? |
|---|---|
| `SUPABASE_URL` | Yes |
| `SUPABASE_SECRET_KEY` | Yes |
| `SESSION_SECRET` | Yes |
| `PRESCRIPTION_API_KEY` | Yes |
| `SUPABASE_PUBLISHABLE_KEY` | **No.** Only the check script on your PC uses it |

- If Vercel asks for a type, choose **Secret** (older name: Sensitive). Nobody can read it afterwards.
- Choose the **Production** environment only. Vercel also makes test copies ("previews") of other
  branches. Without these settings, a preview can't reach your database.
- Never put a value in a file, a commit, a screenshot or a chat.
- If you change a setting later, you must **redeploy**. The running site keeps the old value.

## 3. Deploy
Press **Deploy** and wait until it is ready. Vercel then shows the address, like
`https://something.vercel.app`.

**Node.js version: 24.** You don't have to choose it. `package.json` says `"node": "24.x"`, and Vercel
follows that. (Vercel's own default is 26, but this project was built and tested with 24.)

## 4. Choose a near region
Vercel runs new projects in Washington, USA. Every page asks the database, so the website should run
near the database.

1. In Supabase, open the project settings and look at the **region**.
2. In Vercel, open **Settings > Functions > Function Regions** and choose the nearest one. For example
   Singapore is `sin1` and Mumbai is `bom1`.
3. Redeploy: **Deployments**, the `...` menu of the newest one, **Redeploy**.

## 5. Check that it works
Use a made-up patient.

| Do this | You should see |
|---|---|
| Open the address in a private window | The log in page, and the blue M icon on the tab. If Vercel asks you to log in, see "If something is wrong" |
| Log in as `doc-001` | "Write a prescription" with Dr. Farhana Kabir |
| Save a prescription | "Prescription saved" |
| Open `/api/prescriptions` in the browser | An error with `invalid_key`. This is right: a browser sends no key |
| Run the PowerShell example from [api.md](api.md) with the new address and your key | The prescription you just saved |

Then follow [test-checklist.md](test-checklist.md) on a PC and on a real phone.

Last step: in [api.md](api.md), replace `http://localhost:3000` with the real address, and give the
address to the person building the app. Send the key separately and privately.

## Later changes
Every push to `main` puts a new version online by itself. If a new version is broken, open the project
on Vercel, find the **Production Deployment** and choose **Instant Rollback**. The free plan can go back
one version. After a rollback, new pushes do not go online by themselves until you undo the rollback on
the same page.

## If something is wrong
| Problem | What to check |
|---|---|
| The build is blocked because of the commit author | The commit must be made with the GitHub account that is connected to Vercel |
| "Can't reach the database" or "Something went wrong" | Are all settings there, for Production? Did you redeploy? Is the Supabase project paused? |
| The API says `api_key_not_set` | `PRESCRIPTION_API_KEY` is missing. Add it and redeploy |
| Visitors must log in to Vercel | **Settings > Deployment Protection**: choose Standard Protection, which leaves the real address open. Give people the short project address, not the long address of one deployment |
| Any other error | Open **Logs** in the Vercel project. The free plan keeps them for only 1 hour |

## Before the presentation
- Supabase pauses free projects after about 7 days with little activity. Open the Supabase dashboard the
  day before. If the project is paused, press **Resume project** and wait until it is ready.
- Your PC and the Vercel site use the **same database**. A test on one is also visible on the other.
- To start with an empty database, use the SQL in [test-checklist.md](test-checklist.md).

## Sources
[Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) ·
[Environment variables](https://vercel.com/docs/environment-variables) ·
[Regions](https://vercel.com/docs/functions/configuring-functions/region) ·
[Git deployments](https://vercel.com/docs/git) ·
[Deployment protection](https://vercel.com/docs/deployment-protection) ·
[Instant Rollback](https://vercel.com/docs/instant-rollback) ·
[Hobby plan](https://vercel.com/docs/plans/hobby) ·
[Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
