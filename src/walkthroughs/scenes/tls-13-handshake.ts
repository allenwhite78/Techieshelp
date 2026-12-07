import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * TLS 1.3 full handshake (RFC 8446). 1-RTT: ClientHello carries a key_share; after ServerHello everything is
 * encrypted. Only AEAD suites; RSA key transport and static DH removed. Hybrid post-quantum key exchange
 * X25519MLKEM768 is the default in current Chrome, Edge and Firefox. Braces mean encrypted with handshake keys.
 * 0-RTT early data can be replayed, so it must only carry idempotent requests.
 */
export const tls13Handshake: Scene = {
  slug: 'tls-13-handshake',
  title: 'TLS 1.3 handshake',
  summary: 'How TLS 1.3 agrees keys, proves the server’s identity and starts encrypting in a single round trip, and what changed from TLS 1.2.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 600 },
  nodes: lifelines([{ id: 'client', label: 'Browser (client)' }, { id: 'server', label: 'www.contoso.com (server)' }], 1200, { w: 220 }),
  edges: messages([
    ['ch', 'client', 'server', 'ClientHello: versions, ciphers, key_share, SNI'],
    ['sh', 'server', 'client', 'ServerHello: chosen cipher + key_share'],
    ['ee', 'server', 'client', '{EncryptedExtensions}'],
    ['cert', 'server', 'client', '{Certificate}'],
    ['cv', 'server', 'client', '{CertificateVerify}'],
    ['sfin', 'server', 'client', '{Finished}'],
    ['cfin', 'client', 'server', '{Finished}'],
    ['req', 'client', 'server', '[GET / HTTP request]'],
    ['resp', 'server', 'client', '[HTTP response]', true],
  ], { y0: 125, step: 50 }),
  steps: [
    {
      id: 'start', title: 'After TCP, before HTTP',
      caption: 'The TCP connection is open. Before any web traffic, client and server must agree keys and the client must check the server’s identity. TLS 1.3 does both in one round trip, half the round trips TLS 1.2 needed.',
      actions: [{ do: 'highlight', target: ['client', 'server'] }],
    },
    {
      id: 'client-hello', title: 'ClientHello: guess the key exchange',
      caption: 'The client lists the TLS versions and cipher suites it supports and the site name (SNI). It also sends a key share up front, guessing the group the server will pick, such as X25519 or the post-quantum hybrid X25519MLKEM768.',
      actions: [{ do: 'draw', edge: 'ch' }, { do: 'packet', edge: 'ch', label: 'ClientHello', at: 300 }, { do: 'packet', edge: 'ch', label: 'key share', colour: 'cyan', at: 700 }],
    },
    {
      id: 'server-hello', title: 'ServerHello: keys agreed',
      caption: 'The server picks a cipher suite and sends its own key share. Each side combines its private key with the other’s share to reach the same secret, which never crossed the wire. Handshake keys are derived from it.',
      actions: [
        { do: 'draw', edge: 'sh' }, { do: 'packet', edge: 'sh', label: 'ServerHello', at: 300 }, { do: 'packet', edge: 'sh', label: 'key share', colour: 'cyan', at: 700 },
        { do: 'badge', target: 'client', text: 'Shared secret', tone: 'ok', sticky: true, at: 2000 }, { do: 'badge', target: 'server', text: 'Shared secret', tone: 'ok', sticky: true, at: 2000 },
      ],
    },
    {
      id: 'encrypted', title: 'Everything after this is encrypted',
      caption: 'Unlike TLS 1.2, the rest of the handshake is encrypted, including the server’s certificate. EncryptedExtensions carries settings such as the agreed application protocol (ALPN), for example HTTP/2.',
      actions: [
        { do: 'draw', edge: 'ee' }, { do: 'packet', edge: 'ee', label: 'extensions', locked: true, colour: 'violet', at: 300 },
        { do: 'draw', edge: 'cert', at: 1300 }, { do: 'packet', edge: 'cert', label: 'certificate chain', locked: true, colour: 'violet', at: 1600 },
      ],
    },
    {
      id: 'verify', title: 'CertificateVerify: prove the key',
      caption: 'Anyone can copy a certificate. The server signs a hash of the whole handshake so far with its private key. The client checks it with the public key in the certificate, after validating the certificate chain.',
      actions: [{ do: 'draw', edge: 'cv' }, { do: 'packet', edge: 'cv', label: 'signature', locked: true, colour: 'violet', at: 300 }, { do: 'badge', target: 'client', text: 'Server proven', tone: 'ok', sticky: true, at: 1700 }],
    },
    {
      id: 'finished', title: 'Finished: nothing was tampered with',
      caption: 'Both sides send Finished, a MAC over the entire handshake. If anyone changed a message, for example to force a weaker cipher, the MACs won’t match and the connection is dropped.',
      actions: [
        { do: 'draw', edge: 'sfin' }, { do: 'packet', edge: 'sfin', label: 'Finished', locked: true, colour: 'violet', at: 300 },
        { do: 'draw', edge: 'cfin', at: 1300 }, { do: 'packet', edge: 'cfin', label: 'Finished', locked: true, colour: 'violet', at: 1600 },
      ],
    },
    {
      id: 'data', title: 'Application data, one round trip in',
      caption: 'Traffic keys replace the handshake keys and the client sends its HTTP request straight after its Finished. Only modern AEAD ciphers such as AES-GCM and ChaCha20-Poly1305 are allowed, and every key exchange gives forward secrecy.',
      actions: [
        { do: 'draw', edge: 'req' }, { do: 'packet', edge: 'req', label: 'GET /', locked: true, colour: 'lime', at: 300 },
        { do: 'draw', edge: 'resp', at: 1300 }, { do: 'packet', edge: 'resp', label: '200 OK', locked: true, colour: 'lime', at: 1600 },
      ],
    },
    {
      id: 'resume', title: 'Resumption and 0-RTT',
      caption: 'The server can give the client a ticket for next time. On a return visit the client can even send data in its first flight (0-RTT), but that early data can be replayed, so servers should accept it only for safe, repeatable requests.',
      actions: [{ do: 'packet', edge: 'ch', label: 'ticket + early data', colour: 'amber' }, { do: 'badge', target: 'server', text: 'Replay risk', tone: 'warn', at: 1400 }],
    },
  ],
  related: { tools: ['tls-config-generator', 'ssl-certificate-csr-toolkit'], articles: ['tls-configuration-best-practice'], walkthroughs: ['pki-certificate-chain', 'tcp-handshake'] },
}
