'use client'
import Link from '../components/Link'
import type { ToolProps } from './kit'
import { AdvisorTool } from './kit/AdvisorTool'
import { CANDIDATES, QUESTIONS } from './DataPattern.data'

export default function DataPattern({ query }: ToolProps) {
  return (
    <>
      <AdvisorTool tool="data-pattern-advisor" questions={QUESTIONS} candidates={CANDIDATES} query={query} top={4}
        sample={{ direction: ['in'], source: ['db'], latency: ['minutes'], changes: ['all'], volume: ['large'], 'source-load': ['fragile'], team: ['platform'] }}
        note="Most estates use several patterns: CDC for core databases, managed connectors for SaaS, files for partners and streaming for events. Pick per source, not one for everything. Tools listed are examples, not endorsements. Runs in your browser." />
      <section className="tool" aria-label="Related tools">
        <p className="note">Next: build retries and dead-letter handling with the <Link href="/apps/integration-retry-builder">retry and error handling builder</Link>, define what the data promises with the <Link href="/apps/data-contract-generator">data contract generator</Link>, and lay out lake tables with the <Link href="/apps/partitioning-planner">partitioning planner</Link>.</p>
      </section>
    </>
  )
}
