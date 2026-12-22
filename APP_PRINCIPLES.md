# Techies Help: application principles

> The rules every tool on techieshelp.com is built to. Read this before starting a tool, and check the **Definition of Done** at the end before marking a tool Live.
> Related: [ROADMAP.md](ROADMAP.md) (what to build) · [README.md](README.md) (how the site works).

Our users are IT professionals, often mid-ticket, mid-outage or mid-deployment, and trained to distrust random web tools. Every principle below serves one of three things: **trust**, **speed**, **consistency**.

---

## 1. Privacy & security (the trust layer)

**1.1 Client-side by default.** Every calculation, parser and generator runs in the browser. Tool inputs are never sent to our server or any third party.

**1.2 Exceptions are explicit, opt-in and labelled.** A few roadmap tools may offer a server-side extra, such as the optional AI explainer in the Windows Error Code Translator. Such a feature:
- is off until the user clicks it, and says what will be sent;
- sends only the minimum needed (an error code, never a full log);
- is marked in the admin as **Processing → Uses a server / AI service**, which changes the tool's trust badge.

**1.3 The trust badge.** Every tool header shows the execution badge (`components/TrustBadge.tsx`). For browser-only tools it reads 🔒 *Runs in your browser. Your data never leaves this device.* It's driven by the tool's *Processing* setting, so it can't drift from the truth.

**1.4 Analytics and servers never see inputs.** GA4 may record page views and anonymous usage events (`app_use` with an action name like `export_csv`, `load_sample`). Never put typed or pasted values, file names, IPs, hostnames or results into event parameters or logs. Tool pages report only their path to GA4 (`src/lib/gtag.ts`), so shared settings in a link never reach analytics. Environment details (IPs, ranges, hostnames, domains, user names, paths) may appear in a URL only in the fragment, which browsers never send to the server (5.4).

**1.5 Sensitive input never leaves the page.** Logs, headers, certificates, tokens, keys, configs, documents and recordings live in page state only: never in the URL (not even the fragment), `localStorage` or analytics. Settings that describe the user’s own environment, such as their terms, allow lists or domains, may be remembered in this browser with `useLocalDraft`, with a visible “Forget” button. Secrets never are. URL sharing (5.4) is only for non-sensitive calculators.

**1.6 No bloat, no unvetted dependencies.** No CDN scripts inside tools. A third-party library needs a strong reason, a pinned version, and a review of its size and maintenance. Prefer the platform: `crypto.subtle`, `Intl`, `TextEncoder` and so on.

**1.7 Secure by construction.** Treat all input as untrusted text: render it with React text nodes, never `dangerouslySetInnerHTML`. Parsers must fail safely on hostile or huge input. Cap input size and keep heavy work off the main thread (Web Worker) so a 50 MB log can't freeze the tab.

---

## 2. Interface & visual system

**2.1 One suite, one design system.** All tools use the shared tokens and components in `src/app/(frontend)/styles.css`. Don't add tool-specific colours, fonts or one-off components when a shared one exists. If a tool needs something new, add it to the shared system.

| Purpose | Use |
|---|---|
| Background / cards | `--bg`, `--surface`, `--surface-2`, `--line` |
| Text | `--text`, `--text-2`, `--muted` |
| Accent | the tool's category accent (`data-accent`), never hard-coded hex |
| Inputs & controls | `.field`, `.tool input`, `.seg`, `.btn`, `.icon-btn` |
| Results | `table.result`, `.codeblock`, `.usage-bar` |

**2.2 Dark mode first, light mode supported.** Dark is the default because engineers live in dark terminals. A light theme is available from the header toggle (remembered in `localStorage`). Tools must only use tokens, so they work in both themes automatically. Output panels and code blocks stay dark in both themes, like a terminal.

**2.3 Monospace for data, sans for UI.** Geist Sans for labels, buttons and explanations. Geist Mono (`.mono`) for **all** code, IP addresses, CIDRs, logs, commands, hashes, keys and outputs.

**2.4 The three-zone layout.** Every tool page follows the same structure, which the app page template already provides:

