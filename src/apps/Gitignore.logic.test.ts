import { describe, expect, it } from 'vitest'
import { TEMPLATES } from './Gitignore.data'
import { editorconfig, gitignore } from './Gitignore.logic'

describe('.gitignore & .editorconfig', () => {
  it('has unique keys', () => {
    expect(new Set(TEMPLATES.map((t) => t.key)).size).toBe(TEMPLATES.length)
  })
  it('combines sections and removes duplicate rules', () => {
    const g = gitignore(['python', 'java', 'secrets'], 'data/raw/\nbuild/')
    expect(g).toContain('# Python\n__pycache__/')
    expect(g.match(/^build\/$/gm)).toHaveLength(1) // in Python, not repeated in Java or project rules
    expect(g).toContain('!.env.example')
    expect(g).toContain('# Project-specific\ndata/raw/')
    expect(gitignore([], '')).toBe('')
  })
  it('builds an editorconfig with language overrides', () => {
    const e = editorconfig(['go', 'python', 'powershell'], { indent: 'space', size: 2, eol: 'lf', trim: true, finalNewline: true, maxLine: 0 })
    expect(e).toMatch(/^# https:\/\/editorconfig\.org\nroot = true\n\n\[\*\]\ncharset = utf-8\nend_of_line = lf\nindent_style = space\nindent_size = 2/)
    expect(e).toContain('[*.go]\nindent_style = tab')
    expect(e).toContain('[*.py]\nindent_size = 4')
    expect(e).toContain('[*.{ps1,psm1,psd1}]\nindent_size = 4\nend_of_line = crlf\ncharset = utf-8-bom')
    expect(e).toContain('[{Makefile,*.mk}]\nindent_style = tab')
    expect(e).toContain('[*.{bat,cmd}]\nend_of_line = crlf')
  })
})
