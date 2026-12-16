import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a Java app moves from JDK 17 to JDK 25 LTS, scanned and tested first. Generic notation. */
export const javaUpgradeScene: Scene = {
  slug: 'guide-java-upgrade',
  title: 'JDK 17 to JDK 25 LTS',
  summary: 'The app’s jar is scanned with jdeprscan and jdeps, JDK 25 is installed beside JDK 17, the app runs and its tests pass on 25, and the service switches over with JDK 17 kept for rollback.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:server', label: 'JDK 17', sublabel: 'Oracle Premier Support ended Sep 2026', x: 40, y: 200, w: 270, h: 104 },
    { id: 'app', kind: 'net:client', label: '{{app}}.jar', sublabel: 'jdeprscan · jdeps', x: 445, y: 90, w: 270, h: 104 },
    { id: 'tests', kind: 'net:server', label: 'Test server', sublabel: 'run and test on 25', x: 445, y: 330, w: 270, h: 104 },
    { id: 'new', kind: 'net:server', label: 'JDK 25 LTS', sublabel: 'supported to Sep 2030 or later', x: 860, y: 200, w: 260, h: 104 },
  ],
  edges: [
    { id: 's', from: 'app', to: 'old', kind: 'net:flow', route: 'straight', text: 'scan for removals' },
    { id: 't', from: 'tests', to: 'new', kind: 'net:flow', route: 'straight', text: 'tests pass' },
    { id: 'm', from: 'app', to: 'new', kind: 'net:flow', route: 'straight', text: 'switch service' },
  ],
  steps: [
    { id: 'scan', title: 'Scan the jar', caption: 'jdeprscan --release 25 --for-removal and jdeps --jdk-internals list the code to fix.', actions: [{ do: 'packet', edge: 's', label: 'scan' }] },
    { id: 'test', title: 'Run and test on 25', caption: 'Run the app on JDK 25, watch for new warnings, and run the tests with updated build tools.', actions: [{ do: 'packet', edge: 't', label: 'tests' }] },
    { id: 'move', title: 'Switch the service', caption: 'Point ExecStart at JDK 25 and restart; keep JDK 17 installed for rollback.', actions: [{ do: 'packet', edge: 'm', label: 'switch' }, { do: 'badge', target: 'new', text: 'LTS', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
