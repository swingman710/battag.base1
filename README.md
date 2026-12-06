# Battaglia QA/QC v27 — GitHub / Vercel / Supabase port

This is the original v27 Next.js application, adapted for standard Next.js hosting. It is **not** a static HTML export: the original site relies on server routes for inspections, access control, uploads, audit history, PDF generation and backups. Vercel serves the HTML/JS/CSS and executes the existing API routes. The original ChatGPT Sites README is preserved as `README-CHATGPT-SITES.md`; its Cloudflare/Vinext deployment commands are not used on Vercel.

## 1. Create the Supabase backend

1. Create a **new, empty** project in Supabase (choose a company-approved region and plan).
2. Open SQL Editor, paste the entire `supabase/migrations/001_qaqc.sql` file, and run it once. It creates the `records` table, revision/audit and restore functions, and a private `qaqc-private` Storage bucket. It grants access only to the server role; browser users do not get direct table access. Do not run it against an existing production schema without IT review.
3. In Authentication settings enable email/password sign-in, disable public self-registration, and create the approved company users in Authentication > Users. Use secure temporary passwords and company-approved provisioning. Do not use a public sign-up or share accounts. This port does not include password reset or MFA UI; administrators should provision/reset credentials in Supabase. Review company MFA/SSO requirements before rollout.
4. Copy the project URL, legacy `anon` key and legacy `service_role` key from the project's API settings. The latter is privileged. Never commit either key to GitHub or paste it into client code. (The port expects Supabase's legacy JWT keys, not the newer publishable/secret key format.)
5. In Storage, make sure `qaqc-private` is **private** and allows files at least 6 MiB. No anonymous or authenticated Storage policy is required. Temporary chunks use `temporary/`; schedule IT-approved cleanup of abandoned chunks older than 24 hours, using the Storage API (not direct deletion from the storage schema). Never clean up `evidence/` this way.

## 2. Upload the code to GitHub

Extract this ZIP. Create a private repository, then upload the extracted contents (including hidden `.gitignore` and `.env.example`) at the root. Do not upload the ZIP itself. Alternatively, from the extracted folder:

```sh
git init
git add .
git commit -m "Port Battaglia QAQC v27 to Vercel and Supabase"
git branch -M main
git remote add origin https://github.com/YOUR-ORG/YOUR-PRIVATE-REPO.git
git push -u origin main
```

## 3. Deploy through Vercel

Import the private GitHub repository into a new Vercel project. Select the Next.js framework preset, repository root, Node.js 22.x (at least 22.13), and leave output directory at the framework default. `vercel.json` invokes the original lockfile's pnpm version through Corepack; the package manifest pins `pnpm@11.25.0`. If Corepack is unavailable in your build environment, enable it or configure the same pnpm version in Vercel. Do not replace the lockfile or downgrade dependencies merely to make a build pass; investigate first.

Set the following environment variables in Vercel Project Settings > Environment Variables **before deploying**. Apply them to the appropriate preview and production environments; ideally use separate Supabase projects for preview and production.

| Variable | Value |
|---|---|
| `SUPABASE_URL` | `https://YOUR_PROJECT.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase legacy anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase legacy service_role key (server only) |
| `SUPABASE_STORAGE_BUCKET` | `qaqc-private` |
| `QAQC_ADMIN_EMAILS` | Comma-separated approved administrator emails |
| `QAQC_ALLOWED_EMAILS` | Comma-separated other approved company user emails; project roles still apply |
| `QAQC_LEGACY_ACTOR_IDS` | Optional JSON map of lowercase email to original Sites user ID; see migration notes |
| `QAQC_ARCHIVE_URL` | Optional HTTPS URL of the existing approved archive bridge |
| `QAQC_ARCHIVE_TOKEN` | Optional secret for the archive bridge |

No key needs a `NEXT_PUBLIC_` prefix. Use a commercial-appropriate Vercel plan for internal company work. Deploy to preview first. Sign in using the provisioned admin account. Sign out or switch accounts via `/login` (the original app UI is not redesigned).

### Local development

Use Node 22.13+ and Corepack. Copy `.env.example` to `.env.local` and fill in the development Supabase settings (the real file is gitignored). Then run:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
# http://localhost:3000
```

