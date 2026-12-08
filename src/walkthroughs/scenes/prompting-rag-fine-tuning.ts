import { decisionScene } from '../decision'
import type { Edge, Node } from '../types'

/**
 * No. 151 (handoff part 2 §3.10, decision mode): choosing between prompting, retrieval-augmented generation and
 * fine-tuning, as a short decision tree with four scenarios. Follows OpenAI's framing: start with prompting and an
 * evaluation, use retrieval when the model lacks context, fine-tuning when it lacks consistent behaviour, and combine
 * them when both apply. The documents are fictional examples.
 * Source: https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy
 */
const C = { x: 250, w: 300, h: 58 }
const Y = [100, 200, 300]
const nodes: Node[] = [
  { id: 'req', kind: 'flow:start', label: 'The model’s answers aren’t good enough', x: 230, y: 10, w: 340, h: 54 },
  { id: 'c1', kind: 'flow:check', label: 'Do better instructions and examples fix it?', x: C.x, y: Y[0]!, w: C.w, h: C.h },
  { id: 'c2', kind: 'flow:check', label: 'Is it missing or changing knowledge?', x: C.x, y: Y[1]!, w: C.w, h: C.h },
  { id: 'c3', kind: 'flow:check', label: 'Is it a consistent style, format or narrow task?', x: C.x, y: Y[2]!, w: C.w, h: C.h },
  { id: 'o-prompt', kind: 'flow:allow', label: 'Prompt engineering', x: 610, y: Y[0]! + 6, w: 160, h: 46 },
  { id: 'o-rag', kind: 'flow:allow', label: 'Add RAG', x: 610, y: Y[1]! + 6, w: 160, h: 46 },
  { id: 'o-ft', kind: 'flow:allow', label: 'Fine-tune', x: 610, y: Y[2]! + 6, w: 160, h: 46 },
  { id: 'o-other', kind: 'flow:deny', label: 'Rethink the task or model', x: 300, y: 410, w: 200, h: 46 },
]
const down = (from: string, to: string, text: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text })
const right = (from: string, to: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'Yes' })
const edges: Edge[] = [
  { id: 'req-c1', from: 'req', to: 'c1', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  down('c1', 'c2', 'No'), down('c2', 'c3', 'No'), { ...down('c3', 'o-other', 'No') },
  right('c1', 'o-prompt'), right('c2', 'o-rag'), right('c3', 'o-ft'),
]

const PROMPT = `System: You are Contoso’s IT service desk assistant.
Answer in UK English, in at most five short steps.
If you are not sure, say so and suggest raising a ticket.

Example
User: Outlook keeps asking for my password.
Assistant: 1. Close Outlook. 2. Open Credential Manager …`
const RAG = `Retrieved from the knowledge base (top 3 chunks):
[KB-1042] VPN client 6.2 drops on Wi-Fi 6E; fixed in 6.3, released 2 Dec.
[KB-0981] Always-on VPN: reconnect behaviour …
[KB-1107] New office Wi-Fi rollout schedule …

Question: Why does the VPN keep dropping in the new office?`
const FT = `{"messages": [
  {"role": "system", "content": "Classify the ticket."},
  {"role": "user", "content": "Printer on floor 3 offline again"},
  {"role": "assistant", "content": "{\\"category\\": \\"printing\\", \\"priority\\": \\"P3\\"}"}
]}
… 2,000 more labelled examples`

const P = (...ids: string[]) => ids
const start = (what: string) => ({ id: 'start', title: 'The problem', caption: what, path: P('req') })
export const promptingRagFineTuning = decisionScene({
  slug: 'prompting-rag-fine-tuning',
  title: 'Prompting vs RAG vs fine-tuning',
  summary: 'Choose how to improve a language model’s answers: better prompts first, retrieval-augmented generation when knowledge is missing, and fine-tuning for consistent behaviour at scale, with four worked scenarios.',
  category: 'ai',
  canvas: { w: 800, h: 470 },
  nodes,
  edges,
  documents: [
    { id: 'prompt', title: 'A clearer prompt with an example', lang: 'text', code: PROMPT },
    { id: 'rag', title: 'Retrieved context added to the prompt', lang: 'text', code: RAG },
    { id: 'ft', title: 'Fine-tuning training data (JSONL, one example shown)', lang: 'text', code: FT },
  ],
  scenarios: [
    {
      id: 'prompt', title: 'Rambling answers', outcome: 'allow', result: 'Prompting',
      steps: [
        start('An IT helpdesk assistant gives long, American-English answers and guesses when unsure.'),
        { id: 'c1', title: 'Try instructions first', caption: 'The model can already do this; it just hasn’t been told how. A system prompt with clear rules and one worked example is quick, cheap and easy to change. Always start here.', path: P('req', 'req-c1', 'c1'), code: { doc: 'prompt', find: ['System:', 'raising a ticket'] } },
        { id: 'done', title: 'Prompting is enough', caption: 'Answers are now short, in UK English and honest about uncertainty. No new infrastructure, no training: just a better prompt, versioned and tested like code.', path: P('req', 'req-c1', 'c1', 'c1-o-prompt'), outcome: 'o-prompt' },
      ],
    },
    {
      id: 'rag', title: 'Doesn’t know our systems', outcome: 'allow', result: 'RAG',
      steps: [
        start('Staff ask about a VPN fault that started last week. The model has never seen Contoso’s knowledge base and invents an answer.'),
        { id: 'c1', title: 'Prompting can’t add facts', caption: 'No instruction can give the model knowledge it doesn’t have. The gap isn’t how it answers but what it knows.', path: P('req', 'req-c1', 'c1') },
        { id: 'c2', title: 'Missing, changing knowledge', caption: 'The facts are private and change weekly, so retrieve the relevant knowledge-base articles at question time and put them in the prompt. Answers can cite their sources and stay current without retraining.', path: P('req', 'req-c1', 'c1', 'c1-c2', 'c2'), code: { doc: 'rag', find: ['[KB-1042]', '[KB-1107]'] } },
        { id: 'done', title: 'Use RAG', caption: 'Retrieval-augmented generation answers from today’s articles. Fine-tuning would be the wrong tool: it is poor at memorising facts and would be out of date by next week.', path: P('req', 'req-c1', 'c1', 'c1-c2', 'c2', 'c2-o-rag'), outcome: 'o-rag' },
      ],
    },
    {
      id: 'ft', title: 'Thousands of tickets to classify', outcome: 'allow', result: 'Fine-tuning',
      steps: [
        start('Every ticket must be classified into Contoso’s 40 categories in an exact JSON format, 50,000 times a month, cheaply.'),
        { id: 'c2', title: 'Not a knowledge problem', caption: 'Long prompts with all 40 categories and many examples work, but they are slow and costly at this volume, and the format still drifts sometimes. The model doesn’t lack facts.', path: P('req', 'req-c1', 'c1', 'c1-c2', 'c2') },
        { id: 'c3', title: 'Consistent behaviour, narrow task', caption: 'A repetitive task with a fixed output format and thousands of labelled past tickets is what fine-tuning suits: it teaches behaviour, so a smaller model can do it with a short prompt.', path: P('req', 'req-c1', 'c1', 'c1-c2', 'c2', 'c2-c3', 'c3'), code: { doc: 'ft', find: ['"messages"', '2,000 more'] } },
        { id: 'done', title: 'Fine-tune', caption: 'Fine-tune on the labelled examples, then evaluate against a held-out set before switching. Prompting and RAG can still be combined with the fine-tuned model.', path: P('req', 'req-c1', 'c1', 'c1-c2', 'c2', 'c2-c3', 'c3', 'c3-o-ft'), outcome: 'o-ft' },
      ],
    },
    {
      id: 'other', title: 'None of the three', outcome: 'deny', result: 'Rethink',
      steps: [
        start('The assistant must calculate exact refund amounts from complex contract terms, and gets the arithmetic wrong.'),
        { id: 'walk', title: 'Not prompts, facts or style', caption: 'Better prompts help a little, the contract terms are already in the prompt, and it isn’t a style problem. The model is being asked to do something language models are unreliable at.', path: P('req', 'req-c1', 'c1', 'c1-c2', 'c2', 'c2-c3', 'c3') },
        { id: 'done', title: 'Change the design', caption: 'Give the model a calculator tool, or let it extract the terms and have ordinary code do the maths. Sometimes the answer is a different model, or not using one for that step.', path: P('req', 'req-c1', 'c1', 'c1-c2', 'c2', 'c2-c3', 'c3', 'c3-o-other'), outcome: 'o-other' },
      ],
    },
  ],
  source: { title: 'OpenAI: Optimizing LLM accuracy', url: 'https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy' },
  transcript: 'Based on OpenAI’s guide to optimising LLM accuracy, summarised in our own words: start with prompt engineering and an evaluation set, then use retrieval when the model lacks the right context and fine-tuning when it lacks consistent behaviour. The two aren’t a strict sequence and are often combined. The service desk, tickets and documents are fictional.',
  related: { tools: ['it-prompt-library', 'ai-model-selector'], walkthroughs: ['rag-retrieval-augmented-generation', 'embeddings-vector-search', 'llm-request-flow'] },
})
