import { describe, expect, it } from 'vitest'
import { DEFAULTS, OPTIONS, recommend } from './MailboxChooser.logic'

const none = { replyAs: false, sharedInbox: false, calendar: false, files: false, chat: false, external: false, permissions: false, autoMembership: false, selfManaged: false, members: 20 }

describe('mailbox type chooser', () => {
  it('support inbox → shared mailbox', () => {
    const r = recommend(DEFAULTS)
    expect(r.best).toBe('shared')
    expect(r.why.shared[0]).toMatch(/reply as/)
  })
  it('just reach everyone → distribution list', () => expect(recommend(none).best).toBe('dl'))
  it('chat and files → Team', () => expect(recommend({ ...none, chat: true, files: true }).best).toBe('team'))
  it('files and calendar without chat → Microsoft 365 group', () => expect(recommend({ ...none, files: true, calendar: true, selfManaged: true }).best).toBe('m365'))
  it('permissions → mail-enabled security group', () => expect(recommend({ ...none, permissions: true }).best).toBe('mesg'))
  it('attribute-based membership → dynamic DL', () => expect(recommend({ ...none, autoMembership: true }).best).toBe('dynamic'))
  it('every option has trade-offs and a create command', () => {
    for (const o of Object.values(OPTIONS)) { expect(o.pros.length).toBeGreaterThan(0); expect(o.cons.length).toBeGreaterThan(0); expect(o.create).toMatch(/^New-/) }
  })
})
