import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 4: a self-managed GitLab Runner polls GitLab for tagged jobs and runs each in an unprivileged container. Network notation. */
export const gitlabRunnerScene: Scene = {
  slug: 'guide-gitlab-runner',
  title: 'A GitLab Runner with the Docker executor',
  summary: 'The runner on your Ubuntu server connects out to GitLab and asks for jobs carrying its tag. Each job runs in a new, unprivileged container from the job’s image, and the result goes back to GitLab. No inbound ports are opened.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'host', kind: 'trust-boundary', label: '{{runnerHost}}', x: 560, y: 30, w: 560, h: 420 }],
  nodes: [
    { id: 'gitlab', kind: 'net:cloud', label: 'GitLab', sublabel: '{{gitlabUrl}}', x: 60, y: 180, w: 240, h: 104 },
    { id: 'runner', kind: 'net:server', label: 'GitLab Runner', sublabel: 'tag {{runnerTag}} · docker', x: 620, y: 180, w: 220, h: 104 },
    { id: 'job', kind: 'net:server', label: 'Job container', sublabel: 'alpine:latest · unprivileged', x: 880, y: 180, w: 220, h: 104 },
  ],
  edges: [
    { id: 'runner-gitlab', from: 'runner', to: 'gitlab', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'HTTPS out' },
    { id: 'runner-job', from: 'runner', to: 'job', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    { id: 'poll', title: 'The runner asks for work', caption: 'The runner connects out to GitLab with its authentication token and picks up jobs tagged {{runnerTag}}.', actions: [{ do: 'packet', edge: 'runner-gitlab', label: 'jobs?', at: 300 }] },
    { id: 'run', title: 'Each job in a fresh container', caption: 'The Docker executor starts a new unprivileged container from the job’s image and runs the script in it.', actions: [{ do: 'packet', edge: 'runner-job', label: 'run', at: 300 }, { do: 'badge', target: 'job', text: 'passed', tone: 'ok', at: 1300 }] },
  ],
  related: { walkthroughs: ['container-build-deploy'] },
}