1. **Header zone:** name, one-sentence description, category and tag chips, status, trust badge. *(From the CMS: name, tagline, categories, tags, processing.)*
2. **Workspace zone:** inputs and live outputs. At most two columns on desktop, one stacked column under 760px. *(Your tool component.)*
3. **Reference & context zone:** the “In short” summary, what it does, how to use it, the guide (how it works and common pitfalls), and FAQs. *(From the CMS: summary, features, how-to, guide, FAQs. Required for SEO and AI citations.)*
   Follow `claude/seo-schema-standard.md` in the Project for SEO, structured data and AI optimisation.

**2.5 Zero layout shift.** Nothing moves while someone is typing. Ad slots reserve their height up front (fixed per slot size). Results areas keep a stable minimum height and never push inputs around. Validation messages take their space even when empty. Target CLS < 0.05.

---

## 3. Interaction & UX (speed & ergonomics)

**3.1 Instant live output.** Results update as the user types or toggles. Only genuinely heavy operations (hashing large files, parsing big logs) get a *Run* button, and those show progress.

**3.2 One-click copy, optional download.** Every output has a prominent **Copy** button with instant feedback (*Copied ✓*). Configs and reports also offer **Download** (`.txt`, `.json`, `.md`, `.csv`, `.tf` as appropriate). Use the kit's `OutputBox`.

**3.3 Try a sample.** Every tool has a **Load sample** button that fills realistic example input, so a first-time visitor sees the tool working in one click. Samples must be obviously fictional (RFC 5737 / RFC 1918 addresses, `example.com`, `contoso`).

**3.4 Clear and inline validation.** A one-click **Clear** button. Errors appear inline, next to the field, in plain English that says how to fix it (*"Invalid CIDR: the mask must be between /0 and /32"*). Never fail silently, and never show a stack trace.

**3.5 Keyboard-first.** Logical tab order, a real `<label>` for every input, visible focus, Enter/Escape where expected, and **Ctrl/⌘ + Enter** to run where there's a Run button. All controls are reachable and usable without a mouse; touch targets are at least 44px.

**3.6 Accessible by default.** WCAG 2.2 AA contrast, `aria-live="polite"` on result regions, `aria-invalid` on bad fields, no information conveyed by colour alone, and respect for `prefers-reduced-motion`.

**3.7 Mobile works.** Every tool is usable on a phone: stacked layout, horizontal scroll for wide tables, no hover-only features.

---

## 4. Decision tools (architecture & planning calculators)

Applies to the HA/DR Planner, Service Selector, Compliance Mapper, M365 Licence Comparison, TCO and VMware Exit tools, and any tool that *recommends* rather than *calculates*.

**4.1 Show the why.** Never output a bare recommendation. Every result states its reasoning in one or two sentences tied to the user's inputs (*"Recommended because an RPO under 15 minutes rules out daily backups"*).

**4.2 Transparent trade-offs.** Show pros, cons and relative **cost** ($ / $$ / $$$) and **complexity** (Low / Med / High) for every option shown, including the ones not recommended.

**4.3 Show assumptions and sources.** List the assumptions behind any figure (prices, ratios, limits) with a "last checked" date and a link to the vendor's official source. Prices and licensing change, so every pricing tool must say when its data was last verified. In code: export `LAST_CHECKED` and `SOURCES` (label and https URL) from the tool's logic or data file, and render `<SourceLinks sources={SOURCES} />` from `./kit` next to the date. `src/apps/sources.test.ts` fails a dated tool with no sources. If the tool implements a published standard, also export `STANDARDS` and add a line to `src/apps/standards-index.ts`: the "About this tool" panel shows it. PR titles that touch a tool appear in that panel as its recent changes, so write them for readers.

**4.4 Clear sponsor separation.** Tool logic is never influenced by sponsorship: results are identical with or without a sponsor. Any sponsored suggestion in a results panel sits outside the results, in its own bordered box with an unmistakable **Sponsored** label, and links use `rel="sponsored"`.

**4.5 Don't overclaim.** Decision tools give guidance, not guarantees. Include a short line saying the result is a starting point to validate against your own requirements.

