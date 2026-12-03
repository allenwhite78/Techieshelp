# Techies Help: notes for Claude

- **Building or changing a tool?** Follow [APP_PRINCIPLES.md](APP_PRINCIPLES.md) and finish with its Definition of Done checklist.
- **What to build next?** [ROADMAP.md](ROADMAP.md), generated from `src/seed/roadmap.ts` (`npm run roadmap`).
- **How the site works, deploy, admin:** [README.md](README.md).
- Stack: Next.js 16 App Router + Payload CMS 3 + Postgres. Tools are client components in `src/apps/`, registered in `src/apps/registry.tsx` and `src/apps/options.ts`; page content comes from the CMS.
- After schema changes: `npm run generate:types`, then `npm run payload migrate:create <name>`.
- Don't reintroduce references to the old blog's traffic or years outside the "Techies Help is back" article.
