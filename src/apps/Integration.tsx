'use client'
import type { ToolProps } from './kit'
import { AdvisorTool } from './kit/AdvisorTool'
import { CANDIDATES, QUESTIONS } from './Integration.data'

export default function Integration({ query }: ToolProps) {
  return <AdvisorTool tool="integration-pattern-advisor" questions={QUESTIONS} candidates={CANDIDATES} query={query} sample={{ who: ['internal'], timing: ['async'], fanout: ['many'], volume: ['high'] }}
    note="Real systems mix styles: a REST or GraphQL API at the edge, gRPC between services and events for anything that can happen later. Whatever you choose, version the contract and make consumers idempotent. Runs in your browser." />
}
