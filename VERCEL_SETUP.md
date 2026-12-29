# Let’s Go. Digitals on Vercel

The application now runs on Next.js and Supabase. The old Vinext, Sites and local SQLite scripts are historical tools. Use the commands below for this checkout. Local development reads and writes the configured Supabase project.

## Environment

Use Node 22.13 or newer and npm ci. Copy .env.example to .env only on a fresh checkout. Keep the existing .env private.

Set these four values locally and in Vercel Production. Use a separate Supabase project for untrusted previews.

- NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are in .env.example.
- SUPABASE_SECRET_KEY comes from [API Keys](https://supabase.com/dashboard/project/xvltznkeymopakppxsjz/settings/api-keys). Use a server secret. Never put it in a NEXT_PUBLIC variable.
- CRON_SECRET is a random value already generated in the local .env. Vercel uses it for scheduled requests. Use a different secret in other environments.

The migration in supabase/migrations is applied to letsgo-digitals-os. New projects require that migration and their own credentials. Only the server can access the private records and workspace-private bucket.

## Access

Create the first user in [Supabase Auth](https://supabase.com/dashboard/project/xvltznkeymopakppxsjz/auth/users) using the verified owner address letsgoconfidential@gmail.com. Choose a private password and confirm the account. Keep email verification enabled. Restrict new accounts to the team. Each employee needs a confirmed account matching their active HR Member email. Existing employee workspace locks remain in place.

Run `npm run dev` to use the workspace. For a production check run `npm run build`, `node tests/production-login.mjs` and `node tests/v505.mjs`. Use `npm start` for the local production server.

## Deployment

Deploy the repository root with the Next.js preset. Clear old dashboard overrides for the redirect directory or Vinext build. Verify /login, founder access, an employee account, file upload and download, and backups before switching users. The old Site and its schedules remain separate. Changes there after the migration are not synchronized.

The five Vercel schedules in vercel.json cover daily briefs, noon routing, weekly backup and an alternate-day Drive check. Reconnect Google Drive in settings using the new origin and callback /drive-connect. Configure DRIVE_APP_ORIGIN, DRIVE_FOLDER_ID and DRIVE_WRAP_KEY for interactive setup. For direct credentials use DRIVE_CLIENT_ID, DRIVE_CLIENT_SECRET, DRIVE_REFRESH_TOKEN and DRIVE_FOLDER_ID. Use ARCHIVE_SIGNING_KEY only for the external signed backup client.

## Remaining backup items

Download Live.json from Backups & Google Drive in the old workspace as owner. Put it outside Git beside the original chat media file named `private-media__abe14e02-5061-4954-ad4f-a9ba209b7da3`. Run `node --env-file=.env scripts/restore-workspace.mjs "path-to-private-folder"`. This restores the missing Agency Chat logo and matching chat attachment when available. It skips existing entries. The old SQLite export lacks the complete logo and file bytes.
