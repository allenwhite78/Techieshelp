/**
 * Starting text for the legal and trust pages (legal pages handoff). Seeded as drafts by `npm run sync:legal`; after
 * that, Chalks edits them in the admin panel (Settings → Legal pages) and sync leaves edited pages alone.
 *
 * Plain-English starting points written by build chat 2, not legal advice. Facts that depend on the live server or
 * on Chalks' choices come from Site settings (generated inserts) or are listed in the PR for him to confirm.
 */
import type { LegalInsert, LegalPageKey } from '../../legal/pages'

export type LegalSection = { heading: string; md?: string; insert?: LegalInsert }
export type LegalSeed = { page: LegalPageKey; title: string; intro: string; summary?: string[]; sections: LegalSection[]; changeLog: { date: string; note: string }[]; reviewNote: string }

const REVIEW = 'Written as a plain-English starting point, not legal advice. Have it professionally reviewed before relying on it, especially before the paid tier or personalised AdSense ads.'
const FIRST = { date: '2026-12-10', note: 'First version.' }

/** The site's contact address (Chalks, 11 Dec 2026). sync:legal puts it in Site settings → contact email only if that's empty. */
export const LEGAL_CONTACT_EMAIL = 'contact@techieshelp.com'

export const LEGAL_SEEDS: LegalSeed[] = [
  {
    page: 'terms',
    title: 'Terms of use',
    intro: 'The rules for using Techies Help, in plain English. By using the site you agree to them.',
    sections: [
      { heading: 'About these terms', md: 'These terms cover techieshelp.com: its tools, setup guides, walkthroughs, articles, templates, cheat sheets and downloads. If you don’t agree with them, please don’t use the site.', insert: 'operator' },
      {
        heading: 'Free tools and content, provided “as is”',
        md: [
          'Everything here is free and provided **as is**, without any warranty that it’s complete, correct or suitable for your situation.',
          '',
          '- It’s **general information, not professional advice** for your environment.',
          '- **Test in a non-production environment first**, especially setup guides, generated configuration, scripts and Patch Tuesday guidance.',
          '- You’re responsible for the changes you make to your own systems, and for checking them against your organisation’s policies.',
        ].join('\n'),
      },
      {
        heading: 'Acceptable use',
        md: [
          '- Only use the lookup tools, collector scripts and analysers on **systems and domains you own or are authorised to manage**.',
          '- Don’t scrape the site or use its tools in bulk or by automation beyond normal personal use.',
          '- Don’t try to break or get around the site’s security.',
          '- Don’t use the site to break the law or to harm others.',
        ].join('\n'),
      },
      {
        heading: 'Your data stays yours',
        md: [
          'Our tools run in your browser. What you type into them, and the files you open in them, aren’t uploaded to us or stored by us. That also means we can’t recover them: keep your own backups.',
          '',
          'Anything you choose to send us, such as feedback or a report about an outdated step, is covered by our [privacy notice](/privacy).',
        ].join('\n'),
      },
      {
        heading: 'Collector scripts',
        md: 'Where a tool offers a script you run yourself to collect information from your own systems, the script is provided as readable source and is read-only by design, but **you run it at your own risk, with your own credentials**. Read it before you run it. Scripts come with no warranty.',
      },
      {
        heading: 'Content licences',
        md: [
          '- **Site content** is © the operator named above unless stated otherwise.',
          '- **Templates** are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You don’t need to keep our footer in documents you make from them. The exception is the [arc42 architecture document](/templates/arc42-architecture-document), which adapts arc42 by Gernot Starke and Peter Hruschka and is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): if you share the template or your changes to it, keep its credit notice and use the same licence.',
          '- **Cheat-sheet PDFs** are free to print and share unaltered, with attribution.',
          '- **Code snippets** in guides and tools are free to use, copy and adapt in your own work, without attribution, at your own risk.',
          '- Third-party trademarks belong to their owners. Techies Help is independent and isn’t endorsed by or affiliated with any vendor. More on the [licences page](/licences).',
        ].join('\n'),
      },
      { heading: 'Sponsored content and ads', md: 'Sponsored content and ads are always labelled as such. They don’t change our tools or guides.' },
      { heading: 'Links to other sites', md: 'We link to vendors’ documentation and other sites so you can check our sources. We aren’t responsible for their content or their privacy practices.' },
      {
        heading: 'Liability',
        md: [
          'Techies Help is a free service. To the extent the law allows, we aren’t liable for any loss arising from your use of the site, including indirect or consequential loss, lost data, lost profits or business interruption.',
          '',
          'Nothing in these terms limits or excludes liability that can’t legally be limited or excluded, such as liability for death or personal injury caused by negligence, or for fraud.',
        ].join('\n'),
      },
      { heading: 'Changes and availability', md: 'We may change, pause or withdraw any tool or content at any time. We may also update these terms; the date at the top shows when they last changed, and the change log at the bottom says what changed.' },
      { heading: 'Law', md: 'These terms are governed by the law of England and Wales, and the courts of England and Wales have jurisdiction.' },
      { heading: 'Contact', insert: 'contact' },
    ],
    changeLog: [FIRST],
    reviewNote: `${REVIEW} Confirm the cheat-sheet licence (suggested: free to print and share unaltered, with attribution).`,
  },
  {
    page: 'privacy',
    title: 'Privacy & cookies',
    intro: 'What happens to your information when you use Techies Help, in plain English.',
    summary: [
      'Most tools run entirely in your browser.',
      'Nothing you type into a tool is sent to us.',
      'Analytics and advertising cookies are only used if you allow them.',
      'There are no accounts, so there’s no profile of you to keep.',
      'Votes and downloads are small anonymous counters.',
    ],
    sections: [
      { heading: 'Who we are and how to contact us', md: 'This notice explains how the site handles personal data under UK data protection law (UK GDPR and the Data Protection Act 2018).', insert: 'operator' },
      {
        heading: 'What runs in your browser and never reaches us',
        md: [
          '- **Tools:** what you type, paste or open in a tool stays in your browser. That includes configuration, logs, pasted command output, email headers and any file you open in a tool.',
          '- **Saved inputs and guide progress:** some tools and setup guides remember what you typed, your values and how far you got, in your browser’s local storage, so it’s there when you come back. Each has a Clear or Forget button.',
          '- **My toolkit and Recently used:** kept in your browser’s local storage. We never see them. You can export My toolkit to move it to another browser.',
          '- **Theme and dismissed announcements:** remembered in your browser.',
        ].join('\n'),
      },
      {
        heading: 'Lookups your browser makes to other services',
        md: [
          'Some tools look things up for you, but only when you click. Your browser contacts the service directly and sends it the name or address you’re looking up; **we don’t see the lookup**.',
          '',
          '- **DNS lookups** go to [Cloudflare](https://developers.cloudflare.com/1.1.1.1/privacy/public-dns-resolver/) or [Google Public DNS](https://developers.google.com/speed/public-dns/privacy), whichever you choose.',
          '- **Domain and IP registration lookups** go to [IANA](https://www.iana.org/help/privacy-policy) to find the right registry, then to that registry’s RDAP service.',
          '- **The Domain Health Check** can also send the public IP addresses of a domain’s web and mail servers to [RIPEstat](https://stat.ripe.net/docs/data_api) (run by the RIPE NCC) to check route security, and ask the domain’s own website for its security.txt file. Both can be switched off before you run the check.',
        ].join('\n'),
      },
      {
        heading: 'What our server receives',
        md: [
          '- **Standard web requests:** like every website, our server sees your IP address, browser details and the page you asked for when you visit.',
          '- **“What’s my IP”** echoes your IP address back to you. Our app doesn’t log or store it.',
          '- **“Was this useful?” votes and download counts** add one to an anonymous counter. To stop one person inflating a count, we use a scrambled (hashed) version of your IP address that’s held only in memory and discarded within the hour (or the day, for votes). Your IP address isn’t written to our database.',
          '- **Feedback you choose to send**, such as “What was missing?” or “Report an outdated step”: we keep the text so we can fix the page. If you add your email address to a report, we use it only to reply to you. We delete feedback when we’ve dealt with it, and within 12 months.',
          '- **Sponsor ad impressions and clicks** are anonymous counts.',
        ].join('\n'),
        insert: 'serverLogs',
      },
      { heading: 'Analytics', insert: 'analytics' },
      { heading: 'Site stats', insert: 'siteStats' },
      { heading: 'Advertising', insert: 'advertising' },
      { heading: 'Newsletter', insert: 'newsletter' },
      {
        heading: 'Domain Health Hall of Fame',
        md: [
          'If you choose to add a domain to the [Domain Health Hall of Fame](/domain-health/hall-of-fame), we store the domain, its grade and score, the dates it was claimed and checked, and the verification code you publish in its DNS. That’s information about a domain, not about you: we don’t store your name, email address or IP address with it, and the request is rate-limited using the same in-memory scrambled IP described above.',
          '',
          'A daily job on GitHub checks the domain’s public DNS and runs the Domain Health Check from there. Listed domains are public. To leave, delete the DNS record (the domain drops off within a week) or email us to have it removed straight away. Unverified claims expire after 14 days.',
        ].join('\n'),
      },
      { heading: 'Cookies and browser storage', md: 'Everything the site stores in your browser, and every cookie it can set. This table is generated from the site’s code, so it stays up to date.', insert: 'storageTable' },
      { heading: 'Your choices', md: 'You can change your cookie choices at any time. Clearing your browser’s data for techieshelp.com removes everything in the table above.', insert: 'consentButton' },
      {
        heading: 'Service providers',
        md: [
          '- **DigitalOcean** hosts the site and its database.',
          '- **Google** provides Analytics and, if switched on, AdSense: only with your consent.',
          '- **GitHub** hosts our code and runs our build and maintenance jobs. It doesn’t receive visitor data.',
          '- **Cloudflare and Google** answer DNS lookups you choose to run (see above).',
        ].join('\n'),
      },
      { heading: 'International transfers', md: 'Some of these providers are based in the United States or process data there. Where they do, they rely on the safeguards UK law allows, such as the UK International Data Transfer Addendum, standard contractual clauses or the UK Extension to the EU–US Data Privacy Framework.' },
      {
        heading: 'Your rights',
        md: [
          'Under UK GDPR you can ask to see, correct or delete personal data we hold about you, object to how we use it, or ask us to limit it. Because the site has no accounts and keeps very little, there may be nothing to find, but we’ll always check and tell you. Email us using the address above.',
          '',
          'If you’re unhappy with how we handle your data, you can complain to the [Information Commissioner’s Office (ICO)](https://ico.org.uk/make-a-complaint/).',
        ].join('\n'),
      },
      { heading: 'Children', md: 'Techies Help is written for people who work in IT. It isn’t aimed at children.' },
      { heading: 'Changes to this notice', md: 'We update this notice when the site changes. The date at the top shows when it last changed, and the change log below says what changed.' },
    ],
    changeLog: [
      { date: '2026-12-10', note: 'Rewritten to cover every tool, lookups, feedback, the cookie and storage table and your rights.' },
      { date: '2026-12-11', note: 'Added the Newsletter section: sign-ups go straight to Kit, with double opt-in.' },
      { date: '2026-12-11', note: 'Added the Domain Health Check’s RIPEstat and security.txt lookups, and the Domain Health Hall of Fame section.' },
    ],
    reviewNote: `${REVIEW} Confirm before publishing: (1) server log retention and analytics retention in Site settings → Legal & operator; (2) that Caddy’s access log is off for /api/whoami as the deploy steps say; (3) feedback deletion within 12 months (no automatic clean-up exists yet); (4) which transfer safeguards your providers use (DigitalOcean region, Google).`,
  },
  {
    page: 'accessibility',
    title: 'Accessibility statement',
    intro: 'We want everyone who works in IT to be able to use Techies Help, whatever device or assistive technology they use.',
    sections: [
      { heading: 'Our commitment', md: 'We aim for the site, its tools and its studios to meet the [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) at level AA.' },
      {
        heading: 'What works',
        md: [
          '- You can use the site and its tools with a **keyboard** alone, with visible focus.',
          '- Pages use headings, landmarks and labelled controls so **screen readers** can navigate them.',
          '- Animations respect your **reduced motion** setting.',
          '- **Light and dark themes**.',
          '- **Walkthroughs** have a text transcript of every step, and setup guides explain each diagram step in words.',
        ].join('\n'),
      },
      {
        heading: 'Known limitations',
        md: [
          'We keep this list honest and up to date. At the moment:',
          '',
          '- Complex diagrams can be hard to follow without their transcript or the step-by-step text.',
          '- Some third-party ads may not meet the standard.',
          '- Video exports only include captions when they’re burned in or exported as WebVTT.',
        ].join('\n'),
      },
      { heading: 'How we test', md: 'New tools and pages are checked with automated accessibility tests and Lighthouse (we aim for an accessibility score of 95 or more), and by hand with the keyboard. We also test with screen readers (NVDA and VoiceOver).' },
      { heading: 'Feedback and contact', md: 'If something on the site doesn’t work for you, please tell us what and where, and we’ll aim to reply within 5 working days.', insert: 'contact' },
    ],
    changeLog: [FIRST],
    reviewNote: `${REVIEW} Confirm you’re happy to commit to screen-reader testing with NVDA and VoiceOver, and to replying within 5 working days.`,
  },
  {
    page: 'security',
    title: 'Security and responsible disclosure',
    intro: 'Found a security problem? Thank you: here’s how to tell us and what to expect.',
    sections: [
      { heading: 'How to report a vulnerability', md: 'Email us with what you found, where, and the steps to reproduce it. Please don’t include other people’s personal data, and give us reasonable time to fix the problem before you share it publicly.', insert: 'securityTxt' },
      {
        heading: 'In scope',
        md: '- techieshelp.com and its pages, tools, downloads and APIs.\n- The collector scripts we publish.',
      },
      {
        heading: 'Out of scope',
        md: '- Third-party services we link to or that your browser contacts for lookups (report those to their owners).\n- Denial-of-service testing, or anything that degrades the site for others.\n- Social engineering or phishing of anyone involved with the site.\n- Physical attacks against our hosting.',
      },
      { heading: 'Safe harbour', md: 'If you act in good faith, stay within this scope, avoid harming the site, its visitors or their data, and give us a chance to fix things before you disclose them, we won’t pursue legal action against you for your research.' },
      { heading: 'No bug bounty', md: 'We don’t run a paid bug bounty. We’re happy to thank you publicly and credit you, if you’d like that.' },
      { heading: 'What to expect', md: 'We aim to acknowledge your report within 5 working days and to keep you updated until it’s fixed.' },
      { heading: 'Built to keep your data in your browser', md: 'Our tools process what you enter in your browser by design. That keeps sensitive inputs (configuration, logs, tenant exports) off our servers in the first place.' },
    ],
    changeLog: [FIRST],
    reviewNote: `${REVIEW} security.txt is served at /.well-known/security.txt from the contact email; its expiry date lives in src/legal/securityTxt.ts and CI warns 30 days before it expires.`,
  },
  {
    page: 'licences',
    title: 'Licences and credits',
    intro: 'The software, content and data Techies Help is built on, and the terms you can use our content under.',
    sections: [
      { heading: 'Software', md: 'The site is built on open-source software. These are the packages it depends on directly; each includes its own dependencies under their own licences.', insert: 'thirdPartySoftware' },
      {
        heading: 'Our content',
        md: [
          '- **Templates:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use and adapt them freely with attribution; you don’t need to keep our footer in your own documents. The [arc42 architecture document](/templates/arc42-architecture-document) is the exception: it adapts [arc42](https://arc42.org) by Gernot Starke and Peter Hruschka (CC BY-SA 4.0), so it’s shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) too.',
          '- **Cheat-sheet PDFs:** free to print and share unaltered, with attribution.',
          '- **Code snippets** in guides and tools: free to use, copy and adapt in your own work, without attribution, at your own risk.',
          '- Everything else is © the operator, as set out in our [terms](/terms).',
        ].join('\n'),
      },
      {
        heading: 'Icons and trademarks',
        md: [
          '- **AWS architecture icons** are used under [Amazon’s terms for the icons](https://aws.amazon.com/architecture/icons/).',
          '- **Azure architecture icons** are used under [Microsoft’s terms for the icons](https://learn.microsoft.com/en-us/azure/architecture/icons/).',
          '- **ArchiMate®** and **TOGAF®** are registered trademarks of The Open Group.',
          '- The **C4 model** was created by Simon Brown ([c4model.com](https://c4model.com/)).',
          '- All other product names and trademarks belong to their owners. Techies Help is independent and isn’t endorsed by any vendor.',
        ].join('\n'),
      },
      { heading: 'Data sources', md: 'Data our tools and pages use, with links to each provider.', insert: 'dataSources' },
    ],
    changeLog: [FIRST],
    reviewNote: `${REVIEW} The software list is generated from package.json (npm run legal:licences); CI fails if it’s out of step.`,
  },
]
