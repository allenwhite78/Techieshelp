/**
 * Attaches the official icons a scene uses. Server-only in practice: it pulls in the whole generated library,
 * so import it from server code (scenes/index.ts) and never from a client component.
 */
import type { Scene, VendorIcon } from '../types'
import { ICON_LIBRARY } from './library.generated'

/** `aws:ec2` → the icon, or undefined if we don't have it (the renderer then draws a labelled box). */
export function vendorIcon(kind: string): VendorIcon | undefined {
  const [ns, key] = kind.split(':')
  if (ns !== 'aws' && ns !== 'azure') return undefined
  return ICON_LIBRARY[ns][key]
}

export function withIcons(scene: Scene): Scene {
  const kinds = new Set<string>()
  for (const n of scene.nodes) kinds.add(n.kind)
  for (const g of scene.groups ?? []) kinds.add(g.kind)
  const icons: Record<string, VendorIcon> = {}
  for (const k of kinds) {
    const ic = vendorIcon(k)
    if (ic) icons[k] = ic
  }
  return Object.keys(icons).length ? { ...scene, icons } : scene
}
