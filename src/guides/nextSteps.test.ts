import { describe, expect, it } from 'vitest'
import { reachableNextSteps } from './public'

describe('reachableNextSteps', () => {
  const reachable = new Set(['intune-bitlocker', 'coming-soon-guide'])
  it('drops links to guides that are not public (drafts)', () => {
    const out = reachableNextSteps([
      { label: 'BitLocker', href: '/guides/intune-bitlocker' },
      { label: 'Draft', href: '/guides/conditional-access-baseline' },
      { label: 'Planned', href: '/guides/coming-soon-guide#steps' },
      { label: 'Tool', href: '/apps/subnet-calculator' },
      { label: 'Walkthrough', href: '/walkthroughs/dhcp-dora' },
      { label: 'Learn', href: 'https://learn.microsoft.com/' },
    ], reachable)
    expect(out.map((n) => n.label)).toEqual(['BitLocker', 'Planned', 'Tool', 'Walkthrough', 'Learn'])
  })
  it('handles an empty or missing list', () => {
    expect(reachableNextSteps(null, reachable)).toEqual([])
    expect(reachableNextSteps(undefined, reachable)).toEqual([])
  })
})
