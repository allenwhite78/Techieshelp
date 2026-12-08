import { PLAYBOOKS } from './playbooks.generated'
import type { FamilyId } from './types'

/** Which playbook file covers a family. Windows 11, Server and 10 share one. */
export function playbookFor(family: FamilyId): string {
  const key = family === 'windows-11' || family === 'windows-server' || family === 'windows-10' ? 'windows' : family
  return PLAYBOOKS[key] ?? PLAYBOOKS.other ?? ''
}
