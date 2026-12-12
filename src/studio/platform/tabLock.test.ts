import { describe, expect, it } from 'vitest'
import { TabLock, type ChannelLike, type LockMessage } from './tabLock'

/** An in-memory stand-in for BroadcastChannel: every channel hears every other one, never itself. */
function bus() {
  const chans: ChannelLike[] = []
  const make = (): ChannelLike => {
    const c: ChannelLike = {
      postMessage: (m: LockMessage) => { for (const o of chans) if (o !== c) setTimeout(() => o.onmessage?.({ data: structuredClone(m) }), 0) },
      onmessage: null,
      close: () => { chans.splice(chans.indexOf(c), 1) },
    }
    chans.push(c)
    return c
  }
  return make
}
const tab = (make: () => ChannelLike) => {
  const log: string[] = []
  const lock = new TabLock({ onReadOnly: (p) => log.push(`ro:${p}`), onRemoteSave: (p) => log.push(`saved:${p}`) }, make)
  return { lock, log }
}
const tick = () => new Promise((r) => setTimeout(r, 5))

describe('one editor per project across tabs', () => {
  it('opens a second tab on the same project read-only, until it takes over', async () => {
    const make = bus()
    const a = tab(make), b = tab(make)
    expect(await a.lock.open('p1', 20)).toBe(true)
    expect(await b.lock.open('p1', 20)).toBe(false)
    expect(b.lock.isEditing).toBe(false)

    // A saves; B (read-only) is told to reload.
    a.lock.saved(); await tick()
    expect(b.log).toContain('saved:p1')

    // B takes over; A becomes read-only and B's saves now reach A.
    b.lock.claim(); await tick()
    expect(a.lock.isEditing).toBe(false)
    expect(a.log).toContain('ro:p1')
    b.lock.saved(); await tick()
    expect(a.log).toContain('saved:p1')
  })

  it('lets different projects edit side by side', async () => {
    const make = bus()
    const a = tab(make), b = tab(make)
    expect(await a.lock.open('p1', 20)).toBe(true)
    expect(await b.lock.open('p2', 20)).toBe(true)
  })

  it('edits normally where BroadcastChannel is missing', async () => {
    const a = new TabLock({ onReadOnly: () => {}, onRemoteSave: () => {} }, () => null)
    expect(await a.open('p1')).toBe(true)
  })

  it('a closed tab no longer blocks anyone', async () => {
    const make = bus()
    const a = tab(make), b = tab(make)
    await a.lock.open('p1', 20)
    a.lock.close()
    expect(await b.lock.open('p1', 20)).toBe(true)
  })
})
