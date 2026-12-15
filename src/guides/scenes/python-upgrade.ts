import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a Python app moves from a 3.10 virtual environment to a new 3.13 one, tested first. Generic notation. */
export const pythonUpgradeScene: Scene = {
  slug: 'guide-python-upgrade',
  title: 'Python 3.10 to Python 3.13',
  summary: 'The app’s tests run in development mode to show deprecation warnings, a new 3.13 virtual environment is built from pip freeze beside the old one, the tests pass on 3.13, and the service switches over with the old environment kept for rollback.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:server', label: 'venv on Python 3.10', sublabel: 'end of life 1 Oct 2026', x: 40, y: 200, w: 270, h: 104 },
    { id: 'app', kind: 'net:client', label: '{{app}}', sublabel: 'tests with python -X dev', x: 445, y: 90, w: 270, h: 104 },
    { id: 'reqs', kind: 'net:database', label: 'requirements-310.txt', sublabel: 'pip freeze', x: 445, y: 330, w: 270, h: 104 },
    { id: 'new', kind: 'net:server', label: 'venv-313 on Python 3.13', sublabel: 'security fixes to Oct 2029', x: 860, y: 200, w: 260, h: 104 },
  ],
  edges: [
    { id: 't', from: 'app', to: 'old', kind: 'net:flow', route: 'straight', text: 'find deprecations' },
    { id: 'r', from: 'reqs', to: 'new', kind: 'net:flow', route: 'straight', text: 'pip install -r, pip check' },
    { id: 'm', from: 'app', to: 'new', kind: 'net:flow', route: 'straight', text: 'tests pass' },
  ],
  steps: [
    { id: 'find', title: 'Find deprecated code', caption: 'Run the tests with python -X dev on 3.10 and fix every DeprecationWarning.', actions: [{ do: 'packet', edge: 't', label: 'tests' }] },
    { id: 'build', title: 'Build the 3.13 environment', caption: 'Create a new venv with Python 3.13, install the frozen requirements and run pip check.', actions: [{ do: 'packet', edge: 'r', label: 'install' }] },
    { id: 'move', title: 'Switch the service', caption: 'With the tests passing on 3.13, point the service at the new environment; keep the old one for rollback.', actions: [{ do: 'packet', edge: 'm', label: 'switch' }, { do: 'badge', target: 'new', text: '3.13', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
