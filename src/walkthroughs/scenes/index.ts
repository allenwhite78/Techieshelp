import type { Scene } from '../types'
import { kerberosAuthentication } from './kerberos-authentication'

/** Built scenes by slug. Add each new scene file here. */
export const SCENES: Record<string, Scene> = {
  [kerberosAuthentication.slug]: kerberosAuthentication,
}

export const getScene = (slug: string): Scene | undefined => SCENES[slug]
