import type { Scene } from '../types'
import type { Edge, Node } from '../types'

/**
 * git merge creates a merge commit with two parents (or fast-forwards when possible); git rebase replays a branch's
 * commits on a new base, creating new commits with new hashes; a squash merge (git merge --squash, or the hosting
 * platform's "Squash and merge") turns the branch into one new commit on main. Don't rebase commits others have
 * built on; after rebasing your own pushed branch, push with --force-with-lease. git reflog and ORIG_HEAD help undo;
 * git revert -m 1 reverts a merge commit. Git documentation (git-scm.com).
 */
const c = (id: string, label: string, x: number, y: number, hidden = false): Node => ({ id, kind: 'c4:component', label, x, y, w: 64, h: 44, hidden })
const r = (id: string, from: string, to: string, opts: Partial<Edge> = {}): Edge => ({ id, from, to, kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', ...opts })
const lane = (id: string, label: string, y: number) => ({ id, kind: 'zone' as const, label, x: 20, y, w: 1160, h: 70 })
const MAIN = [20, 250, 480]
const FEAT = MAIN.map((y) => y + 80)
const branch = (p: string, i: number): Edge[] => [
  r(`${p}ab`, `${p}a`, `${p}b`), r(`${p}be`, `${p}b`, `${p}e`),
  r(`${p}bc`, `${p}b`, `${p}c`, { fromSide: 'bottom', toSide: 'left', route: [[332, FEAT[i] + 35]] }), r(`${p}cd`, `${p}c`, `${p}d`),
]

export const gitMergeRebaseSquash: Scene = {
  slug: 'git-merge-rebase-squash',
  title: 'Git: merge vs rebase vs squash, visually',
  summary: 'The same feature branch brought into main three ways: a merge commit, a rebase that replays the commits on top, and a squash into one commit, with what each does to history and when to use which.',
  category: 'developer',
  notation: 'c4',
  canvas: { w: 1200, h: 720 },
  groups: [
    lane('m-main', 'Merge · main', MAIN[0]), lane('m-feat', 'feature', FEAT[0]),
    lane('r-main', 'Rebase · main', MAIN[1]), lane('r-feat', 'feature', FEAT[1]),
    lane('s-main', 'Squash · main', MAIN[2]), lane('s-feat', 'feature', FEAT[2]),
  ],
  nodes: [
    ...['m', 'r', 's'].flatMap((p, i) => [
      c(`${p}a`, 'A', 160, MAIN[i] + 13), c(`${p}b`, 'B', 300, MAIN[i] + 13), c(`${p}e`, 'E', 460, MAIN[i] + 13),
      c(`${p}c`, 'C', 400, FEAT[i] + 13), c(`${p}d`, 'D', 540, FEAT[i] + 13),
    ]),
    c('mm', 'Merge', 720, MAIN[0] + 13, true),
    c('rc2', 'C′', 640, MAIN[1] + 13, true), c('rd2', 'D′', 800, MAIN[1] + 13, true),
    c('ss', 'C+D', 720, MAIN[2] + 13, true),
  ],
  edges: [
    ...['m', 'r', 's'].flatMap((p, i) => branch(p, i)),
    r('mem', 'me', 'mm', { hidden: true }), r('mdm', 'md', 'mm', { fromSide: 'right', toSide: 'bottom', route: [[752, FEAT[0] + 35]], hidden: true }),
    r('rec', 're', 'rc2', { hidden: true }), r('rc2d2', 'rc2', 'rd2', { hidden: true }),
    r('ses', 'se', 'ss', { hidden: true }),
  ],
  steps: [
    {
      id: 'start', title: 'The starting point',
      caption: 'Each row shows the same situation. You branched from main at B and made commits C and D. Meanwhile someone else added E to main. Now your feature is ready, and there are three common ways to bring it into main.',
      actions: [{ do: 'highlight', target: ['mc', 'md', 'rc', 'rd', 'sc', 'sd'] }],
    },
    {
      id: 'merge', title: 'Merge: join the two histories',
      caption: 'git merge creates a new merge commit with two parents, E and D. Nothing is rewritten: C and D keep their original hashes and dates, and the graph shows exactly how the work happened, branch and all.',
      actions: [{ do: 'show', target: 'mm' }, { do: 'draw', edge: 'mem', at: 300 }, { do: 'draw', edge: 'mdm', at: 600 }, { do: 'badge', target: 'mm', text: 'two parents', tone: 'ok', at: 1100 }],
    },
    {
      id: 'merge-trade', title: 'Merge: true but busy',
      caption: 'Merging is always safe, even on shared branches, and it’s easy to undo the whole feature by reverting the merge commit. The cost is a history full of side branches and merge commits, which some teams find harder to read.',
      actions: [{ do: 'highlight', target: ['mm', 'mc', 'md'], colour: 'lime' }, { do: 'dim', except: ['ma', 'mb', 'me', 'mc', 'md', 'mm', 'mab', 'mbe', 'mbc', 'mcd', 'mem', 'mdm'] }],
    },
    {
      id: 'rebase', title: 'Rebase: replay on top',
      caption: 'git rebase main takes C and D and replays them after E, as if you had started from E. They become new commits, C′ and D′, with new hashes; the originals are dropped from the branch. Main can then fast-forward: one straight line, no merge commit.',
      actions: [{ do: 'hide', target: ['rc', 'rd', 'rbc', 'rcd'] }, { do: 'show', target: ['rc2', 'rd2'], at: 400 }, { do: 'draw', edge: 'rec', at: 400 }, { do: 'draw', edge: 'rc2d2', at: 800 }, { do: 'badge', target: 'rd2', text: 'new hashes', tone: 'warn', at: 1200 }],
    },
    {
      id: 'rebase-rule', title: 'Rebase: the one rule',
      caption: 'Don’t rebase commits other people have already built on: their copies still have C and D, and the histories no longer match. Rebasing your own branch is fine; if it was pushed, push again with git push --force-with-lease, which won’t overwrite others’ work.',
      actions: [{ do: 'badge', target: 'rc2', text: '--force-with-lease', tone: 'warn' }, { do: 'highlight', target: ['rc2', 'rd2'], colour: 'amber' }],
    },
    {
      id: 'squash', title: 'Squash: one commit for the feature',
      caption: 'A squash merge (git merge --squash, or Squash and merge on GitHub and GitLab) adds all the branch’s changes to main as one new commit. Main stays tidy, one commit per pull request, but the individual steps C and D aren’t in main’s history.',
      actions: [{ do: 'show', target: 'ss' }, { do: 'draw', edge: 'ses', at: 300 }, { do: 'hide', target: ['sc', 'sd', 'sbc', 'scd'], at: 600 }, { do: 'badge', target: 'ss', text: 'one commit per PR', tone: 'ok', at: 1000 }],
    },
    {
      id: 'choose', title: 'Which to use',
      caption: 'Most teams pick one rule and set it on the repository. Squash suits small pull requests and a clean main. Rebase suits people who craft tidy commits. Merge commits suit long-lived or shared branches where the real history matters.',
      actions: [{ do: 'highlight', target: ['mm', 'rd2', 'ss'], colour: 'lime' }],
    },
    {
      id: 'undo', title: 'Undoing a mistake',
      caption: 'Git keeps a log of where each branch pointed: git reflog shows it, and git reset to an earlier entry recovers from a bad rebase. To undo a merge already on main, git revert -m 1 creates a commit that reverses it without rewriting history.',
      actions: [{ do: 'badge', target: 'mm', text: 'git revert -m 1', tone: 'ok' }, { do: 'badge', target: 'rd2', text: 'git reflog', tone: 'ok', at: 400 }],
    },
  ],
  related: { tools: ['gitignore-generator'], walkthroughs: ['git-branching-strategies', 'cicd-pipeline-stages'] },
}
