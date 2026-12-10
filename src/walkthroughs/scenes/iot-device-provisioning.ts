import type { Scene } from '../types'

/**
 * No. 182 (handoff part 2 §3.12, no. 173): zero-touch device provisioning at scale: a unique identity at the
 * factory, first-boot attestation with X.509 to a provisioning service, an enrolment group, allocation to a
 * regional hub, and revocation. Generic, with Azure DPS and AWS IoT fleet provisioning as examples.
 */
const B = { w: 180, h: 80 }
export const iotDeviceProvisioning: Scene = {
  slug: 'iot-device-provisioning',
  title: 'IoT device provisioning at scale',
  summary: 'How thousands of devices get a cloud identity with nobody typing keys: a certificate made at the factory, a first-boot call to a provisioning service, an enrolment group that trusts the batch, allocation to the right hub, and revoking one device.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'cloud', kind: 'archimate:grouping', label: 'Cloud', x: 450, y: 30, w: 730, h: 570 }],
  nodes: [
    { id: 'fac', kind: 'archimate:facility', label: 'Factory', sublabel: 'HSM signs device certs', x: 20, y: 60, ...B },
    { id: 'dev', kind: 'archimate:device', label: 'Gateway SN-04471', sublabel: 'key in secure element', x: 20, y: 300, ...B },
    { id: 'ca', kind: 'archimate:artifact', label: 'Intermediate CA cert', sublabel: 'Contoso devices 2027', x: 230, y: 60, w: 190, h: 80 },
    { id: 'dps', kind: 'archimate:technology-service', label: 'Provisioning service', sublabel: 'one global endpoint', x: 490, y: 300, w: 200, h: 80, hidden: true },
    { id: 'grp', kind: 'archimate:data-object', label: 'Enrolment group', sublabel: 'trusts the CA · tags · config', x: 490, y: 90, w: 200, h: 80, hidden: true },
    { id: 'hubA', kind: 'archimate:system-software', label: 'IoT hub', sublabel: 'UK South', x: 800, y: 200, ...B, hidden: true },
    { id: 'hubB', kind: 'archimate:system-software', label: 'IoT hub', sublabel: 'North Europe', x: 880, y: 430, ...B, hidden: true },
    { id: 'reg', kind: 'archimate:data-object', label: 'Device registry', sublabel: 'SN-04471 · twin', x: 990, y: 200, w: 170, h: 80, hidden: true },
  ],
  edges: [
    { id: 'f-d', from: 'fac', to: 'dev', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'unique cert' },
    { id: 'ca-g', from: 'ca', to: 'grp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[455, 100], [455, 130]], text: 'upload CA', hidden: true },
    { id: 'd-p', from: 'dev', to: 'dps', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'first boot', hidden: true },
    { id: 'p-g', from: 'dps', to: 'grp', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'p-A', from: 'dps', to: 'hubA', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[745, 340], [745, 240]], hidden: true },
    { id: 'p-B', from: 'dps', to: 'hubB', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[745, 340], [745, 470]], hidden: true },
    { id: 'A-r', from: 'hubA', to: 'reg', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'd-A', from: 'dev', to: 'hubA', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', offset: [0, -60], route: [[110, 570], [830, 570]], text: 'MQTT over TLS', hidden: true },
  ],
  steps: [
    {
      id: 'factory', title: 'An identity made at the factory',
      caption: 'On the production line each gateway generates a private key inside its secure element. The factory’s CA signs a certificate for its serial number. The key never leaves the chip.',
      actions: [{ do: 'packet', edge: 'f-d', label: 'cert for SN-04471' }, { do: 'badge', target: 'dev', text: 'Unique identity', tone: 'ok', at: 800 }],
    },
    {
      id: 'enrol', title: 'Trust the batch, not each device',
      caption: 'Instead of registering 20,000 devices one by one, the team uploads the intermediate CA once and creates an enrolment group. Any device with a cert from that CA is allowed to provision.',
      actions: [{ do: 'show', target: ['grp', 'ca-g'] }, { do: 'packet', edge: 'ca-g', label: 'CA cert' }],
    },
    {
      id: 'boot', title: 'First boot',
      caption: 'Installed on site and powered up, the gateway knows only one thing: the provisioning service’s global address. It connects using its certificate, with mutual TLS.',
      actions: [{ do: 'show', target: ['dps', 'd-p'] }, { do: 'packet', edge: 'd-p', label: 'register' }],
    },
    {
      id: 'attest', title: 'Attestation',
      caption: 'The service checks the certificate chains to the enrolment group’s CA and that the device proved it holds the private key. Revoked or unknown chains are refused.',
      actions: [{ do: 'show', target: 'p-g' }, { do: 'packet', edge: 'p-g', label: 'chain check' }, { do: 'badge', target: 'dps', text: 'Chain valid', tone: 'ok', at: 800 }],
    },
    {
      id: 'allocate', title: 'Allocate to a hub',
      caption: 'An allocation policy picks the hub: lowest latency, evenly weighted, or custom logic. This UK device goes to UK South. The same firmware works in every region.',
      actions: [{ do: 'show', target: ['hubA', 'hubB', 'p-A', 'p-B'] }, { do: 'packet', edge: 'p-A', label: 'closest' }, { do: 'highlight', target: 'hubA', colour: 'cyan', at: 600 }],
    },
    {
      id: 'register', title: 'Registered and configured',
      caption: 'The service creates the device in that hub’s registry with the group’s tags and initial settings, then tells the device which hub to use. It now connects there directly.',
      actions: [{ do: 'show', target: ['reg', 'A-r', 'd-A'] }, { do: 'packet', edge: 'A-r', label: 'create' }, { do: 'packet', edge: 'd-A', label: 'connect', at: 800 }],
    },
    {
      id: 'revoke', title: 'Revoke one device',
      caption: 'A gateway is stolen. Disabling its individual registration, or revoking its certificate, stops it provisioning again; disabling it in the hub cuts the current connection. The other 19,999 carry on.',
      actions: [{ do: 'badge', target: 'dev', text: 'Revoked', tone: 'fail' }, { do: 'badge', target: 'reg', text: 'Disabled', tone: 'fail', at: 500 }],
    },
  ],
  transcript: 'Zero-touch provisioning as described in the Azure IoT Hub Device Provisioning Service documentation (enrolment groups, X.509 attestation, allocation policies) and AWS IoT Core fleet provisioning, explained in our own words. Company, serial numbers and regions are fictional or illustrative.',
  related: { tools: ['iot-provisioning-helper', 'iot-platform-cost', 'ssl-certificate-csr-toolkit'], articles: ['iot-device-provisioning-certificates', 'azure-iot-hub-vs-aws-iot-core-cost'], walkthroughs: ['mqtt-publish-subscribe', 'pki-certificate-chain', 'digital-twin-telemetry'] },
}
