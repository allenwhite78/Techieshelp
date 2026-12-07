import { describe, expect, it } from 'vitest'
import { PRESETS, anthropic, checks, example, gemini, jsonSchema, mcp, openaiChat, openaiResponses, p, typescript, validate } from './ToolSchema.logic'

const t = PRESETS[0].tool

describe('tool schema builder', () => {
  it('builds JSON Schema with required, enums, ranges and formats', () => {
    const s = jsonSchema(t) as unknown as { properties: Record<string, Record<string, unknown>>; required: string[]; additionalProperties: boolean }
    expect(s.required).toEqual(['short_description', 'category', 'impact', 'affected_user_email'])
    expect(s.properties.category.enum).toContain('network')
    expect(s.properties.impact).toMatchObject({ type: 'integer', minimum: 1, maximum: 3 })
    expect(s.properties.short_description.maxLength).toBe(160)
    expect(s.properties.affected_user_email.format).toBe('email')
    expect(s.properties.tags).toMatchObject({ type: 'array', items: { type: 'string' } })
    expect(s.additionalProperties).toBe(false)
  })
  it('makes OpenAI strict schemas: all required, optional ones nullable', () => {
    const f = openaiChat(t).function as unknown as { strict: boolean; parameters: { required: string[]; properties: Record<string, { type: unknown }> } }
    expect(f.strict).toBe(true)
    expect(f.parameters.required).toHaveLength(6)
    expect(f.parameters.properties.details.type).toEqual(['string', 'null'])
    expect(f.parameters.properties.impact.type).toBe('integer')
    expect(openaiResponses(t)).toMatchObject({ type: 'function', name: 'create_incident', strict: true })
  })
  it('nullable enums include null in strict mode', () => {
    const f = openaiChat(PRESETS[1].tool).function as unknown as { parameters: { properties: Record<string, { enum: unknown[] }> } }
    expect(f.parameters.properties.product.enum).toContain(null)
  })
  it('formats for Anthropic, Gemini and MCP', () => {
    expect(anthropic(t)).toHaveProperty('input_schema.type', 'object')
    const g = gemini(t).functionDeclarations[0].parameters as Record<string, unknown>
    expect(g.additionalProperties).toBeUndefined()
    expect(mcp(t)).toHaveProperty('inputSchema.required')
  })
  it('handles nested objects', () => {
    const s = jsonSchema(PRESETS[2].tool) as unknown as { properties: { include: { properties: Record<string, unknown>; additionalProperties: boolean } } }
    expect(Object.keys(s.properties.include.properties)).toEqual(['groups', 'devices'])
    expect(s.properties.include.additionalProperties).toBe(false)
  })
  it('validates a good call and reports problems in a bad one', () => {
    expect(validate(t, example(t)).ok).toBe(true)
    const r = validate(t, JSON.stringify({ short_description: 'x', category: 'coffee', impact: 7, affected_user_email: 'nope', extra: 1, tags: [1] }))
    const msgs = r.issues.map((i) => `${i.path} ${i.message}`)
    expect(msgs).toEqual(expect.arrayContaining(['category must be one of: hardware, software, network, account, email, printing, other', 'impact must be ≤ 3', 'affected_user_email isn’t an email address', 'extra isn’t a defined parameter', 'tags[0] should be string']))
    expect(validate(t, '{bad').parseError).toBeTruthy()
    expect(validate(t, '{}').issues.filter((i) => i.message === 'is required')).toHaveLength(4)
  })
  it('accepts null for optional fields in strict mode', () => {
    expect(validate(t, JSON.stringify({ ...JSON.parse(example(t)), details: null })).ok).toBe(true)
  })
  it('writes a TypeScript interface', () => {
    expect(typescript(t)).toMatch(/export interface CreateIncidentInput/)
    expect(typescript(t)).toMatch(/category: 'hardware' \| 'software'/)
    expect(typescript(t)).toMatch(/tags\?: string\[\]/)
  })
  it('checks names and descriptions', () => {
    const c = checks({ name: 'create ticket', description: 'Makes a ticket', strict: false, params: [p('ticket type', 'string', '')] }).map((x) => x.text).join(' ')
    expect(c).toMatch(/1–64 letters/)
    expect(c).toMatch(/description is short/)
    expect(c).toMatch(/Describe ticket type/)
    expect(c).toMatch(/snake_case/)
    expect(checks(t).some((x) => x.level === 'warn')).toBe(false)
  })
})