To check a production build, run `corepack pnpm build` then `corepack pnpm start`. Production cookies require HTTPS, so use the HTTPS deployment to test authentication end to end. The original Sites dev mock login no longer grants access.

## 4. Transfer existing records safely (if applicable)

The supplied archive is source code, not a live database or evidence export. The new backend starts empty. Do not point the new app at a live production database until preview is verified. If the original QA/QC site is accessible, export a company backup using its IT readiness/backup screen. On the new site, sign in as admin and use the existing backup preview and restore workflow. Restore refuses conflicting IDs; existing project records are not overwritten. Keep the original backup and original site intact until reconciliation is complete.

Existing records may reference original ChatGPT Sites actor IDs. Supabase users have different IDs. IT should review audit snapshots and draft ownership, and, where needed, set `QAQC_LEGACY_ACTOR_IDS` to a verified one-to-one JSON map, e.g. `{"field@example.com":"original-sites-user-id"}`. Never guess the original IDs or map two accounts to the same actor. The adapter preserves those IDs for ownership/audit checks without rewriting old audit history. Browser-local offline drafts are origin-specific; they do not automatically transfer to the new Vercel URL. Recover/sync them from the old site or export its existing encrypted device recovery files before migration. Previously printed QR labels may point to the old site URL; plan domain cutover or reprint/redirect them as appropriate.

## 5. Acceptance checklist before using company data

- Vercel build succeeds using the locked versions; verify no secrets in the repository or browser bundle.
- Anonymous visitors cannot reach protected pages or APIs; approved users can sign in, session refresh works, and sign-out prevents online API access. Verify unauthorized Supabase users cannot access data; test a non-admin, manager and inspector.
- Create a test project, import assets, complete a draft/inspection and report, review a deficiency and check audit history. Test concurrent changes and confirm the stale write receives a conflict and does not partially commit.
- Test small and 5–6 MiB JPEG/PDF attachments, retrieval, duplicate retry and checksum rejection; inspect the private bucket. Test interrupted chunk transfer and cleanup.
- Download PDF, QR and ZPL/batch labels, working and final turnover packages, and a backup exceeding 4.5 MB. Preview/restore a test backup exceeding 4.5 MB in an empty staging project. Confirm counts and checksums.
- Test mobile field mode, offline device preparation, reconnect/sync, scanner, recovery and switching accounts. Next.js changes the resource graph compared with Vinext; offline preparation requires browser verification.
- Test optional SharePoint/archive bridge if configured. Without the URL/token it remains unconfigured as before.

## Verification status and constraints

This is a **deployment candidate**, not a certified production release. TypeScript/TSX syntax parsing and isolated mocked adapter tests were run. The execution environment could not resolve the npm registry (EAI_AGAIN), so dependencies could not be installed and a real Next.js build, browser visual comparison, live Supabase migration, auth test, and Vercel deployment were not performed. The original D1 integration tests depend on the legacy SQLite harness and do not validate the PostgreSQL port; run the new `node scripts/check-vercel-adapters.cjs` after installing dependencies and complete the acceptance checks above.

Vercel's usual 4.5 MB function body limit is handled for evidence and restore uploads by authenticated 2 MiB chunks written to private temporary storage, then assembled and passed through the original validation. Large ZIP/PDF/evidence and workspace GET responses use streaming. These paths need real Vercel/Supabase acceptance testing; exceptionally large JSON write batches may still hit the platform request limit. Existing 6 MiB evidence / 25 MiB backup and package limits are retained. No live credentials or existing database records were supplied or added. The optional archive service still requires its existing deployment/configuration. Keep the source ZIP as the rollback baseline.

References: https://vercel.com/docs/functions/limitations ; https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions ; https://supabase.com/docs/guides/database/postgres/row-level-security .