---

## 5. Code & maintainability

**5.1 One tool, one self-contained file.** Each tool is a single client component in `src/apps/<ToolName>.tsx`, with its logic in plain TypeScript functions (pure, testable, no framework code) at the top of the file or in a sibling `<ToolName>.logic.ts`. It uses only React, the shared styles and shared helpers. No new build steps, no state libraries, no CSS frameworks.
*Alternative for a tool built elsewhere (for example a single HTML file made in Claude):* host it and register it as an **Embedded** app. It must still follow every principle here and use the site's colours and fonts.

> This adapts the "vanilla JS single file" rule to our stack: tools stay small and dependency-free like single files, while sharing the site's layout, SEO, ads and analytics automatically.

**5.2 Register, don't wire.** Add the component to `src/apps/registry.tsx` and its key to `src/apps/options.ts`. All page content (summary, features, how-to, guide, FAQs, categories, tags, SEO) lives in the CMS, never hard-coded in the tool.

**5.3 Pure logic, tested.** Calculation and parsing functions are pure (input in, result out) and covered by unit tests with edge cases (empty input, maximum sizes, malformed input, boundary values like /0, /31, /32).

**5.4 URL state sharing (where safe).** Non-sensitive tools share an exact calculation as a link with `useUrlState`, in a short, versioned format:
- **Generic calculators** (RAID, SLA, cron, chmod, TCO) use the query string (`?v=1&level=6&disks=8`). It is server-rendered, so a shared link shows the result immediately.
- **Tools whose inputs describe an environment** (CIDR planner, overlap checker, firewall, LDAP, ACL, DNS and email records) pass `'hash'` and use the fragment (`#v=1&cidr=10.0.0.0/16`). It never reaches the server or analytics (1.4). Old `?query` links still load and are rewritten.

Never do this for sensitive inputs (1.5).

**5.5 Consistent events.** Use `track()` from `src/lib/track.ts` with the standard events only: `app_use` with `action` set to one of `load_sample`, `copy`, `download`, `export_<format>`, `share_link`, `run`, or a tool-specific *name* (never a value).

**5.6 Performance budget.** A tool's own JavaScript is at most 50 KB gzipped (lazy-loaded by the registry). Interactive within 1s on a mid-range phone. Anything heavy goes in a Web Worker.

**5.7 Available to AI assistants (MCP).** Every tool whose logic is pure (5.3) is also offered to AI assistants through the Techies Help MCP server (`src/mcp/tools.ts`, published as `@techieshelp.com/mcp`). Add an entry that calls the same `.logic.ts` functions: a snake_case name, a description written for an AI agent, a zod input schema and a plain-text result, plus a test case in `src/mcp/tools.test.ts`, then run `npm run mcp:readme`. The tool page then shows "Use this tool from your AI assistant" automatically. A tool that can't work this way (it needs a browser feature, runs an AI model in the browser, or looks things up on the internet) goes in `MCP_EXCLUDED` in `src/mcp/coverage.ts` with the reason. CI fails if a live tool is in neither list.

---

## Definition of Done (checklist for every tool)

Copy this into the pull request for each tool.

**Trust**
- [ ] Runs entirely in the browser, *or* any server use is opt-in, minimal and labelled (1.1–1.2)
- [ ] *Processing* set correctly in the admin; trust badge is accurate (1.3)
- [ ] No inputs in analytics, query strings or logs; sensitive inputs in page state only (1.4–1.5)
- [ ] No new third-party dependencies, or each one justified and pinned (1.6)
- [ ] Handles hostile, huge and malformed input without freezing or crashing (1.7)

**Interface**
- [ ] Uses only shared tokens and components; works in dark (and light, once shipped) (2.1–2.2)
- [ ] All data, code and outputs in monospace (2.3)
- [ ] Three zones complete: header, workspace, and reference content in the CMS (2.4)
- [ ] No layout shift while typing; ad slots don't move content (2.5)

