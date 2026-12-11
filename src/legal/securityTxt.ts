/**
 * /.well-known/security.txt (RFC 9116). The expiry date is fixed here on purpose: RFC 9116 asks for a real date when
 * the contents should be checked again, so a person renews it. src/legal/legal.test.ts fails CI once it's within 30
 * days, as a reminder. Renew by moving it forward by up to a year and checking the contact is still right.
 */
import { siteUrl } from '../lib/site'

export const SECURITY_TXT_EXPIRES = '2027-12-01T00:00:00.000Z'

/** `withPolicy` adds the Policy line; leave it off until /security is published, so it never points at a 404. */
export function securityTxt(contactEmail: string, withPolicy = true): string {
  return [
    `Contact: mailto:${contactEmail}`,
    `Expires: ${SECURITY_TXT_EXPIRES}`,
    'Preferred-Languages: en',
    `Canonical: ${siteUrl}/.well-known/security.txt`,
    ...(withPolicy ? [`Policy: ${siteUrl}/security`] : []),
    '',
  ].join('\n')
}
