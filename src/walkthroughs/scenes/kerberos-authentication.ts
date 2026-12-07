import type { Scene } from '../types'

/**
 * Kerberos authentication, drawn in ArchiMate 3.2 notation.
 * Accuracy notes for reviewers: pre-authentication is PA-ENC-TIMESTAMP with the user's long-term key;
 * the TGT is encrypted with the krbtgt key; the service ticket with the key of the account that owns
 * the SPN (FS01$ for cifs/fs01); default clock skew is 5 minutes; the AP exchange rides inside SMB
 * session setup (SPNEGO). Names and hosts are fictional (contoso.com).
 */
export const kerberosAuthentication: Scene = {
  slug: 'kerberos-authentication',
  title: 'Kerberos authentication, step by step',
  summary: 'How a Windows domain sign-in turns into a ticket, and how that ticket opens a file share without sending a password or calling the domain controller again.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 720 },
  groups: [{ id: 'realm', kind: 'archimate:grouping', label: 'Kerberos realm: CONTOSO.COM', x: 255, y: 40, w: 915, h: 650 }],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Alex (user)', x: 40, y: 300, w: 165, h: 70 },
    { id: 'ws', kind: 'archimate:device', label: 'Workstation PC01', x: 290, y: 295, w: 190, h: 80 },
    { id: 'dc', kind: 'archimate:node', label: 'Domain controller DC01', x: 620, y: 80, w: 520, h: 270, container: true },
    { id: 'as', kind: 'archimate:system-software', label: 'KDC: Authentication Service (AS)', x: 650, y: 140, w: 215, h: 80 },
    { id: 'tgs', kind: 'archimate:system-software', label: 'KDC: Ticket Granting Service (TGS)', x: 895, y: 140, w: 215, h: 80 },
    { id: 'fs', kind: 'archimate:node', label: 'File server FS01', x: 620, y: 430, w: 520, h: 220, container: true },
    { id: 'share', kind: 'archimate:technology-service', label: 'File share \\\\fs01\\projects', x: 735, y: 510, w: 290, h: 80 },
  ],
  edges: [
    { id: 'use', from: 'user', to: 'ws', kind: 'archimate:association', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'as-req', from: 'ws', to: 'as', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-12, -8], route: [[545, 323], [545, 172]], hidden: true },
    { id: 'as-rep', from: 'as', to: 'ws', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', offset: [8, 12], route: [[600, 188], [600, 347]], hidden: true },
    { id: 'tgs-req', from: 'ws', to: 'tgs', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [35, -22], route: [[420, 252], [980.5, 252]], hidden: true },
    { id: 'tgs-rep', from: 'tgs', to: 'ws', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [22, 65], route: [[1024.5, 276], [450, 276]], hidden: true },
    { id: 'ap-req', from: 'ws', to: 'share', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', offset: [35, -12], route: [[420, 538]], hidden: true },
    { id: 'ap-rep', from: 'share', to: 'ws', kind: 'archimate:flow', fromSide: 'left', toSide: 'bottom', offset: [12, 65], route: [[450, 562]], hidden: true },
  ],
  steps: [
    {
      id: 'sign-in', title: 'Alex signs in',
      caption: 'Alex signs in to PC01 with a domain account. Windows turns the password into a secret key, then uses Kerberos to prove who Alex is without ever sending the password across the network.',
      actions: [{ do: 'draw', edge: 'use' }, { do: 'highlight', target: ['user', 'ws'] }],
    },
    {
      id: 'as-req', title: 'AS-REQ: ask for a ticket-granting ticket',
      caption: 'The workstation asks the KDC’s Authentication Service for a ticket-granting ticket, on port 88. It adds a timestamp encrypted with Alex’s key (pre-authentication), so the request itself proves Alex knows the password.',
      actions: [
        { do: 'draw', edge: 'as-req' },
        { do: 'packet', edge: 'as-req', label: 'AS-REQ', at: 500 },
        { do: 'label', edge: 'as-req', text: 'pre-auth: timestamp', at: 500, pos: 0.55 },
        { do: 'highlight', target: 'as', at: 1800 },
      ],
    },
    {
      id: 'pre-auth', title: 'The KDC checks pre-authentication',
      caption: 'The KDC looks up Alex’s key in Active Directory and decrypts the timestamp. If that works and the time is within the allowed clock skew (5 minutes by default), Alex is authenticated. Replayed or forged requests fail here.',
      actions: [{ do: 'highlight', target: 'as', pulse: true }, { do: 'badge', target: 'as', text: 'Pre-auth OK', tone: 'ok', at: 600 }],
    },
    {
      id: 'as-rep', title: 'AS-REP: a TGT and a session key',
      caption: 'The KDC returns a ticket-granting ticket (TGT) and a session key. The TGT is locked with the krbtgt account’s key, so the workstation can’t read or change it. The session key is locked with Alex’s key, so only PC01 can use it.',
      actions: [
        { do: 'draw', edge: 'as-rep' },
        { do: 'packet', edge: 'as-rep', label: 'TGT', locked: true, colour: 'violet', at: 500 },
        { do: 'packet', edge: 'as-rep', label: 'Session key', colour: 'cyan', at: 900 },
        { do: 'badge', target: 'ws', text: 'TGT cached', tone: 'ok', sticky: true, place: 'top-left', at: 2200 },
      ],
    },
    {
      id: 'open-share', title: 'Alex opens a file share',
      caption: 'Later, Alex opens \\\\fs01\\projects. To use it, PC01 needs a service ticket for the server’s service principal name (SPN), cifs/fs01.contoso.com. It doesn’t need Alex’s password again: it has the TGT.',
      actions: [{ do: 'highlight', target: ['share', 'ws'], colour: 'amber' }],
    },
    {
      id: 'tgs-req', title: 'TGS-REQ: ask for a service ticket',
      caption: 'PC01 sends the TGT, the SPN and an authenticator (a fresh timestamp locked with the session key) to the Ticket Granting Service. The authenticator proves the sender holds the session key, not just a copied TGT.',
      actions: [
        { do: 'draw', edge: 'tgs-req' },
        { do: 'packet', edge: 'tgs-req', label: 'TGT', locked: true, colour: 'violet', at: 500 },
        { do: 'packet', edge: 'tgs-req', label: 'Authenticator', colour: 'cyan', at: 900 },
        { do: 'label', edge: 'tgs-req', text: 'SPN: cifs/fs01', at: 500, pos: 0.6 },
        { do: 'highlight', target: 'tgs', at: 2300 },
      ],
    },
    {
      id: 'tgs-rep', title: 'TGS-REP: a service ticket',
      caption: 'The TGS opens the TGT with the krbtgt key, checks the authenticator and issues a service ticket locked with the key of the account that owns the SPN (the computer account FS01$), plus a new session key for that service.',
      actions: [
        { do: 'draw', edge: 'tgs-rep' },
        { do: 'badge', target: 'tgs', text: 'Ticket issued', tone: 'ok', at: 200 },
        { do: 'packet', edge: 'tgs-rep', label: 'Service ticket', locked: true, colour: 'amber', at: 700 },
      ],
    },
    {
      id: 'ap-req', title: 'AP-REQ: present the ticket',
      caption: 'PC01 presents the service ticket and a new authenticator to the file server, inside the SMB session setup. The domain controller takes no part in this step.',
      actions: [
        { do: 'draw', edge: 'ap-req' },
        { do: 'packet', edge: 'ap-req', label: 'Service ticket', locked: true, colour: 'amber', at: 500 },
        { do: 'packet', edge: 'ap-req', label: 'Authenticator', colour: 'cyan', at: 900 },
        { do: 'highlight', target: 'share', at: 2300 },
      ],
    },
    {
      id: 'validate', title: 'The server validates the ticket itself',
      caption: 'FS01 opens the ticket with its own key, checks the authenticator and reads the PAC: Alex’s user and group SIDs, signed by the KDC. It builds an access token from them and checks the share’s permissions, without calling the DC.',
      actions: [
        { do: 'dim', except: ['ws', 'share', 'ap-req'] },
        { do: 'highlight', target: 'share', colour: 'lime' },
        { do: 'badge', target: 'share', text: 'Ticket valid', tone: 'ok', at: 500 },
        { do: 'badge', target: 'dc', text: 'No DC round-trip', tone: 'ok', at: 1100 },
      ],
    },
    {
      id: 'recap', title: 'AP-REP and the whole exchange',
      caption: 'Optionally, the server replies with the timestamp locked with the session key, proving it’s the real FS01 (mutual authentication). Access is granted. The recap shows all six messages: two each with the AS, the TGS and the service.',
      actions: [
        { do: 'draw', edge: 'ap-rep' },
        { do: 'packet', edge: 'ap-rep', label: 'AP-REP', colour: 'lime', at: 400 },
        { do: 'badge', target: 'ws', text: 'Server verified', tone: 'ok', sticky: true, place: 'top-left', at: 1800 },
        { do: 'label', edge: 'as-req', text: '1 AS-REQ', at: 2300, pos: 0.55 },
        { do: 'label', edge: 'as-rep', text: '2 AS-REP', at: 2500, pos: 0.85 },
        { do: 'label', edge: 'tgs-req', text: '3 TGS-REQ', at: 2700, pos: 0.6 },
        { do: 'label', edge: 'tgs-rep', text: '4 TGS-REP', at: 2900, pos: 0.35 },
        { do: 'label', edge: 'ap-req', text: '5 AP-REQ', at: 3100, pos: 0.7 },
        { do: 'label', edge: 'ap-rep', text: '6 AP-REP', at: 3300, pos: 0.5 },
        { do: 'highlight', target: ['as-req', 'as-rep', 'tgs-req', 'tgs-rep', 'ap-req', 'ap-rep'], at: 2300 },
      ],
    },
  ],
  related: {
    tools: ['windows-event-id-lookup', 'ldap-filter-builder'],
    articles: ['windows-event-ids-every-admin-should-know'],
    cheatSheets: ['kerberos-ntlm-ports'],
    walkthroughs: ['ntlm-challenge-response'],
  },
}
