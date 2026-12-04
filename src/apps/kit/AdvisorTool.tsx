'use client'
import { ToolBar, useUrlState, type ToolProps } from '.'
import { AdvisorView } from './AdvisorView'
import type { Answers, Candidate, Question } from './advisor'

const encode = (a: Answers) => Object.entries(a).filter(([, v]) => v.length).map(([k, v]) => `${k}:${v.join('+')}`).join(';')
const decode = (s: string): Answers => Object.fromEntries(s.split(';').filter(Boolean).map((p) => { const [k, v = ''] = p.split(':'); return [k, v.split('+').filter(Boolean)] }))

/** A complete advisor tool: answers live in the URL so a recommendation can be shared. */
export function AdvisorTool({ tool, questions, candidates, sample, query, note, clouds, top }: { tool: string; questions: Question[]; candidates: Candidate[]; sample: Answers; query?: ToolProps['query']; note: string; clouds?: string[]; top?: number }) {
  const [s, set, reset] = useUrlState({ a: '' }, query)
  return (
    <div className="tool">
      <ToolBar tool={tool} onSample={() => set({ a: encode(sample) })} onClear={() => reset()} share />
      <AdvisorView tool={tool} questions={questions} candidates={candidates} answers={decode(s.a)} setAnswers={(a) => set({ a: encode(a) })} clouds={clouds} top={top} />
      <p className="note">{note}</p>
    </div>
  )
}
