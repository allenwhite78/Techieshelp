import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a web app from Tomcat 9.0 (javax) to Tomcat 10.1 (jakarta) on a new server, Tomcat 9 kept for rollback. Generic notation. */
export const tomcatUpgradeScene: Scene = {
  slug: 'guide-tomcat-upgrade',
  title: 'Tomcat 9 to Tomcat 10.1',
  summary: 'Convert the app from javax to jakarta, deploy it on a new Tomcat 10.1 server, then move users across with Tomcat 9 kept for rollback.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'tc9', kind: 'net:server', label: 'Tomcat 9.0', sublabel: 'javax · support ends 31 Mar 2027', x: 40, y: 90, w: 280, h: 104 },
    { id: 'tool', kind: 'net:server', label: 'javax2jakarta', sublabel: 'migration tool for Jakarta EE', x: 445, y: 90, w: 270, h: 104 },
    { id: 'tc10', kind: 'net:server', label: '{{newHost}}', sublabel: 'Tomcat 10.1 · jakarta', x: 860, y: 90, w: 260, h: 104 },
    { id: 'users', kind: 'net:cloud', label: 'Users', sublabel: 'load balancer or DNS', x: 860, y: 320, w: 260, h: 104 },
  ],
  edges: [
    { id: 'w', from: 'tc9', to: 'tool', kind: 'net:flow', route: 'straight', text: 'WAR' },
    { id: 'c', from: 'tool', to: 'tc10', kind: 'net:flow', route: 'straight', text: 'converted WAR' },
    { id: 'u', from: 'users', to: 'tc10', kind: 'net:flow', route: 'straight', text: 'switch' },
  ],
  steps: [
    { id: 'convert', title: 'Convert the app', caption: 'Tomcat 10.1 uses jakarta.* packages, so the javax app is converted (or rebuilt) first.', actions: [{ do: 'packet', edge: 'w', label: 'app.war' }] },
    { id: 'deploy', title: 'Deploy on Tomcat 10.1', caption: 'A new server with Java 11 or later; settings made again, not copied.', actions: [{ do: 'packet', edge: 'c', label: 'jakarta' }] },
    { id: 'switch', title: 'Move users across', caption: 'Once the tests pass, switch traffic. Tomcat 9 stays until you retire it.', actions: [{ do: 'packet', edge: 'u', label: 'HTTP' }, { do: 'badge', target: 'tc10', text: 'live', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
