import { describe, expect, it } from 'vitest'
import { nodeEngine } from './node'

describe('SQL engine', () => {
  it('reads only dropped-in files, never other paths or URLs, and stays locked', async () => {
    const e = await nodeEngine()
    const p = await e.register('bill.csv', new TextEncoder().encode('Cost\n1.10\n2.20\n'))
    expect(p).toBe('import/bill.csv')
    expect(await e.query(`select sum(Cost::decimal(38,10))::varchar s from read_csv('${p}', all_varchar = true)`)).toEqual([{ s: '3.3000000000' }])
    await expect(e.query("select * from read_csv('https://example.com/a.csv')")).rejects.toThrow(/disabled by configuration/)
    await expect(e.query("select * from read_csv('/etc/passwd')")).rejects.toThrow(/disabled by configuration/)
    await expect(e.exec('set enable_external_access = true')).rejects.toThrow(/Cannot change configuration/)
    await e.exec('install httpfs').catch(() => undefined)
    await expect(e.exec('load httpfs')).rejects.toThrow(/disabled through configuration/)
    await expect(e.query("select * from read_csv('https://example.com/a.csv')")).rejects.toThrow(/disabled by configuration/)
    await e.close()
  }, 60_000)

})
