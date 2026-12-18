import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * IEEE 802.1X port-based access control: supplicant, authenticator (switch or access point) and authentication
 * server (RADIUS, RFC 2865; UDP 1812, accounting 1813). EAP (RFC 3748) runs over LAN as EAPOL between the
 * laptop and the switch and inside RADIUS (RFC 3579) between the switch and the server; the switch relays it
 * without reading the inner method. EAP-TLS (RFC 5216) uses client certificates; PEAP wraps a password method in
 * TLS. Until success the port passes only EAPOL. Dynamic VLAN assignment (RFC 3580) uses Tunnel-Type = VLAN (13),
 * Tunnel-Medium-Type = 802 (6) and Tunnel-Private-Group-ID = the VLAN. MAC Authentication Bypass is the vendor
 * fallback for devices without a supplicant. Addresses from RFC 1918.
 */
export const dot1xRadius: Scene = {
  slug: 'dot1x-radius',
  title: '802.1X with RADIUS: a laptop joins a secure network',
  summary: 'How 802.1X keeps a switch port closed until a device proves who it is: EAP between laptop and switch, RADIUS between switch and server, certificates, and the VLAN the server assigns.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 640 },
  nodes: lifelines([{ id: 'laptop', label: 'Laptop (supplicant)' }, { id: 'switch', label: 'Switch (authenticator)' }, { id: 'radius', label: 'RADIUS server 10.0.5.10' }], 1200, { w: 240 }),
  edges: messages([
    ['start', 'laptop', 'switch', 'EAPOL-Start'],
    ['id-req', 'switch', 'laptop', 'EAP-Request / Identity', true],
    ['id-resp', 'laptop', 'switch', 'EAP-Response / Identity: host/LT042'],
    ['access-req', 'switch', 'radius', 'RADIUS Access-Request (EAP inside)'],
    ['challenge', 'radius', 'switch', 'Access-Challenge: start EAP-TLS', true],
    ['tls', 'laptop', 'radius', 'TLS handshake: both certificates checked'],
    ['accept', 'radius', 'switch', 'Access-Accept + VLAN 10', true],
    ['success', 'switch', 'laptop', 'EAP-Success: port authorised', true],
  ], { y0: 130, step: 56 }),
  steps: [
    {
      id: 'closed', title: 'The port starts closed',
      caption: 'With 802.1X on, a switch port lets nothing through except authentication frames (EAPOL) until the device has proved who it is. Plugging in a cable no longer means getting on the network.',
      actions: [{ do: 'badge', target: 'switch', text: 'port unauthorised', tone: 'warn', sticky: true }, { do: 'highlight', target: 'switch', colour: 'amber' }],
    },
    {
      id: 'identity', title: 'Who are you?',
      caption: 'The laptop sends EAPOL-Start (or the switch notices the link come up) and the switch asks for an identity. The laptop answers with a name, here its computer account. This is just a label; nothing is trusted yet.',
      actions: [{ do: 'draw', edge: 'start' }, { do: 'packet', edge: 'start', label: 'EAPOL' }, { do: 'draw', edge: 'id-req', at: 900 }, { do: 'packet', edge: 'id-req', label: 'Identity?', colour: 'violet', at: 900 }, { do: 'draw', edge: 'id-resp', at: 1800 }, { do: 'packet', edge: 'id-resp', label: 'host/LT042', at: 1800 }],
    },
    {
      id: 'relay', title: 'The switch relays to RADIUS',
      caption: 'The switch doesn’t decide. It wraps the EAP message in a RADIUS Access-Request to the server on UDP 1812, protected by a shared secret, and passes messages back and forth without understanding the method inside.',
      actions: [{ do: 'draw', edge: 'access-req' }, { do: 'packet', edge: 'access-req', label: 'Access-Request', colour: 'violet' }, { do: 'draw', edge: 'challenge', at: 1100 }, { do: 'packet', edge: 'challenge', label: 'Challenge', colour: 'violet', at: 1100 }],
    },
    {
      id: 'tls', title: 'EAP-TLS: certificates both ways',
      caption: 'With EAP-TLS the laptop and the RADIUS server run a TLS handshake through the switch. The server proves itself with its certificate, and the laptop presents a client certificate from your internal CA. No password is sent.',
      actions: [{ do: 'draw', edge: 'tls' }, { do: 'packet', edge: 'tls', label: 'TLS', locked: true, count: 2 }, { do: 'badge', target: 'radius', text: 'cert valid, not revoked', tone: 'ok', at: 1600 }],
    },
    {
      id: 'policy', title: 'The server applies policy',
      caption: 'The server checks the certificate chain and revocation, finds the computer in the directory and matches a policy, for example “domain laptops get VLAN 10”. PEAP is the password-based alternative; EAP-TLS is the stronger choice.',
      actions: [{ do: 'highlight', target: 'radius', colour: 'lime' }],
    },
    {
      id: 'accept', title: 'Access-Accept with a VLAN',
      caption: 'The server sends Access-Accept, often with three attributes that put the port in a VLAN: Tunnel-Type VLAN (13), Tunnel-Medium-Type 802 (6) and Tunnel-Private-Group-ID 10. Failing devices can be sent to a remediation VLAN instead.',
      actions: [{ do: 'draw', edge: 'accept' }, { do: 'packet', edge: 'accept', label: 'Accept + VLAN 10', colour: 'lime' }, { do: 'draw', edge: 'success', at: 1200 }, { do: 'packet', edge: 'success', label: 'EAP-Success', colour: 'lime', at: 1200 }],
    },
    {
      id: 'open', title: 'The port opens',
      caption: 'The switch authorises the port in VLAN 10, and only now does the laptop get a DHCP address and normal traffic. When the cable is unplugged, the port closes again. Accounting messages on UDP 1813 record the session.',
      actions: [{ do: 'badge', target: 'switch', text: 'port authorised · VLAN 10', tone: 'ok', sticky: true }],
    },
    {
      id: 'troubleshoot', title: 'Printers and problems',
      caption: 'Devices without 802.1X, like many printers, use MAC Authentication Bypass, which only checks a spoofable MAC address, so keep them in a restricted VLAN. The RADIUS log shows most failures: expired certificate, unknown client or wrong policy.',
      actions: [{ do: 'highlight', target: ['radius', 'switch'], colour: 'amber' }],
    },
  ],
  related: { tools: ['ssl-certificate-csr-toolkit'], walkthroughs: ['vlan-8021q-trunking', 'pki-certificate-chain', 'wifi-roaming-80211rkv'] },
}
