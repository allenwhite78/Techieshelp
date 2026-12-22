'use client'
import Link from '../components/Link'
import { SourceLinks, type ToolProps } from './kit'
import { AdvisorTool } from './kit/AdvisorTool'
import { CANDIDATES, LAST_CHECKED, QUESTIONS, SOURCES } from './AiModel.data'

export default function AiModel({ query }: ToolProps) {
  return (
    <>
      <AdvisorTool tool="ai-model-selector" questions={QUESTIONS} candidates={CANDIDATES} query={query} top={4}
        sample={{ task: ['docs'], data: ['regulated'], latency: ['chat'], volume: ['medium'], hosting: ['ourcloud'], team: ['dev'] }}
        note={`Model names and prices change every few months, so this recommends classes of model and ways to host them rather than a specific version. Whatever you pick, build a small evaluation set from real examples and test two or three options against it before committing. Last checked ${LAST_CHECKED}. Runs in your browser.`} />
      <section className="tool" aria-label="Next steps">
        <p className="note">Next: size self-hosting with the <Link href="/apps/llm-vram-calculator">LLM VRAM calculator</Link>, plan retrieval with the <Link href="/apps/rag-planner">RAG sizing planner</Link>, estimate prompt size and cost with the <Link href="/apps/token-counter">token counter</Link>, and check suppliers with the <Link href="/apps/ai-vendor-questionnaire">AI vendor questionnaire</Link>.<SourceLinks sources={SOURCES} /></p>
      </section>
    </>
  )
}
