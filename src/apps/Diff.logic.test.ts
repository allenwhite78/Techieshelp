import { describe, expect, it } from 'vitest'
import { diffLines, parseStructured, structuralDiff, unified } from './Diff.logic'

const O = { ignoreWhitespace: false, ignoreCase: false, sortLines: false, ignoreBlank: false }

describe('config diff', () => {
  it('finds added, removed and unchanged lines', () => {
    const ops = diffLines('a\nb\nc\nd', 'a\nB\nc\nd\ne', O)
    expect(ops.map((o) => o.type)).toEqual(['same', 'add', 'del', 'same', 'same', 'add'])
    expect(unified(ops)).toContain('@@ -1,4 +1,5 @@')
  })
  it('ignores whitespace, case, blank lines and order when asked', () => {
    expect(diffLines('a  b\nC', 'a b\nc', { ...O, ignoreWhitespace: true, ignoreCase: true }).every((o) => o.type === 'same')).toBe(true)
    expect(diffLines('x\n\ny', 'x\ny', { ...O, ignoreBlank: true }).every((o) => o.type === 'same')).toBe(true)
    expect(diffLines('b\na', 'a\nb', { ...O, sortLines: true }).every((o) => o.type === 'same')).toBe(true)
    expect(unified(diffLines('same', 'same', O))).toBe('')
  })
  it('diffs JSON and YAML structurally', () => {
    const a = parseStructured('{"db":{"host":"a","port":5432},"tags":["x"]}')
    const b = parseStructured('db:\n  host: b\n  port: 5432\n  ssl: true\ntags: [x, y]\n')
    if (!a.ok || !b.ok) throw new Error('parse')
    expect(structuralDiff(a.value, b.value)).toEqual([
      { path: 'db.host', kind: 'changed', from: 'a', to: 'b' },
      { path: 'db.ssl', kind: 'added', to: true },
      { path: 'tags[1]', kind: 'added', to: 'y' },
    ])
    expect(parseStructured('a: [').ok).toBe(false)
  })
})
