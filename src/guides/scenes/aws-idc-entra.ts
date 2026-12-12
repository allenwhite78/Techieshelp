import type { Scene } from '../../walkthroughs/types'

/** G3 core: Microsoft Entra ID as the identity source for AWS IAM Identity Center. SAML for sign-in, SCIM for users and groups, permission sets assigned to provisioned groups. AWS and Azure icons. */
const N = { w: 170, h: 104 }
export const awsIdcEntraScene: Scene = {
  slug: 'guide-aws-idc-entra',
  title: 'Entra ID signing people in to AWS IAM Identity Center',
  summary: 'Entra ID’s AWS IAM Identity Center app pushes users and an AWS admins group to Identity Center over SCIM, and signs people in over SAML. Identity Center gives the provisioned group a permission set on an AWS account, while the root user stays outside the chain as the way back.',
  category: 'identity-security',
  notation: 'aws',
  canvas: { w: 1200, h: 560 },
  groups: [{ id: 'aws', kind: 'aws:grp-cloud', label: 'AWS organisation', x: 560, y: 20, w: 620, h: 520 }],
  nodes: [
    { id: 'user', kind: 'azure:users', label: '{{testUser}}', sublabel: 'member of {{groupName}}', x: 40, y: 40, ...N },
    { id: 'group', kind: 'azure:users', label: '{{groupName}}', sublabel: 'Entra group', x: 40, y: 250, ...N, hidden: true },
    { id: 'entraApp', kind: 'azure:enterprise-apps', label: 'AWS IAM Identity Center app', sublabel: 'Entra ID', x: 300, y: 140, w: 200, h: 104, hidden: true },
    { id: 'idc', kind: 'aws:identity-center', label: 'IAM Identity Center', sublabel: '{{region}}', x: 620, y: 140, ...N },
    { id: 'account', kind: 'aws:role', label: 'Account {{accountId}}', sublabel: '{{permissionSet}} role', x: 920, y: 140, ...N, hidden: true },
    { id: 'root', kind: 'aws:users', label: 'Root user', sublabel: 'MFA, the way back', x: 920, y: 380, ...N },
  ],
  edges: [
    { id: 'app-idc-saml', from: 'entraApp', to: 'idc', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'SAML', hidden: true },
    { id: 'group-app', from: 'group', to: 'entraApp', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', text: 'assigned', hidden: true },
    { id: 'app-idc-scim', from: 'entraApp', to: 'idc', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[400, 320], [705, 320]], text: 'SCIM', hidden: true },
    { id: 'idc-account', from: 'idc', to: 'account', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'permission set', hidden: true },
    { id: 'user-app', from: 'user', to: 'entraApp', kind: 'net:flow', fromSide: 'right', toSide: 'top', text: 'sign in + MFA', hidden: true },
  ],
  steps: [
    { id: 'before', title: 'A way back first', caption: 'Before touching sign-in, check the root user works with MFA and that each Identity Center user name matches an Entra sign-in name.', actions: [{ do: 'badge', target: 'root', text: 'Tested', tone: 'ok', sticky: true }] },
    { id: 'saml', title: 'Entra becomes the identity source', caption: 'The Entra gallery app and Identity Center swap SAML metadata. After you type ACCEPT, Identity Center sends everyone to Entra to sign in.', actions: [{ do: 'show', target: ['entraApp', 'app-idc-saml'] }] },
    { id: 'scim', title: 'SCIM creates the users', caption: 'Entra’s provisioning service uses the SCIM endpoint and token to create the assigned group and its direct members in Identity Center, then syncs every 40 minutes.', actions: [{ do: 'show', target: ['group', 'group-app', 'app-idc-scim'] }, { do: 'packet', edge: 'app-idc-scim', label: 'users, groups', at: 500 }] },
    { id: 'assign', title: 'Access follows the group', caption: 'Identity Center gives the provisioned {{groupName}} group the {{permissionSet}} permission set on account {{accountId}}.', actions: [{ do: 'show', target: ['account', 'idc-account'] }] },
    { id: 'signin', title: 'Signing in', caption: 'A user signs in to Entra with MFA, Entra sends a SAML assertion whose Name ID matches the user name, and the access portal shows the account.', actions: [{ do: 'show', target: 'user-app' }, { do: 'packet', edge: 'user-app', label: 'MFA', at: 300 }, { do: 'packet', edge: 'app-idc-saml', label: 'assertion', colour: 'lime', at: 1200 }, { do: 'packet', edge: 'idc-account', label: 'temp creds', colour: 'lime', at: 2100 }] },
    { id: 'token', title: 'One year on', caption: 'The SCIM token lasts a year. Rotate it before it expires, or new starters get no access and leavers keep theirs.', actions: [{ do: 'badge', target: 'entraApp', text: 'Token: rotate yearly', tone: 'warn', sticky: true }] },
  ],
  related: {},
}
