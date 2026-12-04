import { describe, expect, it } from 'vitest'
import { SAMPLES, detect, lineCol, parseJson, serializeXml, sortKeys, transform } from './ConfigFormatter.logic'

describe('detect', () => {
  it('detects formats', () => {
    expect(detect(SAMPLES.json)).toBe('json')
    expect(detect(SAMPLES.yaml)).toBe('yaml')
    expect(detect(SAMPLES.xml)).toBe('xml')
  })
})

describe('transform', () => {
  it('pretty-prints JSON', () => {
    const r = transform('{"b":1,"a":[1,2]}', 'json', 'format', '2', false)
    expect(r.ok && r.output).toBe('{\n  "b": 1,\n  "a": [\n    1,\n    2\n  ]\n}')
  })
  it('minifies and sorts keys', () => {
    const r = transform('{ "b": 1, "a": { "d": 2, "c": 3 } }', 'json', 'minify', '2', true)
    expect(r.ok && r.output).toBe('{"a":{"c":3,"d":2},"b":1}')
  })
  it('converts JSON to YAML and back', () => {
    const y = transform(SAMPLES.json, 'json', 'yaml', '2', false)
    expect(y.ok && y.output).toContain('service: api-gateway')
    const j = y.ok ? transform(y.output, 'yaml', 'json', '2', false) : null
    expect(j && j.ok && JSON.parse(j.output)).toEqual(JSON.parse(SAMPLES.json))
  })
  it('reports JSON errors with a position', () => {
    const r = transform('{\n  "a": 1,\n}', 'json', 'format', '2', false)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.problem.message).toMatch(/Invalid JSON/)
      expect(r.problem.line).toBe(3)
      expect(r.problem.message).toMatch(/trailing comma/)
    }
  })
  it('reports YAML errors with a line', () => {
    const r = transform('a: 1\n  b: 2\n c: [', 'yaml', 'format', '2', false)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.problem.line).toBeGreaterThan(0)
  })
  it('handles empty input kindly', () => {
    const r = transform('   ', 'json', 'format', '2', false)
    expect(!r.ok && r.problem.message).toMatch(/Paste/)
  })
})

describe('helpers', () => {
  it('sortKeys keeps arrays in order', () => expect(sortKeys({ b: [3, 1], a: 1 })).toEqual({ a: 1, b: [3, 1] }))
  it('lineCol', () => expect(lineCol('ab\ncd', 4)).toEqual({ line: 2, col: 2 }))
  it('parseJson ok', () => expect(parseJson('[1]')).toEqual({ value: [1] }))
  it('serializeXml indents a tiny tree', () => {
    const t = (v: string) => ({ nodeType: 3, nodeName: '#text', nodeValue: v, childNodes: [] })
    const el = (n: string, kids: unknown[] = [], attrs: { name: string; value: string }[] = []) => ({ nodeType: 1, nodeName: n, nodeValue: null, childNodes: kids, attributes: attrs })
    const doc = { nodeType: 9, nodeName: '#document', nodeValue: null, childNodes: [el('a', [el('b', [t('hi & bye')], [{ name: 'x', value: '"1"' }]), el('c')])] }
    expect(serializeXml(doc as never, '  ')).toBe('<a>\n  <b x="&quot;1&quot;">hi &amp; bye</b>\n  <c/>\n</a>')
  })
})
