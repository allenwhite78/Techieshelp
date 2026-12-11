import type { Access, CollectionConfig } from 'payload'
import { isAdmin, isDomainHealthBot, isEditor } from '../access'

const adminOrBot: Access = ({ req: { user } }) => isEditor(user as never) || isDomainHealthBot(user as never)

/**
 * Domain Health Hall of Fame (competitive improvements §3). Opt-in: a visitor asks for a code on the Domain Health
 * Check, adds the TXT record `techieshelp-verify=<token>` to their domain, and a daily GitHub Actions job
 * (never the droplet) checks the record and grades the domain. Grade A with the record in place: listed.
 * Weekly re-checks drop an entry when the grade falls below A or the record is removed.
 *
 * Stores only the domain, its token, grade, dates and a short reason: no personal data, no IP addresses.
 * The public page reads listed entries without the token (overrideAccess + select).
 */
export const HallOfFame: CollectionConfig = {
  slug: 'hall-of-fame',
  labels: { singular: 'Hall of Fame entry', plural: 'Domain Health Hall of Fame' },
  admin: {
    useAsTitle: 'domain',
    group: 'Content',
    defaultColumns: ['domain', 'status', 'grade', 'lastCheckedAt', 'note'],
    description: 'Domains that opted in from the Domain Health Check. The daily “Domain Health Hall of Fame” GitHub Action verifies and re-checks them. To remove one on request, delete it (it can rejoin only by adding a new TXT record).',
  },
  access: { read: adminOrBot, update: adminOrBot, create: isAdmin, delete: isAdmin },
  defaultSort: '-createdAt',
  fields: [
    { name: 'domain', type: 'text', required: true, unique: true, index: true },
    { name: 'token', type: 'text', required: true, admin: { readOnly: true, description: 'Expected TXT value: techieshelp-verify=<token>, at the domain itself.' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Waiting for the TXT record', value: 'pending' },
        { label: 'Listed', value: 'listed' },
        { label: 'Dropped (grade fell or record removed)', value: 'dropped' },
        { label: 'Expired (never verified)', value: 'expired' },
      ],
    },
    { name: 'grade', type: 'select', options: ['A', 'B', 'C', 'D', 'F'].map((g) => ({ label: g, value: g })) },
    { name: 'score', type: 'number', min: 0, max: 100 },
    { name: 'verifiedAt', type: 'date', admin: { description: 'When it was first listed.' } },
    { name: 'lastCheckedAt', type: 'date' },
    { name: 'note', type: 'text', admin: { description: 'Result of the last check, such as “TXT record not found” or “Grade B”.' } },
  ],
}
