/**
 * Role hubs (/for/<role>, navigation handoff §5.2): one page per audience value. Copy is curated house text,
 * not generated. Slugs are the plural the handoff fixes.
 */
import type { Audience } from './audiences'

export type Role = { slug: string; audience: Audience; name: string; title: string; description: string; inShort: string }

export const ROLES: Role[] = [
  {
    slug: 'architects',
    audience: 'architect',
    name: 'Architects',
    title: 'Free tools and resources for IT architects',
    description: 'Free diagram tools, ArchiMate and C4 walkthroughs, architecture templates and cheat sheets for solution and enterprise architects. All in your browser.',
    inShort: 'Everything on Techies Help that solution and enterprise architects use: the C4 and ArchiMate generator, decision and principles tools, animated walkthroughs of real architectures, and Word and PowerPoint templates for design documents and boards.',
  },
  {
    slug: 'administrators',
    audience: 'administrator',
    name: 'Administrators',
    title: 'Free tools and guides for sysadmins and IT administrators',
    description: 'Free command builders, Microsoft 365 and Entra ID tools, setup guides, runbook templates and cheat sheets for sysadmins and IT administrators.',
    inShort: 'Tools and guides for the people who keep systems running: command and script builders, Microsoft 365 and Entra ID helpers, step-by-step setup guides, and templates for runbooks, change requests and incident write-ups.',
  },
  {
    slug: 'engineers',
    audience: 'engineer',
    name: 'Engineers',
    title: 'Free tools for cloud, network and platform engineers',
    description: 'Free subnet planners, DNS lookups, cloud cost and capacity calculators, walkthroughs and cheat sheets for cloud, network and platform engineers.',
    inShort: 'Calculators, planners and lookups for cloud, network and platform engineers: subnetting and DNS, cloud sizing and cost, infrastructure as code, and walkthroughs that show how the traffic actually flows.',
  },
  {
    slug: 'security',
    audience: 'security',
    name: 'Security teams',
    title: 'Free security tools and resources for security teams',
    description: 'Free security tools for SOC, GRC and identity teams: email authentication, Conditional Access, certificates, Patch Tuesday summaries, guides and templates.',
    inShort: 'Resources for security, SOC and GRC teams: email authentication and header analysis, Conditional Access planning, certificate tools, monthly Patch Tuesday summaries, hardening guides and policy templates.',
  },
  {
    slug: 'developers',
    audience: 'developer',
    name: 'Developers',
    title: 'Free developer tools and explainers',
    description: 'Free developer utilities and walkthroughs: JSON, regex, JWT and cron tools, OAuth and API explainers, and cheat sheets. Runs in your browser, nothing uploaded.',
    inShort: 'Utilities and explainers for developers: data converters and validators, regex, JWT and cron tools, and animated walkthroughs of OAuth, OpenID Connect, API gateways and the other patterns your code depends on.',
  },
  {
    slug: 'managers',
    audience: 'manager',
    name: 'IT managers',
    title: 'Free tools and templates for IT managers and leaders',
    description: 'Free decision matrices, business case, RACI and roadmap tools, plus board-ready Word and PowerPoint templates for IT managers and technology leaders.',
    inShort: 'Tools and templates for IT managers and leaders: decision matrices, business cases, RACI charts, strategy and roadmap builders, and Word and PowerPoint templates for steering committees, status reports and boards.',
  },
]

export const roleBySlug = (slug: string) => ROLES.find((r) => r.slug === slug)
export const roleHref = (audience: string) => `/for/${ROLES.find((r) => r.audience === audience)?.slug ?? ''}`

/** A hub is indexable only with at least this many items in total (handoff §5.2: avoids thin pages). */
export const MIN_INDEXABLE = 6
