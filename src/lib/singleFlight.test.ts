import { describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: () => {} }))
const { singleFlight } = await import('./contentCache')

describe('singleFlight', () => {
  it('runs one query for callers that arrive together, then runs again later', async () => {
    let calls = 0
    const q = singleFlight('t', async (n: number) => { calls++; await new Promise((r) => setTimeout(r, 20)); return n * 2 })
    const out = await Promise.all(Array.from({ length: 12 }, () => q(2)))
    expect(out).toEqual(Array(12).fill(4))
    expect(calls).toBe(1)
    await q(2)
    expect(calls).toBe(2)
  })
  it('keeps different arguments apart and lets a failure be retried', async () => {
    let calls = 0
    const q = singleFlight('u', async (n: number) => { calls++; if (n < 0) throw new Error('bad'); return n })
    expect(await Promise.all([q(1), q(2), q(1)])).toEqual([1, 2, 1])
    expect(calls).toBe(2)
    await expect(q(-1)).rejects.toThrow('bad')
    await expect(q(-1)).rejects.toThrow('bad')
    expect(calls).toBe(4)
  })
})
