import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 3: Terraform on a runner, as a role with a state-only policy, stores state in a versioned S3 bucket and locks it with a .tflock object. AWS icons. */
const N = { w: 180, h: 104 }
export const terraformS3StateScene: Scene = {
  slug: 'guide-terraform-s3-state',
  title: 'Terraform state in S3 with native locking',
  summary: 'Terraform runs on an admin workstation or pipeline runner as a role whose policy covers only the state key and its lock file. During a run it writes a .tflock object, reads and writes the state, and every write becomes a new version in the bucket.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'acct', kind: 'aws:grp-account', label: 'Account {{accountId}}', x: 360, y: 30, w: 760, h: 420 }],
  nodes: [
    { id: 'runner', kind: 'aws:server', label: 'Terraform', sublabel: 'workstation or runner', x: 60, y: 180, ...N },
    { id: 'second', kind: 'aws:users', label: 'A second run', sublabel: 'at the same time', x: 60, y: 340, ...N, hidden: true },
    { id: 'iam', kind: 'aws:role', label: '{{tfRole}}', sublabel: '{{policyName}}', x: 420, y: 180, ...N },
    { id: 'bucket', kind: 'aws:s3', label: '{{bucket}}', sublabel: 'versioned · private · encrypted', x: 820, y: 180, w: 240, h: 104 },
  ],
  edges: [
    { id: 'run-iam', from: 'runner', to: 'iam', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'assume' },
    { id: 'iam-bucket', from: 'iam', to: 'bucket', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'state + .tflock' },
    { id: 'second-bucket', from: 'second', to: 'bucket', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', route: [[940, 392]], hidden: true },
  ],
  steps: [
    { id: 'lock', title: 'Lock, then read state', caption: 'Terraform assumes {{tfRole}}, writes {{stateKey}}.tflock to take the lock, and reads the current state.', actions: [{ do: 'packet', edge: 'run-iam', label: 'assume', at: 200 }, { do: 'packet', edge: 'iam-bucket', label: 'lock', at: 900 }, { do: 'badge', target: 'bucket', text: 'locked', tone: 'warn', at: 1500 }] },
    { id: 'blocked', title: 'A second run is refused', caption: 'Another run can’t take the lock while the first holds it, so the two never write state at once.', actions: [{ do: 'show', target: ['second', 'second-bucket'] }, { do: 'packet', edge: 'second-bucket', label: 'lock?', colour: 'rose', at: 400 }, { do: 'badge', target: 'second', text: 'lock error', tone: 'fail', at: 1500 }] },
    { id: 'version', title: 'Every write is a version', caption: 'When the run finishes, the new state is a new version of the object and the lock is removed. Earlier versions stay for recovery.', actions: [{ do: 'packet', edge: 'iam-bucket', label: 'state', at: 300 }, { do: 'badge', target: 'bucket', text: 'new version', tone: 'ok', at: 1200 }] },
  ],
  related: { walkthroughs: ['iac-plan-apply-drift'] },
}
