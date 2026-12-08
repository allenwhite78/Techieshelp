'use client'
import { useEffect, useState } from 'react'

/** Filters the /templates grid by format and category. Works without JavaScript: everything shows. */
export default function TemplateFilter({ formats, categories }: { formats: [string, string][]; categories: [string, string][] }) {
  const [format, setFormat] = useState('')
  const [category, setCategory] = useState('')
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('[data-tpl]').forEach((el) => {
      el.hidden = Boolean((format && el.dataset.format !== format) || (category && el.dataset.category !== category))
    })
    document.querySelectorAll<HTMLElement>('[data-tpl-group]').forEach((g) => {
      g.hidden = !g.querySelector('[data-tpl]:not([hidden])')
    })
  }, [format, category])
  const chip = (label: string, active: boolean, on: () => void) => (
    <button key={label} type="button" className={`chip-btn${active ? ' on' : ''}`} aria-pressed={active} onClick={on}>
      {label}
    </button>
  )
  return (
    <div className="tpl-filter" role="group" aria-label="Filter templates">
      <div>
        <span className="muted">Format</span>
        {chip('All', !format, () => setFormat(''))}
        {formats.map(([v, l]) => chip(l, format === v, () => setFormat(v)))}
      </div>
      <div>
        <span className="muted">Category</span>
        {chip('All', !category, () => setCategory(''))}
        {categories.map(([v, l]) => chip(l, category === v, () => setCategory(v)))}
      </div>
    </div>
  )
}
