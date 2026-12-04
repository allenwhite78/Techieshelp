'use client'
import type { ToolProps } from './kit'
import { AdvisorTool } from './kit/AdvisorTool'
import { CANDIDATES, QUESTIONS } from './DbSelector.data'

export default function DbSelector({ query }: ToolProps) {
  return <AdvisorTool tool="database-storage-selector" questions={QUESTIONS} candidates={CANDIDATES} query={query} sample={{ data: ['business'], consistency: ['strict'], scale: ['small'], access: ['adhoc'], ops: ['managed'] }}
    note="Most systems use more than one store: a relational database as the system of record, a cache for speed, search for text and a warehouse for reporting. When in doubt, start with PostgreSQL. Runs in your browser." />
}
