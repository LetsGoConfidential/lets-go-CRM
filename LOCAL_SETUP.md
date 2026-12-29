# Let?s Go. Digitals ? Next.js and Supabase

Follow [Vercel setup](VERCEL_SETUP.md) for local development, authentication, data recovery and deployment. The instructions below describe the previous Sites runtime and no longer apply to the current npm commands.

---

# Let’s Go. Digitals Workspace — Local Windows Setup

Run the full workspace on your Windows PC with **Founder** access. This does **not** change or deploy the live production site.

## Requirements

- Windows 10/11
- [Node.js 22.13+](https://nodejs.org/) (includes npm)
- This project folder (already downloaded)

## Fastest start (recommended)

1. Open the project folder: `LetsGo-v25`
2. Double-click **`Start-Workspace.bat`**
3. Wait until the browser opens
4. You should land in the workspace as Founder (`letsgoconfidential@gmail.com`)

Keep the black command window open while you use the app. Close it to stop the server.

## Alternative: command line

```bat
cd /d "E:\01 Let's Go. Digitals (OS System)\LetsGo25-Full\LetsGo-v25"
npm install
npm run local
```

`npm run local` will:

- initialize the local Cloudflare D1 database
- apply drizzle migrations
- import a LiveDB backup **only if** the local DB is empty
- start the development server on `http://127.0.0.1:5173`
- open Founder mock sign-in in your browser

Database-only setup (no server):

```bat
npm run local:db
```

## Local Founder sign-in

Local preview uses the existing Sites mock ChatGPT sign-in flow and grants the local Founder identity only on **loopback** (`127.0.0.1` / `localhost`). The local preview automatically resumes this development-only identity after a refresh so the Cloudflare Vite worker can serve protected modules reliably.

| Setting | Value |
| --- | --- |
| Account | `letsgoconfidential@gmail.com` |
| Role | Founder (matches production primary email) |
| Sign-in URL | `http://127.0.0.1:5173/signin-with-chatgpt?return_to=/` |

Production authentication is unchanged. Mock Founder identity is not available on non-loopback hosts or in production builds.

## Local database & LiveDB backup

- Local D1 state lives in **`.wrangler/state`** (gitignored) and survives restarts.
- Migrations live in **`drizzle/`**.
- If a zip named `LetsGo-LiveDB-*.zip` is found next to the project (or under `local-data/`), and the local DB has **no rows yet**, it is validated and imported.
- Existing local data is **never** overwritten by an import.

Optional: put a fresh backup here and re-import only after wiping local state:

```text
local-data\LetsGo-LiveDB-YYYY-MM-DD.zip
```

To reset local data intentionally (destructive):

```bat
rmdir /s /q .wrangler\state
del /q .sites-runtime\local-db-ready.json
npm run local:db
```

## Useful URLs after start

- Workspace: `http://127.0.0.1:5173/`
- Auto Founder sign-in: `http://127.0.0.1:5173/signin-with-chatgpt?return_to=/`

## Modules available with Founder access

Main Dashboard, Sales & CRM, Operations, Projects & Tasks, Content Calendar, Finance & Invoices, HR & Employees, Reports & KPI, Agency Chat, Settings, Founder Panel.

## Safety notes

- Do not commit `.wrangler/`, `.sites-runtime/`, `.env*`, LiveDB zips, or `local-data/`.
- Do not put production secrets into this checkout.
- Do not run deploy/publish commands unless you intentionally mean to update the live site.
- Uploaded R2 media from production is separate and may be missing offline.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Access needed` | Open the sign-in URL above on `127.0.0.1` (not another machine’s IP), then restart with `npm run local`. The local Founder identity is automatic; an old `seedy@sites.test` session is not used. |
| Node not found | Install Node.js 22+, reopen the terminal / double-click the bat again. |
| Port 5173 busy | Close the other server, or set `LETSGO_PORT=5174` before `npm run local`. |
| Empty CRM / invoices | Place `LetsGo-LiveDB-*.zip` beside the project, reset local DB (see above), run `npm run local:db`. |
| Dependencies missing | Run `npm install` in this folder. |
