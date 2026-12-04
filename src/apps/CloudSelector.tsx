'use client'
import type { ToolProps } from './kit'
import { AdvisorTool } from './kit/AdvisorTool'
import { CANDIDATES, QUESTIONS } from './CloudSelector.data'

export default function CloudSelector({ query }: ToolProps) {
  return <AdvisorTool tool="cloud-service-selector" questions={QUESTIONS} candidates={CANDIDATES} query={query} sample={{ kind: ['web'], state: ['stateless'], traffic: ['spiky'], ops: ['none'] }}
    note="A starting point for a design conversation, not a final answer: cost, team skills, existing platforms and compliance all matter too. Service names are current examples on each cloud. Runs in your browser." />
}
