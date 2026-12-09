import type { Scene } from '../types'

/**
 * No. 160 (handoff part 2 §3.10): an LLM evaluation pipeline. A prompt or model change runs against a test set; code
 * checks, an LLM judge and human spot-checks score it; scores are compared with the baseline and a release gate
 * blocks regressions; production feedback adds new test cases. LLM-as-a-judge biases from Zheng et al. (2023).
 * ArchiMate application, business and data elements; the helpdesk assistant is fictional.
 */
const B = { w: 200, h: 80 }
export const llmEvaluationPipeline: Scene = {
  slug: 'llm-evaluation-pipeline',
  title: 'LLM evaluation pipeline',
  summary: 'How to test an AI feature before every change ships: a test set of real questions, code checks, an LLM judge with a rubric, human spot-checks, a comparison with the baseline, a release gate and feedback from production.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'change', kind: 'archimate:business-event', label: 'Prompt or model change', x: 20, y: 60, ...B },
    { id: 'set', kind: 'archimate:data-object', label: 'Test set', sublabel: '200 real questions + expected answers', x: 20, y: 240, ...B, hidden: true },
    { id: 'run', kind: 'archimate:application-component', label: 'Helpdesk assistant under test', x: 270, y: 150, ...B, hidden: true },
    { id: 'code', kind: 'archimate:application-function', label: 'Code checks', sublabel: 'format, links, must-include facts', x: 520, y: 60, ...B, hidden: true },
    { id: 'judge', kind: 'archimate:application-component', label: 'LLM judge with a rubric', x: 520, y: 240, ...B, hidden: true },
    { id: 'human', kind: 'archimate:business-role', label: 'Human spot-check', x: 520, y: 420, ...B, hidden: true },
    { id: 'scores', kind: 'archimate:data-object', label: 'Scores vs baseline', x: 770, y: 240, ...B, hidden: true },
    { id: 'gate', kind: 'archimate:application-function', label: 'Release gate', x: 990, y: 240, w: 190, h: 80, hidden: true },
    { id: 'prod', kind: 'archimate:application-component', label: 'Production: monitoring and feedback', x: 990, y: 420, w: 190, h: 80, hidden: true },
  ],
  edges: [
    { id: 'c-r', from: 'change', to: 'run', kind: 'archimate:triggering', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 's-r', from: 'set', to: 'run', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'r-code', from: 'run', to: 'code', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'r-judge', from: 'run', to: 'judge', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'r-human', from: 'run', to: 'human', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'code-s', from: 'code', to: 'scores', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'judge-s', from: 'judge', to: 'scores', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'human-s', from: 'human', to: 'scores', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 's-g', from: 'scores', to: 'gate', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'g-p', from: 'gate', to: 'prod', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'release', hidden: true },
    { id: 'p-set', from: 'prod', to: 'set', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[1085, 550], [120, 550]], text: 'new failures become test cases', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'Why AI features need evals',
      caption: 'A new prompt or model can fix one answer and quietly break ten others, and the same input can give different output. An evaluation pipeline runs every change against the same questions before it ships.',
      actions: [{ do: 'highlight', target: 'change', colour: 'amber' }],
    },
    {
      id: 'set', title: 'Start with a test set',
      caption: 'Collect real questions with what a good answer must contain: common ones, hard ones and past failures. A couple of hundred well-chosen cases tell you more than thousands of made-up ones.',
      actions: [{ do: 'show', target: ['set', 'run'] }, { do: 'draw', edge: 'c-r', at: 300 }, { do: 'draw', edge: 's-r', at: 300 }, { do: 'packet', edge: 's-r', label: '200 questions', at: 700 }],
    },
    {
      id: 'code', title: 'Check what code can check',
      caption: 'Cheap, exact checks first: is the output valid JSON, does it link only to real articles, does it include the required fact, does it refuse what it should? These run in seconds and never disagree with themselves.',
      actions: [{ do: 'show', target: 'code' }, { do: 'draw', edge: 'r-code', at: 300 }, { do: 'packet', edge: 'r-code', label: 'answers', at: 600 }],
    },
    {
      id: 'judge', title: 'An LLM judge for the rest',
      caption: 'For qualities like faithfulness to the sources or helpfulness, another model scores each answer against a written rubric. Judges have known biases, such as preferring longer answers, so check them against human ratings.',
      actions: [{ do: 'show', target: 'judge' }, { do: 'draw', edge: 'r-judge', at: 300 }, { do: 'packet', edge: 'r-judge', label: 'answers', at: 600 }, { do: 'badge', target: 'judge', text: 'Calibrate vs humans', tone: 'warn', at: 1500 }],
    },
    {
      id: 'human', title: 'People spot-check a sample',
      caption: 'Someone who knows the subject reviews a sample, especially answers where the judge and code checks disagree. Their ratings also keep the judge honest.',
      actions: [{ do: 'show', target: 'human' }, { do: 'draw', edge: 'r-human', at: 300 }, { do: 'packet', edge: 'r-human', label: 'sample', at: 600 }],
    },
    {
      id: 'compare', title: 'Compare with the baseline',
      caption: 'Scores only mean something next to the current version. Here the new prompt is more helpful but less faithful: it invents details in 6% more answers.',
      actions: [{ do: 'show', target: 'scores' }, { do: 'draw', edge: 'code-s', at: 200 }, { do: 'draw', edge: 'judge-s', at: 200 }, { do: 'draw', edge: 'human-s', at: 200 }, { do: 'packet', edge: 'judge-s', label: 'scores', at: 600 }, { do: 'badge', target: 'scores', text: 'Faithfulness −6%', tone: 'warn', at: 1400 }],
    },
    {
      id: 'gate', title: 'A gate blocks regressions',
      caption: 'Like failing tests in a build, the release gate stops a change whose key scores drop below agreed thresholds. This one goes back for another try; a fixed version passes and is released.',
      actions: [{ do: 'show', target: 'gate' }, { do: 'draw', edge: 's-g', at: 300 }, { do: 'packet', edge: 's-g', at: 600 }, { do: 'badge', target: 'gate', text: 'Blocked, then passed', tone: 'ok', at: 1400 }],
    },
    {
      id: 'loop', title: 'Production feeds the test set',
      caption: 'After release, monitor real use: thumbs down, escalations, cost and latency. Each new failure becomes a test case, so the same mistake can’t return unnoticed.',
      actions: [{ do: 'show', target: 'prod' }, { do: 'draw', edge: 'g-p', at: 300 }, { do: 'draw', edge: 'p-set', at: 800 }, { do: 'packet', edge: 'p-set', label: 'new case', colour: 'violet', at: 1100 }],
    },
  ],
  transcript: 'A general evaluation workflow for LLM applications: a curated test set, deterministic checks, model-graded scoring against a rubric (LLM-as-a-judge, with the position, verbosity and self-preference biases described by Zheng et al., “Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena”, 2023), human review, comparison with a baseline, a release gate and production feedback. Explained in our own words; the helpdesk assistant and its scores are fictional.',
  related: { tools: ['prompt-injection-tests', 'it-prompt-library'], articles: ['testing-llm-apps-prompt-injection', 'it-prompts-that-work'], walkthroughs: ['prompting-rag-fine-tuning', 'mlops-lifecycle', 'prompt-injection-guardrails'] },
}
