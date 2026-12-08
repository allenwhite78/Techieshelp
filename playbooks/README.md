# Patch Tuesday install playbooks

Curated "How to install" text for each product family on the Patch Tuesday pages. These files are written by
people and reviewed by Chalks; the pipeline never edits them. The page fills in the data (KB, build, restart,
prerequisites, Catalog link, verification snippet) around them.

- One file per family id from `src/patch-tuesday/types.ts` (`windows.md` covers Windows 11, Windows Server and
  Windows 10).
- Supported Markdown: `###` headings, paragraphs, `-` bullets, `**bold**`, `` `code` ``, fenced code blocks and
  `[links](https://…)`. Nothing else.
- Every claim links to Microsoft's documentation. Keep it general: no advice for a particular month.
- After editing, run `npm run playbooks` to regenerate `src/patch-tuesday/playbooks.generated.ts`
  (a test fails if you forget).