**Interaction**
- [ ] Live output, or a Run button with progress for heavy work (3.1)
- [ ] Copy on every output, plus Download where useful (3.2)
- [ ] *Load sample* with fictional data (3.3)
- [ ] *Clear* button and plain-English inline validation (3.4)
- [ ] Keyboard-only usable, labelled inputs, Ctrl/⌘+Enter where relevant (3.5)
- [ ] Passes an accessibility check (contrast, aria-live, focus) (3.6)
- [ ] Usable on a 360px-wide phone (3.7)

**Decision tools only**
- [ ] Every recommendation explains why (4.1)
- [ ] Pros, cons, cost and complexity shown for every option (4.2)
- [ ] Assumptions and sources listed with a "last checked" date and `SOURCES` links (4.3)
- [ ] Sponsored content outside results, labelled, `rel="sponsored"` (4.4)

**Code**
- [ ] Single component in `src/apps/`, registered, with content in the CMS (5.1–5.2)
- [ ] Pure logic with unit tests for edge cases (5.3)
- [ ] Share links with `useUrlState` for non-sensitive tools, `'hash'` mode if inputs describe an environment (5.4)
- [ ] Only standard `track()` events (5.5)
- [ ] Within the performance budget (5.6)
- [ ] Added to the MCP server with a test case and the README regenerated, or listed in `MCP_EXCLUDED` with a reason (5.7)

**Publish**
- [ ] CMS entry complete: summary, features, how-to, guide, at least 3 FAQs, categories, tags, auto-link phrases, SEO
- [ ] Status set to **Live** (or Beta); `src/seed/roadmap.ts` updated and `npm run roadmap` run
- [ ] At least one related article linked or planned

**SEO and AI** (`claude/seo-schema-standard.md`)
- [ ] "In short" summary answers what the tool does in 2–3 sentences, starting with the action
- [ ] 3–6 FAQs phrased as real questions, each answered in the first sentence
- [ ] Current official product names (e.g. Microsoft Entra ID) with the old name once in brackets where people still search for it
- [ ] Guide headings have stable anchors; tables used for lists of values
- [ ] Markdown twin and `llms.txt` entry present (automatic, but check)
- [ ] Passes the SEO/AI audit (`npx tsx scripts/seo-audit/run.ts`, run in CI by the SEO guard) with no hard-rule failures

---

## The tool kit (`src/apps/kit`)

Use these instead of building your own, and every principle above comes for free:

| Need | Use |
|---|---|
| Load sample / Clear / Copy link bar | `<ToolBar tool onSample onClear share>` |
| Output with Copy + Download | `<OutputBox tool label value filename>` |
| Labelled input with inline error (no layout shift) | `<Field label hint error>{(id) => <input id={id} />}</Field>` |
| Radio group / checkbox | `<Segmented>` / `<Check>` |
| Shareable URL state (non-sensitive tools only) | `const [state, set, reset] = useUrlState(SAMPLE, query)`, or `useUrlState(SAMPLE, query, '1', 'hash')` for environment details |
| Settings remembered in this browser | `const [state, set, forget] = useLocalDraft(TOOL, initial)` |
| Ctrl/⌘+Enter | `useRunShortcut(run)` |
| Live output on large input | `useDebounced(value)` |
| GA4 event (never values) | `track('app_use', { app, action })` |

Every tool receives `{ query }` (the page's URL parameters) so a shared link renders the same result on the server.

## Site-level backlog

- [x] **Light theme + toggle** (2.2)
- [x] **Trust badge component** (1.3)
- [x] **Reserved ad-slot heights** (2.5) for AdSense units; direct ads are server-rendered and don't shift
- [x] **Shared tool kit** (3.2–3.4, 5.4)
- [x] **Unit tests** (5.3): `npm test` runs Vitest on `src/**/*.test.ts` and `scripts/**/*.test.ts`
- [x] **CIDR planner brought up to standard**: Load sample, Clear, Download, URL sharing, single-subnet / wildcard-mask mode
- [ ] Move heavy parsing into Web Workers once a tool needs it (1.7, 5.6). The Log Sanitizer currently switches to on-demand processing above 300 KB instead.
