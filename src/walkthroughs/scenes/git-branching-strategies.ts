import type { Scene } from '../types'
import type { Edge, Node } from '../types'

/**
 * Trunk-based development (short-lived branches merged to main at least daily, feature flags, release from main)
 * versus GitFlow (main + develop, feature, release and hotfix branches; Vincent Driessen, 2010). In 2020
 * Driessen added a note that GitFlow is a poor fit for continuously delivered software.
 */
const c = (id: string, label: string, x: number, y: number, hidden = true): Node => ({ id, kind: 'c4:component', label, x, y, w: 64, h: 44, hidden })
const r = (id: string, from: string, to: string, opts: Partial<Edge> = {}): Edge => ({ id, from, to, kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true, ...opts })
const lane = (id: string, label: string, y: number, h = 70) => ({ id, kind: 'zone' as const, label, x: 20, y, w: 1160, h })

export const gitBranchingStrategies: Scene = {
  slug: 'git-branching-strategies',
  title: 'Git branching: trunk-based vs GitFlow',
  summary: 'Two ways to organise branches: trunk-based development with tiny, short-lived branches, and GitFlow with long-lived develop, release and hotfix branches, and when each fits.',
  category: 'developer',
  notation: 'c4',
  canvas: { w: 1200, h: 700 },
  groups: [
    lane('l-main', 'Trunk-based · main', 20, 80), lane('l-short', 'short-lived branch', 105, 70),
    lane('g-main', 'GitFlow · main', 250), lane('g-hot', 'hotfix/*', 330), lane('g-rel', 'release/*', 410), lane('g-dev', 'develop', 490), lane('g-feat', 'feature/*', 570),
  ],
  nodes: [
    c('t1', 'A', 160, 38, false), c('t2', 'B', 360, 38, false), c('t3', 'D', 620, 38), c('t4', 'E', 860, 38), c('tag', 'v42', 1060, 38),
    c('b1', 'C', 480, 118),
    c('gm1', 'v0.9', 160, 263), c('gm2', 'v1.0', 820, 263), c('gm3', 'v1.0.1', 1040, 263),
    c('gh1', 'fix', 930, 343),
    c('gr1', 'RC', 700, 423),
    c('gd1', 'dev', 260, 503), c('gd2', 'merge', 560, 503), c('gd3', 'back', 880, 503), c('gd4', 'back', 1100, 503),
    c('gf1', 'feat', 400, 583),
  ],
  edges: [
    r('m1', 't1', 't2', { hidden: false }), r('m2', 't2', 't3'), r('m3', 't3', 't4'), r('m4', 't4', 'tag'),
    r('br', 't2', 'b1', { fromSide: 'bottom', toSide: 'left', route: [[392, 140]] }), r('mg', 'b1', 't3', { fromSide: 'right', toSide: 'bottom', route: [[652, 140]] }),
    r('g1', 'gm1', 'gd1', { fromSide: 'bottom', toSide: 'left', route: [[192, 525]] }),
    r('g2', 'gd1', 'gf1', { fromSide: 'bottom', toSide: 'left', route: [[292, 605]] }),
    r('g3', 'gf1', 'gd2', { fromSide: 'right', toSide: 'bottom', route: [[592, 605]] }),
    r('g4', 'gd2', 'gr1', { fromSide: 'top', toSide: 'left', route: [[592, 445]] }),
    r('g5', 'gr1', 'gm2', { fromSide: 'top', toSide: 'left', route: [[732, 285]] }),
    r('g6', 'gr1', 'gd3', { fromSide: 'bottom', toSide: 'left', route: [[732, 525]] }),
    r('g7', 'gm2', 'gh1', { fromSide: 'bottom', toSide: 'left', offset: [20, 0], route: [[872, 365]] }),
    r('g8', 'gh1', 'gm3', { fromSide: 'top', toSide: 'left', route: [[962, 285]] }),
    r('g9', 'gh1', 'gd4', { fromSide: 'right', toSide: 'top', route: [[1132, 365]] }),
  ],
  steps: [
    {
      id: 'question', title: 'How long should branches live?',
      caption: 'Every team using Git has to decide how work flows into the main branch. The two best-known answers differ mostly in one thing: how long code lives on a branch before it’s merged.',
      actions: [{ do: 'highlight', target: ['t1', 't2'] }],
    },
    {
      id: 'trunk', title: 'Trunk-based: small changes to main',
      caption: 'In trunk-based development everyone integrates into main, often several times a day. A change goes on a branch that lives for hours, passes CI and review, and is merged.',
      actions: [{ do: 'show', target: 'b1' }, { do: 'draw', edge: 'br', at: 200 }, { do: 'draw', edge: 'mg', at: 900 }, { do: 'show', target: 't3', at: 1300 }, { do: 'draw', edge: 'm2', at: 1300 }],
    },
    {
      id: 'flags', title: 'Releasable at all times',
      caption: 'Unfinished features are merged but switched off with feature flags, so main can be released at any moment. Releases are tagged straight from main, often by the pipeline on every merge.',
      actions: [{ do: 'show', target: ['t4', 'tag'] }, { do: 'draw', edge: 'm3', at: 200 }, { do: 'draw', edge: 'm4', at: 600 }, { do: 'badge', target: 'tag', text: 'Release', tone: 'ok', at: 1200 }],
    },
    {
      id: 'gitflow', title: 'GitFlow: main and develop',
      caption: 'GitFlow keeps two long-lived branches. main holds only released versions; develop is where finished features are integrated for the next release.',
      actions: [{ do: 'show', target: ['gm1', 'gd1'] }, { do: 'draw', edge: 'g1', at: 400 }],
    },
    {
      id: 'feature', title: 'Feature branches off develop',
      caption: 'Each feature gets its own branch from develop and is merged back when complete, which can take days or weeks. Long-lived branches drift apart, so merges get harder the longer they wait.',
      actions: [{ do: 'show', target: 'gf1' }, { do: 'draw', edge: 'g2', at: 200 }, { do: 'show', target: 'gd2', at: 900 }, { do: 'draw', edge: 'g3', at: 900 }, { do: 'badge', target: 'gd2', text: 'Merge conflicts?', tone: 'warn', at: 1600 }],
    },
    {
      id: 'release', title: 'A release branch to stabilise',
      caption: 'When develop has enough for a release, a release branch is cut. Only fixes go in while it’s tested. It’s then merged into main and tagged v1.0, and merged back into develop.',
      actions: [
        { do: 'show', target: 'gr1' }, { do: 'draw', edge: 'g4', at: 200 },
        { do: 'show', target: 'gm2', at: 900 }, { do: 'draw', edge: 'g5', at: 900 }, { do: 'show', target: 'gd3', at: 1400 }, { do: 'draw', edge: 'g6', at: 1400 },
      ],
    },
    {
      id: 'hotfix', title: 'Hotfixes from main',
      caption: 'An urgent bug in v1.0 is fixed on a hotfix branch taken from main, released as v1.0.1, and merged into develop too so the fix isn’t lost in the next release.',
      actions: [
        { do: 'show', target: 'gh1' }, { do: 'draw', edge: 'g7', at: 200 },
        { do: 'show', target: 'gm3', at: 900 }, { do: 'draw', edge: 'g8', at: 900 }, { do: 'show', target: 'gd4', at: 1400 }, { do: 'draw', edge: 'g9', at: 1400 },
      ],
    },
    {
      id: 'choose', title: 'Which fits your team',
      caption: 'For web services deployed continuously, trunk-based development is the usual choice and suits CI/CD best. GitFlow fits software shipped as numbered versions with several releases supported at once. Its author now says the same.',
      actions: [{ do: 'highlight', target: ['tag', 'gm2', 'gm3'], colour: 'lime' }],
    },
  ],
  related: { tools: [], articles: [], walkthroughs: ['cicd-pipeline-stages', 'blue-green-vs-canary'] },
}
