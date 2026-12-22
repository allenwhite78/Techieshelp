// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { markScrollRegions } from './scrollRegions'

const size = (el: Element, scroll: number, client: number) => {
  Object.defineProperty(el, 'scrollWidth', { value: scroll, configurable: true })
  Object.defineProperty(el, 'clientWidth', { value: client, configurable: true })
}
const add = (html: string) => { document.body.innerHTML = html; return [...document.querySelectorAll<HTMLElement>('.table-wrap')] }

describe('markScrollRegions', () => {
  beforeEach(() => { document.body.innerHTML = '' })
  it('makes a table that scrolls focusable, named after its heading', () => {
    const [el] = add('<h3>Ranges</h3><div class="table-wrap"><table></table></div>')
    size(el!, 600, 300)
    markScrollRegions(document.body)
    expect([el!.tabIndex, el!.getAttribute('role'), el!.getAttribute('aria-label')]).toEqual([0, 'region', 'Ranges: table'])
    size(el!, 300, 300)
    markScrollRegions(document.body)
    expect(el!.hasAttribute('tabindex')).toBe(false)
  })
  it('gives two tables under one heading different names', () => {
    const els = add('<h3>Ranges</h3><div class="table-wrap"></div><div class="table-wrap"></div>')
    els.forEach((el) => size(el, 600, 300))
    markScrollRegions(document.body)
    expect(els.map((el) => el.getAttribute('aria-label'))).toEqual(['Ranges: table', 'Ranges: table 2'])
  })
  it('leaves tables that fit, hold controls or set their own tabindex', () => {
    const [fits, controls, own] = add('<div class="table-wrap"></div><div class="table-wrap"><button>x</button></div><div class="table-wrap" tabindex="0" aria-label="Mine"></div>')
    size(fits!, 300, 300); size(controls!, 600, 300); size(own!, 600, 300)
    markScrollRegions(document.body)
    expect(fits!.hasAttribute('tabindex')).toBe(false)
    expect(controls!.hasAttribute('tabindex')).toBe(false)
    expect(own!.getAttribute('aria-label')).toBe('Mine')
  })
})
