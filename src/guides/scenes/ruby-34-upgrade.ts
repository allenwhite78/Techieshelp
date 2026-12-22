import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a Bundler-managed app from Ruby 3.3 to 3.4, with both installed side by side. Generic notation. */
export const ruby34UpgradeScene: Scene = {
  slug: 'guide-ruby-34',
  title: 'Ruby 3.3 to 3.4, side by side',
  summary: 'Run the tests on Ruby 3.3 to list the libraries that 3.4 no longer includes by default, add them to the Gemfile, then test and deploy on 3.4 with 3.3 still installed as the way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 300 },
  nodes: [
    { id: 'old', kind: 'net:server', label: 'Ruby 3.3', sublabel: '{{oldVersion}} · stays installed', x: 40, y: 90, w: 270, h: 104 },
    { id: 'gemfile', kind: 'net:client', label: 'Gemfile', sublabel: 'csv, base64 and others', x: 445, y: 90, w: 260, h: 104 },
    { id: 'new', kind: 'net:server', label: 'Ruby 3.4', sublabel: '{{newVersion}}', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'w', from: 'old', to: 'gemfile', kind: 'net:flow', route: 'straight', text: 'warnings' },
    { id: 'i', from: 'gemfile', to: 'new', kind: 'net:flow', route: 'straight', text: 'bundle install' },
  ],
  steps: [
    { id: 'warnings', title: 'List the missing libraries', caption: 'Through bundle exec, Ruby 3.3 warns about each library that 3.4 won’t include by default.', actions: [{ do: 'packet', edge: 'w', label: 'csv' }] },
    { id: 'gemfile', title: 'Add them to the Gemfile', caption: 'This works on 3.3 too, so you can release it first.', actions: [{ do: 'badge', target: 'gemfile', text: 'gems added', tone: 'ok', sticky: true }] },
    { id: 'new', title: 'Test and switch', caption: 'Update the lock file, run the tests on 3.4 and deploy one environment at a time.', actions: [{ do: 'packet', edge: 'i', label: '3.4' }, { do: 'badge', target: 'new', text: 'tests pass', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
