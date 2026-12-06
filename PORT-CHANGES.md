# Port change inventory

Original ZIP retained unchanged. All original application CSS, brand assets, templates, inspection checklists and main `app/page.tsx` are byte-for-byte unchanged. Two client modules have upload-transport-only edits.

## Modified original files
- `.gitignore`
- `README.md`
- `app/api/backup/route.ts`
- `app/api/batch-labels/route.ts`
- `app/api/data/route.ts`
- `app/api/evidence/route.ts`
- `app/api/package/route.ts`
- `app/api/readiness/route.ts`
- `app/api/report-archive/route.ts`
- `app/api/report-export/route.ts`
- `app/chatgpt-auth.ts`
- `components/quality-workspace.tsx`
- `lib/access.ts`
- `lib/device-store.ts`
- `lib/record-store.ts`
- `lib/saved-report.ts`
- `lib/turnover-server.ts`
- `package.json`
- `public/qaqc-worker.js`
- `tsconfig.json`

## Added files
- `.env.example`
- `README-CHATGPT-SITES.md`
- `app/api/auth/login/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/upload-chunk/route.ts`
- `app/login/page.tsx`
- `lib/stream-response.ts`
- `lib/supabase-auth.ts`
- `lib/supabase-server.ts`
- `lib/upload-server.ts`
- `lib/upload-transport.ts`
- `proxy.ts`
- `scripts/check-vercel-adapters.cjs`
- `supabase/migrations/001_qaqc.sql`
- `vercel.json`

## Removed files
None.

Unchanged original files: 235.
