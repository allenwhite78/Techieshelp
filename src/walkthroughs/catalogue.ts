/**
 * Every planned walkthrough, in build order (claude/build-handoff-content-expansion.md, A.4).
 * Light on purpose: the roadmap and sync script import this without pulling in scene code.
 * Flip `status` as each one ships; `intro` is the curated paragraph shown above the transcript.
 */
import type { Notation, WalkthroughCategory } from './types'

export type WalkthroughStatus = 'planned' | 'beta' | 'live'
export type CatalogueItem = { slug: string; title: string; category: WalkthroughCategory; notation: Notation; status: WalkthroughStatus; intro?: string }

const W = (slug: string, title: string, category: WalkthroughCategory, notation: Notation = 'network', status: WalkthroughStatus = 'planned'): CatalogueItem => ({ slug, title, category, notation, status })

export const WALKTHROUGHS: CatalogueItem[] = [
  {
    ...W('kerberos-authentication', 'Kerberos authentication, step by step', 'identity-security', 'archimate', 'live'),
    intro: 'Kerberos is how Windows domains prove who you are. You sign in once, get a ticket, and that ticket gets you more tickets for each service you use, so your password never crosses the network and servers don’t have to ask a domain controller every time. This walkthrough follows one user from signing in to opening a file share, drawn in ArchiMate notation: a Business Actor, a Device, the domain controller and file server as Nodes, and Flow relationships for each message.',
  },
  {
    ...W('ntlm-challenge-response', 'NTLM challenge/response, and why it’s being retired', 'identity-security', 'sequence', 'live'),
    intro: 'NTLM is the older Windows sign-in protocol that still appears whenever Kerberos can’t be used, such as when a share is opened by IP address. It proves you know the password with a challenge and response, but every sign-in needs a domain controller and the server is never proven to you. This sequence diagram follows one NTLMv2 sign-in, then explains why Microsoft is retiring it.',
  },
  {
    ...W('oauth2-authorisation-code-pkce', 'OAuth 2.0 authorisation code + PKCE', 'identity-security', 'sequence', 'live'),
    intro: 'The authorisation code flow is how most apps get permission to call an API for a user. PKCE adds a one-time secret so that an intercepted code is useless, which is why it’s now recommended for every client, not just mobile apps and single-page apps. This sequence diagram follows the browser, app, authorisation server and API from the first redirect to the first API call.',
  },
  {
    ...W('oauth2-device-code', 'OAuth device code flow: signing in a CLI or TV', 'identity-security', 'sequence', 'live'),
    intro: 'Command-line tools and TVs can’t easily show a sign-in page, so they show a short code instead. This sequence diagram follows the device code flow from the two codes through polling to the token, then shows how attackers abuse it for phishing and how to block it in Microsoft Entra ID.',
  },
  {
    ...W('saml-single-sign-on', 'SAML single sign-on: SP- and IdP-initiated', 'identity-security', 'sequence', 'live'),
    intro: 'SAML is how many SaaS apps accept your company sign-in. The app and identity provider never talk directly during sign-in: your browser carries a signed assertion between them. This sequence diagram follows an SP-initiated sign-in from the first page load to the app’s session cookie, then shows how IdP-initiated sign-in differs.',
  },
  {
    ...W('openid-connect-tokens', 'OpenID Connect: ID tokens vs access tokens', 'identity-security', 'sequence', 'live'),
    intro: 'OpenID Connect adds sign-in to OAuth 2.0, and with it a second kind of token. Mixing up the ID token and the access token is one of the most common identity bugs. This sequence diagram follows one sign-in and shows who each token is for, who checks it and what it should never be used for.',
  },
  {
    ...W('conditional-access-evaluation', 'Entra ID Conditional Access policy evaluation', 'identity-security', 'archimate', 'live'),
    intro: 'Conditional Access is the policy engine in Microsoft Entra ID that decides whether a sign-in gets a token and on what terms. This walkthrough follows one sign-in through signal gathering, policy scoping, combining controls and token issue, drawn in ArchiMate notation with the policies as Requirements influencing the evaluation.',
  },
  {
    ...W('mfa-number-matching', 'MFA push with number matching', 'identity-security', 'sequence', 'live'),
    intro: 'Number matching changed Microsoft Authenticator push approvals from a single tap to typing a number shown on the sign-in screen. This sequence diagram follows one MFA approval through Entra ID, the phone’s push service and the Authenticator app, and explains what number matching stops and what it doesn’t.',
  },
  {
    ...W('zero-trust-request-path', 'Zero Trust request path', 'identity-security', 'archimate', 'live'),
    intro: 'Zero Trust replaces “inside the network means trusted” with a decision on every request. This walkthrough follows one request through the NIST SP 800-207 model: an enforcement point in front of the resource, a policy engine fed by identity, device and threat signals, and a session that can be cut the moment something changes. It is drawn in ArchiMate notation, with the control and data planes as groupings.',
  },
  {
    ...W('ransomware-kill-chain', 'Ransomware kill chain and where each control stops it', 'identity-security', 'archimate', 'live'),
    intro: 'Human-operated ransomware is a series of steps, and encryption is the last one. This walkthrough lays out six stages of a typical intrusion and adds the control that breaks the chain at each one, from MFA and patching at the door to immutable backups and a tested restore at the end. It is drawn in ArchiMate notation, with stages as Technology Processes and controls as Requirements.',
  },
  {
    ...W('pki-certificate-chain', 'PKI and certificate chain validation', 'identity-security', 'network', 'live'),
    intro: 'Every padlock in a browser rests on a chain of certificates. This walkthrough shows how a client builds the path from a website’s certificate through an intermediate CA to a trusted root, and every check it makes on the way: signatures, names, dates, CA constraints and revocation. It ends with the errors you are most likely to meet and what causes them.',
  },
  {
    ...W('dns-resolution', 'DNS resolution: recursive vs iterative, caching and TTL', 'networking', 'network', 'live'),
    intro: 'A single DNS lookup can involve four servers, or none at all if the answer is cached. This walkthrough follows a name from PC01 to its recursive resolver and down through the root, .com and authoritative servers, then shows how caching and TTLs make repeat lookups instant and why record changes take time to spread.',
  },
  {
    ...W('tls-13-handshake', 'TLS 1.3 handshake', 'networking', 'sequence', 'live'),
    intro: 'TLS 1.3 sets up an encrypted, authenticated connection in a single round trip. This sequence diagram follows each handshake message, shows where the keys come from, when encryption starts and how the server proves it owns its certificate, then covers resumption and the replay risk of 0-RTT.',
  },
  {
    ...W('tcp-handshake', 'TCP three-way handshake and teardown', 'networking', 'sequence', 'live'),
    intro: 'Almost every connection an admin troubleshoots starts with three TCP packets. This sequence diagram follows a connection from SYN to TIME_WAIT with real sequence and acknowledgement numbers, shows the state each side is in, and explains how to tell a refused connection from a firewall drop.',
  },
  {
    ...W('dhcp-dora', 'DHCP DORA', 'networking', 'sequence', 'live'),
    intro: 'Every device that joins a network without a fixed address uses DHCP, usually in four messages: Discover, Offer, Request and Acknowledge. This sequence diagram follows a PC on a branch VLAN through a router’s DHCP relay to a central server, then covers lease renewal and what a 169.254 address tells you.',
  },
  {
    ...W('nat-port-forwarding', 'NAT and port forwarding', 'networking', 'network', 'live'),
    intro: 'NAT is why a whole office can share one public IP address, and why a server behind it can’t be reached until you add a port forward. This walkthrough follows an outbound connection through the router’s translation table, shows an unsolicited inbound packet being dropped, then adds a port forward and explains the exposure it creates.',
  },
  {
    ...W('bgp-route-propagation', 'BGP route propagation and a route leak', 'networking', 'network', 'live'),
    intro: 'BGP is how the internet’s networks tell each other where addresses live. This walkthrough follows one prefix as it is announced from its owner through two transit providers, shows how business relationships decide which routes are passed on and preferred, then replays a classic route leak and the controls that prevent it.',
  },
  {
    ...W('vlan-8021q-trunking', 'VLANs and 802.1Q trunking', 'networking', 'network', 'live'),
    intro: 'VLANs split one physical network into separate ones, and 802.1Q trunks carry them between switches on a single cable. This walkthrough follows a frame from an access port, through a tagged trunk to another switch, shows broadcasts staying inside their VLAN, then covers routing between VLANs and the native VLAN.',
  },
  {
    ...W('arp-mac-learning', 'ARP and how a switch learns MAC addresses', 'networking', 'network', 'live'),
    intro: 'Before a PC can send anything on Ethernet it needs the MAC address behind an IP address, and the switch needs to know which port that MAC is on. This walkthrough follows an ARP request and reply, shows the switch filling its MAC address table and flooding unknown frames, then covers traffic to another subnet.',
  },
  {
    ...W('spanning-tree-loops', 'Spanning Tree: why loops happen and how STP blocks them', 'networking', 'network', 'live'),
    intro: 'Redundant links between switches make a loop, and a loop turns one broadcast into a storm. This walkthrough shows the storm, then Spanning Tree electing a root bridge, choosing root ports and blocking one port, and finally re-opening it when a link fails, with the protections to set on edge ports.',
  },
  {
    ...W('ospf-neighbours-spf', 'OSPF neighbours and route calculation', 'networking', 'sequence', 'live'),
    intro: 'OSPF routers share a map of the network and each works out its own best routes. This sequence diagram follows two routers from their first Hello through the Init, 2-Way, ExStart, Exchange and Loading states to a full adjacency, then explains shortest path first and why neighbours get stuck.',
  },
  {
    ...W('dot1x-radius', '802.1X with RADIUS: a laptop joins a secure network', 'networking', 'sequence', 'live'),
    intro: '802.1X keeps a switch port or Wi-Fi network closed until a device proves who it is. This sequence diagram follows a laptop through EAP to the switch, RADIUS to the server and an EAP-TLS certificate check, then shows the server assigning a VLAN and the port opening.',
  },
  {
    ...W('wifi-roaming-80211rkv', 'Wi-Fi roaming between access points (802.11r/k/v)', 'networking', 'network', 'live'),
    intro: 'Moving between access points is where Wi-Fi calls drop. This walkthrough follows a laptop as its signal fades: 802.11k telling it where the neighbours are, 802.11v suggesting a better AP, and 802.11r letting it reconnect without redoing the full sign-in.',
  },
  {
    ...W('ipv6-slaac-dhcpv6', 'IPv6 address assignment: SLAAC vs DHCPv6', 'networking', 'sequence', 'live'),
    intro: 'IPv6 devices can build their own addresses or get them from a server, and the router decides which. This sequence diagram follows a laptop from its link-local address through the Router Advertisement and its A, O and M flags to SLAAC, stateless DHCPv6 and stateful DHCPv6, and where the gateway and DNS come from.',
  },
  {
    ...W('wireguard-handshake', 'WireGuard: the handshake and the tunnel', 'networking', 'sequence', 'live'),
    intro: 'WireGuard sets up a tunnel with public keys and a single round trip. This sequence diagram follows the handshake initiation and response, cryptokey routing with AllowedIPs, roaming between networks, keepalives behind NAT and the two-minute rekey, then shows how to read wg show when it doesn’t connect.',
  },
  {
    ...W('nat-traversal-cgnat', 'NAT traversal and why VPNs fail behind CGNAT', 'networking', 'network', 'live'),
    intro: 'More ISPs now share public IPv4 addresses with carrier-grade NAT, and port forwarding quietly stops working. This walkthrough shows why inbound connections are dropped, how outbound connections and hole punching get through, when traffic falls back to a relay, and the fixes that work.',
  },
  {
    ...W('dnssec-validation', 'DNSSEC: how a resolver validates an answer', 'networking', 'sequence', 'live'),
    intro: 'DNSSEC lets a resolver prove a DNS answer is genuine. This sequence diagram follows a validating resolver from the root trust anchor through DS and DNSKEY records at the root, .com and the domain, checks the RRSIG signatures, and shows why a broken chain makes a whole domain return SERVFAIL.',
  },
  {
    ...W('quic-http3', 'QUIC and HTTP/3 compared with TCP and TLS', 'networking', 'sequence', 'live'),
    intro: 'HTTP/3 replaces TCP with QUIC over UDP. This sequence diagram compares the two-round-trip TCP and TLS set-up with QUIC’s single round trip, then shows independent streams, 0-RTT on return visits, moving between networks, and what blocking UDP 443 does.',
  },
  {
    ...W('traceroute-mtu', 'Traceroute and MTU problems explained', 'networking', 'network', 'live'),
    intro: 'Traceroute maps the path to a server one hop at a time, and MTU problems make big packets vanish while small ones work. This walkthrough shows how TTL and ICMP Time Exceeded reveal each hop, how Path MTU Discovery works, why blocking ICMP creates black holes, and how to test and fix it.',
  },
  {
    ...W('vpn-vs-ztna', 'Site-to-site VPN vs ZTNA', 'networking', 'network', 'live'),
    intro: 'A site-to-site VPN and zero trust network access both encrypt traffic, but one joins whole networks and the other gives one person one application. This walkthrough puts them side by side: an IPsec tunnel between offices with network-wide reach, and a ZTNA broker with an outbound-only connector granting a single app.',
  },
  {
    ...W('load-balancer-backend-choice', 'How a load balancer chooses a backend', 'networking', 'network', 'live'),
    intro: 'A load balancer makes several servers look like one. This walkthrough shows how it keeps track of which servers are healthy, how round robin and least connections pick a backend, what sticky sessions cost, the difference between layer 4 and layer 7, and how to drain a server for maintenance without dropping anyone.',
  },
  {
    ...W('cdn-cache-hit-miss', 'CDN cache hit vs miss', 'networking', 'network', 'live'),
    intro: 'A content delivery network answers from a cache near the user whenever it can. This walkthrough follows a first request as a cache miss all the way to the origin, a second as an instant hit, then revalidation with a 304, content that must never be cached and how to deploy changes safely.',
  },
  {
    ...W('mail-flow-spf-dkim-dmarc', 'Mail flow with SPF, DKIM and DMARC checks', 'email', 'archimate', 'live'),
    intro: 'SPF, DKIM and DMARC are three DNS records that together let a receiving mail server tell real mail from a spoof. This walkthrough follows a genuine message through each check, then a spoofed one, and shows how the domain owner’s DMARC policy decides what happens to it. It is drawn in ArchiMate notation, with the checks as Application Functions reading Data Objects published in DNS.',
  },
  {
    ...W('exchange-hybrid-mail-routing', 'Exchange hybrid mail routing', 'email', 'archimate', 'live'),
    intro: 'During a migration to Exchange Online, some mailboxes live in the cloud and some on an Exchange server, all under one domain. This walkthrough follows inbound internet mail through Exchange Online Protection to both kinds of mailbox, then a reply from on-premises, showing the connectors, TLS certificates and target addresses that make it work. It is drawn in ArchiMate notation.',
  },
  {
    ...W('forwarding-spf-arc', 'Why forwarding breaks SPF, and how ARC helps', 'email', 'network', 'live'),
    intro: 'Forwarded mail and mailing lists are where SPF, DKIM and DMARC go wrong. This walkthrough follows a newsletter through a forwarding rule, shows why SPF always fails on the second hop, why DKIM usually survives until someone edits the message, why SRS doesn’t fix DMARC, and how ARC lets a trusted forwarder vouch for the original checks.',
  },
  {
    ...W('mta-sts-tls-rpt', 'MTA-STS and TLS-RPT: enforcing TLS between mail servers', 'email', 'sequence', 'live'),
    intro: 'Mail servers encrypt with each other only when it’s easy, and an attacker can quietly turn it off. This sequence diagram shows how MTA-STS makes senders insist on verified TLS to your domain, from the DNS record and HTTPS policy to the MX check, and how TLS-RPT reports tell you when delivery fails.',
  },
  {
    ...W('m365-smtp-relay-options', 'Microsoft 365 mail from devices: SMTP AUTH vs Direct Send vs connector relay', 'email', 'network', 'live'),
    intro: 'Printers, scanners and apps can send through Microsoft 365 in three ways. This walkthrough compares SMTP AUTH, Direct Send and connector relay: who each can reach, how basic auth being switched off and Reject Direct Send affect them, and how to find and move what still uses the old methods.',
  },
  {
    ...W('bounce-ndr-dsn', 'A bounce, step by step: reading NDRs and DSN codes', 'email', 'sequence', 'live'),
    intro: 'A bounce message tells you exactly what went wrong, if you know where to look. This sequence diagram follows an email through a temporary failure, a retry and a permanent rejection, explains SMTP and enhanced status codes, and shows how to read the bounce to see which server refused the mail and why.',
  },
  {
    ...W('workspace-m365-coexistence', 'Google Workspace and Microsoft 365 coexistence mail flow', 'email', 'network', 'live'),
    intro: 'While users move between Google Workspace and Microsoft 365, one email domain lives in both. This walkthrough shows how mail still reaches the right mailbox: one MX, forwarding objects with a routing subdomain, split delivery in the other direction, and SPF and DKIM set up for both systems.',
  },
  {
    ...W('bulk-sender-requirements', 'Bulk-sender requirements: what Gmail, Yahoo and Outlook.com check', 'email', 'network', 'live'),
    intro: 'Large mailbox providers now refuse bulk mail that doesn’t meet their rules. This walkthrough covers who counts as a bulk sender, SPF, DKIM and aligned DMARC, one-click unsubscribe, spam complaint rates and DNS basics, and the rejection codes you see when something is missing.',
  },
  {
    ...W('azure-hub-spoke-packet-path', 'Azure hub-and-spoke packet path', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Hub-and-spoke is the most common Azure network design, and its routing surprises people. This walkthrough follows a packet from one spoke to another through Azure Firewall in the hub, showing why peering alone isn’t enough, what the user-defined routes do, why return traffic must be symmetric, and how internet and on-premises traffic take the same path.',
  },
  {
    ...W('private-endpoint-dns', 'Private endpoint DNS resolution', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Private endpoints are easy to create and easy to break with DNS. This walkthrough shows how the same storage account name resolves to a private IP inside Azure through a privatelink zone, why an on-premises PC gets the public address instead, and how a conditional forwarder to Azure DNS Private Resolver fixes it.',
  },
  {
    ...W('autoscaling-under-load', 'Autoscaling under load', 'cloud-infrastructure', 'network', 'live'),
    intro: 'Autoscaling adds servers when they are needed and removes them when they aren’t, but only if the rules are right. This walkthrough follows a scale set through a morning rush: the metric crossing a threshold, new servers booting and passing health checks, a cooldown, and a careful scale-in in the evening.',
  },
  {
    ...W('kubernetes-service-request', 'Kubernetes: pod scheduling and a Service request', 'cloud-infrastructure', 'network', 'live'),
    intro: 'Two everyday Kubernetes events in one walkthrough: the scheduler placing a new pod on a node, and a request finding its way from the cluster edge through a Service to one ready pod. It shows where readiness probes, endpoints and kube-proxy fit, and why clients never need to know which pod answered.',
  },
  {
    ...W('container-build-deploy', 'Container build → registry → deploy', 'cloud-infrastructure', 'c4', 'live'),
    intro: 'Between a developer’s commit and a running container sits a supply chain: build, test, scan, sign, publish and deploy. This walkthrough follows one change through that chain in C4 notation and explains why images are deployed by digest, signed, and built once then promoted unchanged.',
  },
  {
    ...W('blue-green-vs-canary', 'Blue/green vs canary deployment', 'cloud-infrastructure', 'network', 'live'),
    intro: 'Blue/green and canary are the two common ways to ship a new version without downtime. This walkthrough runs both on the same app: a full switch between two environments with instant rollback, then a canary that sends 5% of traffic to the new version, compares it with the old one and ramps up.',
  },
  {
    ...W('backup-3-2-1-restore', 'Backup 3-2-1 and a restore', 'cloud-infrastructure', 'network', 'live'),
    intro: 'The 3-2-1 rule is the foundation of backup design, and ransomware has added a fourth requirement: one copy nobody can delete. This walkthrough follows nightly backups to disk and immutable cloud storage, an attack that wipes the local copies, and the restore that follows, with RPO and RTO explained along the way.',
  },
  {
    ...W('dr-failover-failback', 'Disaster recovery failover and failback', 'cloud-infrastructure', 'network', 'live'),
    intro: 'Disaster recovery is two journeys: failing over when a region goes down, and failing back once it returns. This walkthrough follows a warm-standby design through replication, a regional outage, promoting the replica, redirecting users and the careful reverse replication that a safe failback needs.',
  },
  {
    ...W('vm-live-migration', 'VM live migration: vMotion vs Hyper-V vs Proxmox', 'cloud-infrastructure', 'network', 'live'),
    intro: 'Moving a running virtual machine to another host looks like magic and is mostly careful copying. This walkthrough follows one VM through the memory copy, the brief pause and the storage and network handover, compares VMware vMotion, Hyper-V and Proxmox VE, and shows what blocks a migration.',
  },
  {
    ...W('proxmox-ha-ceph-node-failure', 'Proxmox HA and Ceph: what happens when a node fails', 'cloud-infrastructure', 'network', 'live'),
    intro: 'Three nodes, one power failure. This walkthrough follows a small Proxmox VE cluster minute by minute: quorum, the watchdog that fences the lost node, the VM restarting elsewhere, Ceph serving the disk from its other copies, and why losing a second node is a different story.',
  },
  {
    ...W('vmware-to-proxmox', 'VMware to Proxmox: how a VM moves across', 'cloud-infrastructure', 'network', 'live'),
    intro: 'Leaving VMware comes down to moving one VM at a time, safely. This walkthrough follows a virtual machine from ESXi to Proxmox VE with the built-in import wizard: what blocks an import, preparing the guest, the copy, VirtIO drivers, the network, and keeping the original as a way back.',
  },
  {
    ...W('archimate-in-5-minutes', 'ArchiMate in 5 minutes', 'archimate', 'archimate', 'live'),
    intro: 'New to ArchiMate? This starter builds one small model one element at a time, from a customer and the business service they use, through the business process and the application behind it, down to the server it runs on, and ends with a goal that explains why it exists. Each caption says what the element means and how to recognise its shape. Hover any shape for its definition and a link to its card on the ArchiMate reference page.',
  },
  {
    ...W('c4-in-5-minutes', 'C4 in 5 minutes', 'archimate', 'c4', 'live'),
    intro: 'The C4 model describes software at four zoom levels, like a map. This starter takes one fictional online shop from a System Context diagram, through the containers inside it, to the components inside its API, then explains why most teams never draw the fourth level, code. Hover any shape for its definition and a link to the C4 reference page.',
  },
  {
    ...W('togaf-in-5-minutes', 'TOGAF in 5 minutes', 'archimate', 'togaf', 'live'),
    intro: 'TOGAF’s Architecture Development Method is a cycle you run for each piece of architecture work. This starter walks round it phase by phase, with one sentence on each phase’s purpose and its key output, then shows Requirements Management at the centre and why every team tailors the method. It summarises the TOGAF Standard, 10th Edition, in our own words; hover any phase for more.',
  },
  {
    ...W('request-through-all-layers', 'One request through all ArchiMate layers', 'archimate', 'archimate', 'live'),
    intro: 'The fastest way to understand ArchiMate’s layers is to follow one request through them. This walkthrough traces a customer order from a business service through a process, an application service and component, down to the technology that hosts it, then reads the model bottom-up to show what an outage would affect.',
  },
  {
    ...W('capability-to-application-map', 'Capability map to application mapping', 'archimate', 'archimate', 'live'),
    intro: 'A capability map shows what the business does; mapping applications onto it shows how well IT supports each part. This walkthrough builds a small capability map in ArchiMate, links applications with Realization relationships, finds an overlap and a gap, and turns the result into a heat map and roadmap.',
  },
  {
    ...W('value-stream', 'Value stream walkthrough', 'archimate', 'archimate', 'live'),
    intro: 'A value stream follows what a stakeholder actually receives, end to end, regardless of departments. This walkthrough models an order-to-delivery value stream in ArchiMate, connects the capabilities that enable each stage, measures each stage and traces the slowest one to the capability that needs investment.',
  },
  {
    ...W('baseline-to-target-architecture', 'Baseline → transition → target architecture', 'archimate', 'archimate', 'live'),
    intro: 'Architecture change is planned as a journey between stable states. This walkthrough describes a baseline and a target as ArchiMate Plateaus, finds the gaps between them, adds a runnable transition state and the Work Packages that move from one to the next.',
  },
  {
    ...W('motivation-chain', 'Motivation chain: stakeholder to requirement', 'archimate', 'archimate', 'live'),
    intro: 'ArchiMate’s motivation elements answer the question every system should be able to answer: why does this exist? This walkthrough builds one chain from a stakeholder’s concern through a driver, assessment, goal and measurable outcome to a principle, a requirement and the application that realizes it.',
  },
  {
    ...W('etl-vs-elt', 'ETL vs ELT', 'data-integration', 'c4', 'live'),
    intro: 'ETL and ELT use the same three steps in a different order, and that order decides where your data logic lives. This walkthrough, in C4 notation, runs a classic ETL pipeline and then the modern ELT pattern with raw tables and SQL models in the warehouse, and explains when each still fits.',
  },
  {
    ...W('event-driven-pub-sub', 'Event-driven architecture: publish/subscribe fan-out', 'data-integration', 'c4', 'live'),
    intro: 'Publish/subscribe lets one event reach any number of services without the sender knowing who they are. This walkthrough, in C4 notation, follows an OrderPlaced event through a broker to several subscribers and covers the rules that come with it: buffering, duplicates, dead-letter queues and eventual consistency.',
  },
  {
    ...W('change-data-capture', 'Change data capture (CDC) replication', 'data-integration', 'c4', 'live'),
    intro: 'Change data capture streams every insert, update and delete from a database’s transaction log to other systems within seconds. This walkthrough, in C4 notation, follows changes from an orders database through a CDC connector and an event stream into a warehouse, a search index and a cache, including deletes and restarts.',
  },
  {
    ...W('api-gateway-lifecycle', 'API gateway request lifecycle', 'data-integration', 'c4', 'live'),
    intro: 'An API gateway is the front door for a set of APIs, applying the same security and traffic rules to every call. This walkthrough, in C4 notation, follows one partner request through TLS termination, token validation, scope and rate-limit checks, routing, caching and logging, and explains why the gateway should stay thin.',
  },
  {
    ...W('medallion-lakehouse', 'Medallion lakehouse: bronze → silver → gold', 'data-integration', 'c4', 'live'),
    intro: 'The medallion pattern organises a lakehouse into bronze, silver and gold layers of increasing quality. This walkthrough, in C4 notation, follows data from raw landing through cleaning and quality checks to business-ready tables, and shows how keeping every layer lets you fix mistakes by replaying history.',
  },
  {
    ...W('llm-request-flow', 'How an LLM request flows', 'ai', 'c4', 'live'),
    intro: 'Behind every chat reply is a request that has to be built, checked, tokenised and generated one token at a time. This walkthrough, in C4 notation, follows a single question through a chat app and a model API, explaining the context window, prefill, decoding, streaming and why usage is billed in tokens.',
  },
  {
    ...W('rag-retrieval-augmented-generation', 'Retrieval-augmented generation (RAG)', 'ai', 'c4', 'live'),
    intro: 'Retrieval-augmented generation lets a language model answer from your own documents without retraining it. This walkthrough, in C4 notation, covers both halves: indexing documents as chunks and embeddings ahead of time, and retrieving the right passages, respecting permissions, to answer a question with citations.',
  },
  {
    ...W('embeddings-vector-search', 'Embeddings and vector search', 'ai', 'c4', 'live'),
    intro: 'Embeddings let software search by meaning rather than matching words. This walkthrough, in C4 notation, shows what an embedding is, how documents and queries are embedded with the same model, how a vector index finds the nearest neighbours, and why hybrid search adds keyword matching back for exact terms.',
  },
  {
    ...W('ai-agent-tool-calls', 'An AI agent calling tools', 'ai', 'sequence', 'live'),
    intro: 'An AI agent is a language model working in a loop with tools. This sequence diagram follows an agent closing a helpdesk ticket: the model requests tool calls, the application runs them and returns results, a human approves the action that changes data, and guardrails keep the whole loop safe.',
  },
  {
    ...W('incident-lifecycle', 'Incident lifecycle and escalation', 'itsm-sre', 'archimate', 'live'),
    intro: 'Incident management is about one thing: getting the service back as fast as possible. This walkthrough follows an email outage through logging, prioritising by impact and urgency, functional and hierarchical escalation, resolution and closure, then the hand-off to problem management. It is drawn in ArchiMate notation as a chain of Business Processes with the roles assigned to them.',
  },
  {
    ...W('change-advisory-board', 'Change advisory board (CAB) flow', 'itsm-sre', 'archimate', 'live'),
    intro: 'Change control exists because many outages start with a change. This walkthrough follows a request for change through assessment, CAB review, scheduling, implementation and review, and shows how standard changes skip the board and emergency changes take a faster path. It is drawn in ArchiMate notation.',
  },
  {
    ...W('slo-error-budget-burn', 'SLOs and error budget burn', 'itsm-sre', 'c4', 'live'),
    intro: 'Service level objectives turn reliability into a number a team can manage. This walkthrough, in C4 notation, defines an SLI and a 99.9% SLO, shows the error budget being spent, a bad release burning it twenty times too fast, the burn-rate alert that pages on-call, and what a team does when the budget runs out.',
  },
  {
    ...W('alert-on-call-postmortem', 'Alert → on-call → post-mortem', 'itsm-sre', 'sequence', 'live'),
    intro: 'This sequence diagram follows a production problem from the moment an alert fires: paging and acknowledgement, declaring an incident, mitigating first with a rollback, keeping stakeholders informed, and the blameless post-mortem with owned actions that stops it happening again.',
  },
  {
    ...W('git-branching-strategies', 'Git branching: trunk-based vs GitFlow', 'developer', 'c4', 'live'),
    intro: 'Trunk-based development and GitFlow are the two branching strategies most teams choose between. This walkthrough draws both as branch lanes: short-lived branches merged to main with feature flags, then GitFlow’s develop, feature, release and hotfix branches, and explains which kind of team each suits.',
  },
  {
    ...W('git-merge-rebase-squash', 'Git: merge vs rebase vs squash, visually', 'developer', 'c4', 'live'),
    intro: 'The same feature branch can reach main in three ways. This walkthrough shows a merge commit, a rebase that replays the commits on top of main, and a squash into a single commit side by side, with what each does to history, the one rule for rebasing, and how to undo mistakes.',
  },
  {
    ...W('http-caching-etag', 'HTTP caching with ETags and Cache-Control', 'developer', 'sequence', 'live'),
    intro: 'Good caching makes sites fast without serving stale pages. This sequence diagram follows requests through the browser cache, a CDN and the origin: Cache-Control freshness, conditional requests with ETags and 304 Not Modified, long-lived fingerprinted files, private data and debugging.',
  },
  {
    ...W('cicd-pipeline-stages', 'CI/CD pipeline stages', 'developer', 'c4', 'live'),
    intro: 'A CI/CD pipeline is a series of checks that a change must pass on its way to production, fastest first. This walkthrough, in C4 notation, follows one pull request through build, tests, security scans, a versioned artifact, staging, a release gate and a progressive production deploy, closing with the DORA metrics.',
  },
  {
    ...W('what-happens-when-you-type-a-url', 'What happens when you type a URL', 'developer', 'network', 'live'),
    intro: 'The classic interview question as a walkthrough: everything between pressing Enter and seeing a page. It follows the browser through DNS, the TCP and TLS handshakes, an HTTP request via a CDN edge to the origin server and its database, and back to parsing and rendering, with links to the detailed walkthroughs for each step.',
  },
  {
    ...W('cloud-resource-hierarchy', 'X1. Resource hierarchy: AWS, Azure, Google Cloud and OCI compared', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Every cloud organises resources into a hierarchy so you can separate environments and apply rules once at the top. This comparison runs AWS Organizations, Azure management groups and subscriptions, the Google Cloud resource hierarchy and OCI compartments side by side, step for step, showing where each one differs, where policies attach and how they flow down, and where the bill lands.',
  },
  {
    ...W('aws-iam-policy-evaluation', 'AWS IAM policy evaluation logic', 'cloud-infrastructure', 'decision', 'live'),
    intro: 'AWS decides every request by checking policies in a fixed order: explicit denies first, then resource control policies, service control policies, resource-based policies, identity-based policies, permissions boundaries and session policies. This decision walkthrough lights up the path through that logic for four preset scenarios, with the policy line that decides each step highlighted beside the tree.',
  },
  {
    ...W('cloud-internet-to-private-vm', 'X2. A packet from the internet to a private VM, four clouds compared', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Good practice keeps web servers off the public internet, so how does a request reach them? This comparison follows one HTTPS request to a VM with no public IP address in AWS, Azure, Google Cloud and OCI: the way into the network, the load balancer, the firewall rules that must allow it, the reply, and outbound access through NAT.',
  },
  {
    ...W('cloud-policy-evaluation-overview', 'X3. Policy evaluation at a glance, four clouds compared', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Every cloud decides each request by checking policies in a documented order. This comparison lines up AWS, Azure, Google Cloud and OCI side by side: where an explicit deny is checked, which guardrails cap access without granting it, where the actual permission comes from, how conditions narrow it, and why the default is always deny.',
  },
  {
    ...W('cloud-landing-zones-compared', 'X4. Landing zones, four clouds compared', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'A landing zone is the foundation a cloud estate is built on. This comparison builds AWS Control Tower, the Azure landing zone, Google Cloud’s enterprise foundations and the OCI Core Landing Zone side by side: platform and workload areas, central logging and security, shared networking, guardrails, and how new workloads arrive already governed.',
  },
  {
    ...W('cloud-private-connectivity', 'X5. Private connectivity to on-premises, four clouds compared', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Direct Connect, ExpressRoute, Cloud Interconnect and FastConnect all link a data centre to the cloud without the internet. This comparison follows each one from the physical connection at a colocation facility, through the BGP session and the cloud gateway, to redundancy, VPN backup and the often-missed point that private isn’t encrypted.',
  },
  {
    ...W('cloud-serverless-request', 'X6. A serverless request, four clouds compared', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'What actually happens when an HTTP request reaches a serverless function? This comparison follows one request through AWS Lambda, Azure Functions, Cloud Run functions and OCI Functions: the front door, the cold start, the function’s own identity, the reply, warm instances, scaling out and how to avoid cold starts.',
  },
  // Content expansion part 2 (§3): planned, flipped to live as each one ships.
  {
    ...W('togaf-adm-cycle', 'The TOGAF ADM cycle', 'archimate', 'togaf', 'live'),
    intro: 'The TOGAF Architecture Development Method is a cycle, not a checklist. This walkthrough runs the wheel as it is used: work flowing from Phase A to H, Requirements Management feeding every phase, the four iteration cycles TOGAF describes, and how Phase H starts the next cycle, at strategic, segment and capability levels.',
  },
  {
    ...W('togaf-phase-a', 'ADM Phase A: request to Statement of Architecture Work', 'archimate', 'archimate', 'live'),
    intro: 'Phase A is where architecture work earns its mandate. This walkthrough, in ArchiMate notation, follows a sponsor’s Request for Architecture Work through stakeholders and concerns, goals and principles, scope and readiness, the Architecture Vision and its risks, to an approved Statement of Architecture Work.',
  },
  {
    ...W('gap-analysis', 'Gap analysis: baseline vs target', 'archimate', 'archimate', 'live'),
    intro: 'Gap analysis is how architects find the work between today and the target. This walkthrough builds TOGAF’s gap matrix for a set of applications: what is kept, enhanced, replaced, eliminated or new, how an accidental omission is caught, and how every gap becomes a work package.',
  },
  {
    ...W('building-blocks-abb-sbb', 'Architecture Building Blocks to Solution Building Blocks', 'archimate', 'archimate', 'live'),
    intro: 'TOGAF separates what you need from what delivers it. This walkthrough writes an Architecture Building Block for customer sign-in, judges three candidate Solution Building Blocks against it, records the choice, reuses it across two projects and shows why swapping the product later leaves the need unchanged.',
  },
  {
    ...W('architecture-repository-continuum', 'Architecture Repository and the Enterprise Continuum', 'archimate', 'archimate', 'live'),
    intro: 'Most architecture has been described before. This walkthrough explains the TOGAF Enterprise Continuum, from foundation architectures to your organisation’s own, and its mirror for solutions, then opens the Architecture Repository area by area, from the Architecture Landscape to the Governance Repository.',
  },
  {
    ...W('arb-decision-flow', 'Architecture governance: an ARB decision', 'archimate', 'archimate', 'live'),
    intro: 'Architecture governance comes down to decisions on real designs. This walkthrough follows one project through an Architecture Board review: the architecture contract, the compliance assessment, TOGAF’s levels of conformance, the possible outcomes, a time-limited dispensation and the governance record.',
  },
  {
    ...W('stakeholders-viewpoints', 'Stakeholders, concerns and viewpoints', 'archimate', 'archimate', 'live'),
    intro: 'One architecture model can’t answer every question in one picture. This walkthrough introduces stakeholders and their concerns, viewpoints as recipes for answering them, and three views of the same small ArchiMate model for an executive, a security officer and an operations engineer.',
  },
  {
    ...W('implementation-migration', 'Work packages, deliverables and plateaus', 'archimate', 'archimate', 'live'),
    intro: 'Architecture changes through projects, and ArchiMate has elements to model that. This walkthrough follows an email migration: plateaus and the gap between them, work packages assigned to a team, the deliverables they produce, a transition plateau, and implementation events as milestones.',
  },
  {
    ...W('business-process-in-archimate', 'A business process in ArchiMate', 'archimate', 'archimate', 'live'),
    intro: 'This walkthrough models one business process in ArchiMate from start to finish: the event that starts it, its steps linked by triggering, the role that performs it, the order it handles, the service the customer sees, and the applications and infrastructure underneath, ending with a quick impact analysis.',
  },
  {
    ...W('c4-zoom', 'C4 zoom: context to code', 'archimate', 'c4', 'live'),
    intro: 'The C4 model is a set of maps at different zoom levels. This walkthrough keeps you in one picture and moves the camera: a shop in its system context, into its containers, into the API’s components and into the code of one component, then back out, with the supplementary diagrams at the end.',
  },
  {
    ...W('application-portfolio-time', 'Application portfolio rationalisation with TIME', 'archimate', 'archimate', 'live'),
    intro: 'Most organisations run more applications than they need. This walkthrough sorts a portfolio with the TIME model: scoring business value and technical fit, moving each application into Tolerate, Invest, Migrate or Eliminate, and turning the result into a plan.',
  },
  {
    ...W('integration-styles-evolution', 'How integration styles evolved', 'archimate', 'archimate', 'live'),
    intro: 'Five applications, connected five ways. This walkthrough redraws the same estate as point-to-point links, a hub, an enterprise service bus, API-led layers and an event mesh, showing what each style fixed and what it cost.',
  },
  {
    ...W('strangler-fig-migration', 'Strangler fig migration of a legacy system', 'archimate', 'archimate', 'live'),
    intro: 'Big-bang rewrites of legacy systems often fail. This walkthrough shows the strangler fig pattern instead: a routing facade in front of a legacy order system, capabilities moved to new services one at a time, data kept in step, and the old system retired when nothing uses it.',
  },
  {
    ...W('monolith-to-microservices', 'Monolith to microservices decomposition', 'archimate', 'archimate', 'live'),
    intro: 'Splitting a monolith is mostly about where to cut. This walkthrough takes a shop monolith apart along business capabilities, gives each service its own database, connects them with calls and events, and shows how to avoid a distributed monolith, and when not to split at all.',
  },
  {
    ...W('ddd-bounded-contexts', 'Domain-driven design: bounded contexts', 'archimate', 'archimate', 'live'),
    intro: 'When one shared model of the customer serves every team, it slowly becomes unchangeable. This walkthrough shows domain-driven design’s answer: bounded contexts with their own language and model, and a context map with customer/supplier, published language and anticorruption layer relationships.',
  },
  {
    ...W('cqrs-event-sourcing', 'CQRS and event sourcing', 'archimate', 'archimate', 'live'),
    intro: 'This walkthrough separates writes from reads with CQRS, stores every change as an event with event sourcing, and follows one order from a PlaceOrder command through the event store and a projector to a read model, including eventual consistency, replay and when the extra complexity is worth it.',
  },
  {
    ...W('saga-pattern', 'Saga pattern: orchestration vs choreography', 'archimate', 'archimate', 'live'),
    intro: 'An order that touches four services can’t use one database transaction. This walkthrough runs the same order as a saga twice, once with an orchestrator and once by choreography, including a failure and the compensating actions that undo the earlier steps.',
  },
  {
    ...W('resilience-patterns', 'Resilience patterns: retry, circuit breaker, bulkhead', 'archimate', 'archimate', 'live'),
    intro: 'One failing dependency can take a whole system down. This walkthrough adds the standard defences one at a time to a checkout service: timeouts, retries with backoff and jitter, a circuit breaker through its closed, open and half-open states, bulkheads and fallbacks.',
  },
  {
    ...W('multi-tenancy-models', 'Multi-tenancy models: silo, pool, bridge', 'archimate', 'archimate', 'live'),
    intro: 'A SaaS product has to decide how much its customers share. This walkthrough serves the same three tenants with a silo model, a pool model and a bridge model, shows the noisy neighbour problem, and explains why many products mix models by tier.',
  },
  {
    ...W('cloud-migration-7rs', 'Cloud migration strategies: the 7 Rs', 'archimate', 'archimate', 'live'),
    intro: 'Every application in a cloud migration gets one of seven treatments. This walkthrough applies each of the 7 Rs, retire, retain, rehost, relocate, repurchase, replatform and refactor, to the same on-premises order system so you can compare what changes and what it costs.',
  },
  {
    ...W('well-architected-tradeoffs', 'Well-Architected trade-offs', 'archimate', 'archimate', 'live'),
    intro: 'The Well-Architected pillars pull against each other. This walkthrough makes one change at a time to an online booking workload, from a second region to caching and automation, and shows which pillars gain and which pay.',
  },
  {
    ...W('aws-vpc-packet-path', 'AWS VPC packet path', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Most AWS networking problems come down to routes, security groups or network ACLs. This walkthrough follows packets into a web server through the internet gateway, on to a private app server, and out through a NAT gateway, explaining each control on the way.',
  },
  {
    ...W('aws-organizations-scp-inheritance', 'AWS Organizations, OUs and SCP inheritance', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Service control policies are how AWS organisations put guardrails on every account at once. This walkthrough attaches a Region-restricting SCP to an OU and shows why an administrator is still denied, how account-level SCPs add up and what SCPs don’t cover.',
  },
  {
    ...W('aws-control-tower-landing-zone', 'AWS Control Tower landing zone', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'AWS Control Tower builds a governed multi-account setup in a few steps. This walkthrough follows a landing zone from the shared Log Archive and Audit accounts through single sign-on and controls to a new account created by Account Factory, logging from its first minute.',
  },
  {
    ...W('aws-transit-gateway-hub', 'AWS Transit Gateway hub with Direct Connect and VPN', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Once you have more than a few VPCs, a transit gateway becomes the centre of the network. This walkthrough attaches prod, dev and shared services VPCs, keeps dev away from prod with route tables, and connects the data centre over Direct Connect with a VPN as backup.',
  },
  {
    ...W('aws-privatelink-endpoints', 'AWS PrivateLink and VPC endpoints', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Private subnets still need to reach S3, Secrets Manager and partner APIs. This walkthrough adds a gateway endpoint, an interface endpoint with private DNS, and a PrivateLink connection to a partner’s service, all without an internet route.',
  },
  {
    ...W('aws-serverless-request', 'AWS serverless request: API Gateway, Lambda, DynamoDB', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'A serverless API still has a lot going on behind one call. This walkthrough follows a request through API Gateway and Lambda to DynamoDB, through a cold start and a warm one, with the function’s IAM role and what happens when traffic bursts.',
  },
  {
    ...W('aws-cloudfront-s3-oac', 'CloudFront and S3 with Origin Access Control', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'The safe way to host a site in S3 is to keep the bucket private and let only CloudFront in. This walkthrough follows a request from a visitor to the edge and on to the bucket with Origin Access Control, then shows a cache hit, a blocked direct request and AWS WAF.',
  },
  {
    ...W('aws-route53-routing-policies', 'Route 53 routing policies', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Route 53 can do much more than map a name to one address. This walkthrough adds health checks, fails over to a backup page, routes visitors to the fastest Region and sends 10% of them to a new version, explaining why TTLs matter each time.',
  },
  {
    ...W('aws-rds-multi-az-failover', 'RDS Multi-AZ failover and Aurora Global Database', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Database resilience on AWS starts with Multi-AZ. This walkthrough writes to a primary and its standby, loses an Availability Zone, fails over and reconnects, then moves to Aurora’s shared storage and an Aurora Global Database in a second Region.',
  },
  {
    ...W('aws-eventbridge-step-functions', 'EventBridge fan-out and Step Functions', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Events and workflows solve different problems. This walkthrough fans an OrderPlaced event out to three consumers with EventBridge, then runs fulfilment as a Step Functions state machine that retries a timeout and compensates when a card is declined.',
  },
  {
    ...W('aws-cross-account-sts', 'Cross-account access with STS role assumption', 'cloud-infrastructure', 'aws', 'live'),
    intro: 'Role assumption is how AWS accounts work together without shared users or long-lived keys. This walkthrough lets a CI pipeline deploy into a prod account: the trust policy, both sides’ permissions, STS credentials, the session’s limits, logging and external IDs.',
  },
  {
    ...W('azure-management-hierarchy', 'Azure management groups, subscriptions and resource groups', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Every Azure resource sits in a hierarchy that decides who can manage it and what rules apply. This walkthrough builds that hierarchy from the tenant root down to a VM, then shows a policy and a role assignment flowing down and a request that one allows and the other denies.',
  },
  {
    ...W('azure-rbac-evaluation', 'Azure RBAC evaluation, including deny assignments', 'cloud-infrastructure', 'decision', 'live'),
    intro: 'Azure decides every request by checking deny assignments first, then the role assignments for the user and their groups at the resource’s scope or inherited from above, then whether a role includes the action, then any role assignment condition. This decision walkthrough lights up that path for four preset scenarios, with the deciding role definition, assignment or condition highlighted beside the tree.',
  },
  {
    ...W('azure-policy-effects', 'Azure Policy effects', 'cloud-infrastructure', 'decision', 'live'),
    intro: 'Azure Policy effects run in a fixed order, which decides what you see when a deployment fails or a resource changes. This decision walkthrough follows four requests through it, from a region that is denied to a missing tag that is added and logs that are switched on after creation.',
  },
  {
    ...W('azure-landing-zone', 'Azure landing zone build-out', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Microsoft’s landing zone design is the usual starting point for an Azure estate. This walkthrough builds it up: the management groups, the platform subscriptions for identity, management and connectivity, policies by group, and a new subscription vended for an application team.',
  },
  {
    ...W('azure-front-door-app-gateway', 'Front Door, Application Gateway WAF and App Service', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Many Azure web apps sit behind both Front Door and Application Gateway. This walkthrough follows a shopper’s request from the edge to the region and over a private endpoint to App Service, showing what each layer does and how each one only accepts traffic from the last.',
  },
  {
    ...W('azure-virtual-wan-expressroute', 'Azure Virtual WAN and ExpressRoute', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Virtual WAN takes over the hub-and-spoke networking you would otherwise build yourself. This walkthrough connects spokes, a branch over VPN and a data centre over ExpressRoute to a managed hub, then adds a firewall and a second region.',
  },
  {
    ...W('azure-managed-identity-key-vault', 'Managed identity token flow to Key Vault', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Managed identity is how Azure apps avoid storing passwords. This walkthrough follows a web app getting a token from Microsoft Entra ID through its local identity endpoint and using it to read a secret from Key Vault, with the RBAC check on the way.',
  },
  {
    ...W('entra-connect-sync', 'Entra Connect and Cloud Sync: AD to Entra ID', 'identity-security', 'azure', 'live'),
    intro: 'Most organisations still create accounts in Active Directory and need them in Microsoft Entra ID. This walkthrough follows a new starter through scoping, the sync cycle, the source anchor and password hash sync to her first Microsoft 365 sign-in, and then a leaver being disabled.',
  },
  {
    ...W('entra-pim-activation', 'Privileged Identity Management: just-in-time activation', 'identity-security', 'azure', 'live'),
    intro: 'Just-in-time admin access is one of the most effective ways to protect privileged accounts. This walkthrough follows an admin activating an eligible role in Privileged Identity Management, with MFA, a ticket and approval, using it, and watching it expire.',
  },
  {
    ...W('intune-compliance-conditional-access', 'Intune enrolment, compliance and Conditional Access', 'windows', 'azure', 'live'),
    intro: 'Requiring a compliant device is a core Zero Trust control in Microsoft 365. This walkthrough enrols a laptop in Intune, checks it against a compliance policy, writes the result to Entra ID and follows two sign-ins: one allowed and one blocked until it is fixed.',
  },
  {
    ...W('aks-ingress-to-pod', 'AKS: ingress to pod', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'A request into Kubernetes passes several layers before it reaches your code. This walkthrough follows one through an AKS cluster: the Azure load balancer, the ingress controller, a Service and a ready pod, then how pods are addressed and protected.',
  },
  {
    ...W('azure-arc-servers', 'Azure Arc for on-premises servers', 'cloud-infrastructure', 'azure', 'live'),
    intro: 'Azure Arc lets one set of tools manage servers wherever they run. This walkthrough connects an on-premises VMware server with the Connected Machine agent, turns it into an Azure resource and then applies policy, logging, Defender and scheduled patching.',
  },
  {
    ...W('gcp-resource-hierarchy-org-policy', 'Google Cloud resource hierarchy and organisation policies', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Google Cloud’s hierarchy decides both who can act and what can be built. This walkthrough builds an organisation with folders and projects, grants an inherited IAM role, then adds an organisation policy that blocks a bucket in the wrong region, even for an admin.',
  },
  {
    ...W('gcp-shared-vpc', 'Google Cloud Shared VPC', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Shared VPC is how many organisations run one network for many Google Cloud projects. This walkthrough sets up a host project, attaches two service projects, grants one team a single subnet and lets their VMs talk on internal addresses under central firewall rules.',
  },
  {
    ...W('gcp-cloud-run-scale-to-zero', 'Cloud Run: request and scale to zero', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Cloud Run charges only while containers handle requests. This walkthrough starts from zero instances, follows a cold start, scales out for a month-end burst with a traffic split between revisions, and scales back to zero.',
  },
  {
    ...W('gcp-identity-aware-proxy', 'Identity-Aware Proxy and BeyondCorp', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Identity-Aware Proxy replaces the VPN for internal web apps on Google Cloud. This walkthrough follows a user to an expenses app through sign-in, a role check and a device check, then shows the signed header, the firewall lockdown and SSH without a bastion.',
  },
  {
    ...W('gcp-bigquery-query-execution', 'BigQuery query execution', 'data-integration', 'archimate', 'live'),
    intro: 'BigQuery can scan billions of rows in seconds, and its costs follow how much it reads. This walkthrough runs one query through jobs, stages and slots, reads only the columns and partitions it needs, then returns and caches the result.',
  },
  {
    ...W('oci-tenancy-compartments', 'OCI tenancy and compartments', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Compartments are the backbone of access and cost control in Oracle Cloud. This walkthrough builds a tenancy’s compartments, places resources in them, then grants a group access with a plain-English policy and shows how it flows down, what the verbs mean and where quotas fit.',
  },
  {
    ...W('oci-iam-policy-evaluation', 'OCI IAM policy evaluation', 'cloud-infrastructure', 'decision', 'live'),
    intro: 'OCI denies everything by default. This decision walkthrough follows how OCI IAM decides a request: opt-in Deny statements first, then an Allow statement that must match the caller’s group, the compartment or one of its parents, a verb that includes the permission, and any where clause, for four preset scenarios with the deciding policy line highlighted.',
  },
  {
    ...W('oci-vcn-packet-path', 'OCI VCN packet path', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'OCI networking has its own mix of gateways and rules. This walkthrough follows a request in through the internet gateway to a load balancer and a private instance, explains how security lists and NSGs combine, then sends traffic out through a NAT gateway and a service gateway.',
  },
  {
    ...W('oci-dynamic-groups-instance-principals', 'OCI dynamic groups and instance principals', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Instance principals are how OCI workloads avoid storing API keys. This walkthrough puts a payroll instance in a dynamic group, grants it read access to a vault secret, and follows its automatically rotated credentials from the metadata service to a signed, authorised request.',
  },
  {
    ...W('oci-fastconnect-drg', 'OCI FastConnect and DRG hub', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'The dynamic routing gateway is the hub of most OCI networks. This walkthrough attaches three VCNs, separates dev from prod with DRG route tables, connects the data centre over FastConnect with a VPN backup, and reaches a second region over remote peering.',
  },
  {
    ...W('oci-landing-zone', 'OCI landing zone', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Oracle publishes a Terraform landing zone so new tenancies start secure. This walkthrough deploys it: an enclosing compartment, compartments and admin groups by job, a three-tier network, Cloud Guard and other CIS-aligned services, then logging and budgets.',
  },
  {
    ...W('oci-autonomous-database', 'Autonomous Database: provisioning, scaling and Data Guard', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Autonomous Database hands most database operations to Oracle. This walkthrough provisions one for payroll, connects it privately, scales it for month-end, lets Oracle patch and back it up, and protects it with local and cross-region Data Guard standbys.',
  },
  {
    ...W('fusion-security-model', 'Oracle Fusion security model', 'enterprise-apps', 'decision', 'live'),
    intro: 'Most Oracle Fusion access problems come down to roles or data access. This decision walkthrough follows three people through the security model, one allowed, one missing a privilege and one missing a business unit, showing exactly which check fails.',
  },
  {
    ...W('fusion-procure-to-pay', 'Oracle Fusion Procure-to-Pay', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Procure-to-Pay is the backbone of Oracle Fusion Procurement and Payables. This walkthrough follows a laptop order from requisition and approval to purchase order, receipt, three-way match, payment and the journals it creates.',
  },
  {
    ...W('fusion-order-to-cash', 'Oracle Fusion Order-to-Cash', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Order-to-Cash connects selling to getting paid in Oracle Fusion. This walkthrough follows a customer order through a credit check, fulfilment and shipping, AutoInvoice, revenue recognition and the customer’s payment being applied.',
  },
  {
    ...W('fusion-record-to-report', 'Oracle Fusion Record-to-Report', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Record-to-Report is how Oracle Fusion produces the numbers the business reports. This walkthrough follows transactions from the subledgers through Subledger Accounting into the General Ledger and on through reconciliation and the period close.',
  },
  {
    ...W('fusion-hire-to-retire', 'Hire-to-Retire in Oracle Fusion HCM', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Hire-to-Retire covers an employee’s whole time with the organisation. This walkthrough follows one hire in Oracle Fusion HCM from requisition to the core HR records, onboarding, a promotion, pay and finally leaving, with access removed.',
  },
  {
    ...W('fusion-fbdi-bulk-load', 'Bulk load with FBDI', 'enterprise-apps', 'archimate', 'live'),
    intro: 'FBDI is how most data gets into Oracle Fusion in bulk. This walkthrough loads 2,000 supplier invoices: template, CSV zip, upload to UCM, the load job into interface tables, the import job into the real tables and fixing the rows that fail.',
  },
  {
    ...W('fusion-oracle-integration', 'Integration via Oracle Integration (OIC)', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Oracle Integration is the usual way to connect Fusion to everything else. This walkthrough follows a purchase order approval event through an integration to a warehouse system, then reaches an on-premises database and loads invoices back into Fusion.',
  },
  {
    ...W('fusion-reporting-paths', 'Fusion reporting: OTBI, BI Publisher, BICC', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Choosing the right Fusion reporting tool saves a lot of pain. This walkthrough shows what OTBI, BI Publisher and BICC are each for, with an example of each, why bulk extracts belong in BICC, and where prebuilt analytics fit.',
  },
  {
    ...W('fusion-quarterly-updates', 'The Fusion quarterly update cycle', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Fusion changes four times a year whether you are ready or not. This walkthrough follows a release from announcement through the test environment, regression testing and production two weeks later, to opting in to new features.',
  },
  {
    ...W('fusion-sso-entra', 'SSO into Oracle Fusion with Entra ID', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Most organisations sign in to Oracle Fusion with Microsoft Entra ID. This walkthrough sets up SAML trust, matches user names, follows a sign-in through Conditional Access to a signed assertion, and covers the two mistakes that lock people out.',
  },
  {
    ...W('passkeys-webauthn', 'Passkeys and FIDO2 WebAuthn', 'identity-security', 'archimate', 'live'),
    intro: 'Passkeys are replacing passwords across major platforms and services. This walkthrough registers a passkey, signs in with it, and shows the moment a look-alike phishing site is offered nothing, then explains synced and device-bound passkeys.',
  },
  {
    ...W('aitm-phishing-token-theft', 'Adversary-in-the-middle phishing and token theft', 'identity-security', 'archimate', 'live'),
    intro: 'Adversary-in-the-middle phishing is how many accounts with MFA still get taken over. This walkthrough follows a relayed sign-in and a stolen session cookie from the defender’s side, then shows the controls that break it.',
  },
  {
    ...W('ad-attack-paths-defender-view', 'Active Directory attack paths: the defender’s view', 'identity-security', 'archimate', 'live'),
    intro: 'Most Active Directory compromises follow a few well-known paths. This walkthrough explains Kerberoasting, pass-the-hash and Golden Tickets at concept level, from a defender’s point of view, and the control that breaks each one.',
  },
  {
    ...W('tiered-admin-paws', 'Tiered admin model and privileged access workstations', 'identity-security', 'archimate', 'live'),
    intro: 'Tiering is how you stop one stolen laptop becoming a stolen domain. This walkthrough sets up Tier 0, 1 and 2 with separate admin accounts, blocks a sign-in down a tier, adds a privileged access workstation and links it to Microsoft’s enterprise access model.',
  },
  {
    ...W('windows-laps', 'Windows LAPS', 'windows', 'archimate', 'live'),
    intro: 'Shared local admin passwords are one of the easiest ways for attackers to spread. This walkthrough turns on Windows LAPS: unique passwords per device, backup to Entra ID or AD, rotation, controlled read access and reset after use.',
  },
  {
    ...W('secure-boot-2023-certificates', 'Windows boot with Secure Boot and the 2023 certificates', 'windows', 'sequence', 'live'),
    intro: 'Secure Boot decides what may run before Windows starts. This sequence diagram follows the firmware checking Boot Manager against its trusted certificates, explains what changed when Microsoft’s 2011 Secure Boot certificates expired in 2026, and shows how devices move to the 2023 ones safely.',
  },
  {
    ...W('group-policy-processing', 'How Group Policy is processed (LSDOU, loopback, WMI filters)', 'windows', 'network', 'live'),
    intro: 'Group Policy results can be hard to predict. This walkthrough follows a PC from start-up and sign-in through finding and downloading its policies, the Local, Site, Domain, OU order, Enforced links and Block Inheritance, security and WMI filters and loopback processing, then shows how to troubleshoot with gpresult.',
  },
  {
    ...W('windows-update-wsus-wufb-autopatch', 'Windows Update flow: WSUS vs Windows Update for Business vs Autopatch', 'windows', 'network', 'live'),
    intro: 'There are three main ways to manage Windows updates. This walkthrough compares approving updates on your own WSUS server, setting rules for Windows Update with Windows Update for Business and rings, and letting Windows Autopatch run them, explains what WSUS deprecation means, and covers servers.',
  },
  {
    ...W('bitlocker-recovery-key', 'BitLocker recovery: where the key lives and how it’s retrieved', 'windows', 'network', 'live'),
    intro: 'When a PC stops at the BitLocker recovery screen, someone needs the right 48-digit key fast. This walkthrough shows why recovery happens, how the key ID finds the right key, where keys are stored in Entra ID and Active Directory, self-service and helpdesk retrieval, and rotating the key afterwards.',
  },
  {
    ...W('extended-security-updates', 'Extended Security Updates vs migrating', 'windows', 'archimate', 'live'),
    intro: 'Windows Server 2016 support ends on 12 January 2027. This walkthrough shows what Extended Security Updates really buy you, what they leave out, how you enrol and what you pay for, and how to use the extra time to move rather than to wait.',
  },
  {
    ...W('cra-nis2-dora', 'Cyber Resilience Act, NIS2 and DORA: which applies to whom', 'identity-security', 'archimate', 'live'),
    intro: 'Three EU security laws, often mentioned in one breath. This walkthrough puts a firewall maker, a hospital and a bank on one diagram to show who each law applies to, where they overlap, and how quickly each one has to report an attack. It’s a factual summary, not legal advice.',
  },
  {
    ...W('pstn-replacement', 'What replaces the PSTN: digital voice, SIP trunks and SoGEA', 'networking', 'network', 'live'),
    intro: 'The UK’s analogue phone network closes on 31 January 2027. This walkthrough follows three kinds of line in one office, a desk phone, a phone system and an alarm, to what replaces each, and shows what happens to them all in a power cut.',
  },
  {
    ...W('edr-detect-contain-remediate', 'EDR: detect, contain, remediate', 'identity-security', 'archimate', 'live'),
    intro: 'EDR is how most security teams spot and stop attacks on devices. This walkthrough follows a malicious macro from the first suspicious process through detection, incident, process tree investigation, isolation, clean-up and hunting.',
  },
  {
    ...W('siem-soar-pipeline', 'SIEM to SOAR pipeline', 'identity-security', 'archimate', 'live'),
    intro: 'A SIEM finds threats; SOAR acts on them. This walkthrough follows a suspicious sign-in from log collection through a detection rule, an incident, automatic enrichment and an approved playbook that contains it in seconds.',
  },
  {
    ...W('vulnerability-management-lifecycle', 'The vulnerability management lifecycle', 'identity-security', 'archimate', 'live'),
    intro: 'Most teams have more vulnerabilities than time. This walkthrough follows one finding through the lifecycle, from inventory and scanning to prioritising by real-world risk with EPSS and the KEV catalog, fixing, verifying and handling an exception.',
  },
  {
    ...W('acme-certificate-automation', 'Certificate automation with ACME', 'identity-security', 'archimate', 'live'),
    intro: 'Short certificate lifetimes make manual renewals unworkable. With the limit at 100 days from 15 March 2027 and 47 days from 2029, this walkthrough follows ACME as a server gets a certificate on its own: placing an order, passing an HTTP-01 or DNS-01 challenge, sending a CSR and renewing on schedule.',
  },
  {
    ...W('secrets-management-rotation', 'Secrets management and rotation', 'identity-security', 'archimate', 'live'),
    intro: 'Leaked keys are behind many breaches. This walkthrough moves an application’s secrets into a secrets manager, authenticates with workload identity, issues a short-lived database user, rotates a static API key with no downtime and blocks leaks in commits.',
  },
  {
    ...W('service-mesh-mtls', 'mTLS in a service mesh', 'identity-security', 'archimate', 'live'),
    intro: 'Service meshes make encrypting and authenticating every internal call routine. This walkthrough issues workload certificates, follows a call through two proxies doing mutual TLS, applies an identity-based policy and shows strict mode refusing an outsider.',
  },
  {
    ...W('software-supply-chain', 'Software supply chain: SBOM, signing, provenance', 'identity-security', 'archimate', 'live'),
    intro: 'Proving where software came from is now a core security control. This walkthrough follows a commit through a CI build that produces an SBOM and SLSA provenance, keyless signing with Sigstore and a deploy-time check that refuses anything unsigned.',
  },
  {
    ...W('sensitivity-labels-dlp', 'Sensitivity labels and DLP', 'identity-security', 'archimate', 'live'),
    intro: 'Labels and DLP protect data wherever it goes. This walkthrough labels a salary spreadsheet, then follows three attempts to move it, by email, by upload and by copy, and shows what Microsoft Purview stops each time.',
  },
  {
    ...W('ddos-mitigation-layers', 'DDoS mitigation layers', 'identity-security', 'archimate', 'live'),
    intro: 'DDoS attacks come at several layers at once. This walkthrough follows a flood through a provider’s network, the edge, a WAF and CDN to a protected origin, showing which layer handles which kind of attack and why a plan matters.',
  },
  {
    ...W('star-schema-query', 'A star schema query', 'data-integration', 'archimate', 'live'),
    intro: 'Star schemas are how most data warehouses are shaped. This walkthrough builds one for a retailer, a sales fact table with date, product, store and customer dimensions, and follows one business question through it: filtering dimensions, joining to the facts and adding up the result.',
  },
  {
    ...W('kafka-partitions-consumer-groups', 'Kafka partitions, consumer groups and offsets', 'data-integration', 'archimate', 'live'),
    intro: 'Apache Kafka’s scaling model rests on partitions and consumer groups. This walkthrough follows orders from a producer into a three-partition topic, shows how keys keep order, how two consumer groups read independently with their own offsets, and what happens when a consumer fails.',
  },
  {
    ...W('stream-processing-windows', 'Stream processing windows', 'data-integration', 'archimate', 'live'),
    intro: 'To count events in a never-ending stream you need windows. This walkthrough groups the same seven clicks with tumbling, hopping and session windows, then explains event time, watermarks and the choices for an event that arrives after its window has closed.',
  },
  {
    ...W('lambda-vs-kappa', 'Lambda vs Kappa architecture', 'data-integration', 'archimate', 'live'),
    intro: 'How do you serve data that is both fresh and correct? This walkthrough builds the Lambda architecture, with its batch, speed and serving layers, then the Kappa architecture with a single stream and replay, and compares what each costs to run and change.',
  },
  {
    ...W('data-mesh', 'Data mesh', 'data-integration', 'archimate', 'live'),
    intro: 'Data mesh is a response to central data teams becoming bottlenecks. This walkthrough starts from that bottleneck and introduces the four principles one at a time: domain ownership, data as a product, a self-serve platform and federated governance.',
  },
  {
    ...W('data-mesh-vs-fabric', 'Data mesh vs data fabric', 'data-integration', 'archimate', 'live'),
    intro: 'Data mesh and data fabric are often confused. This walkthrough solves the same problem, data spread across a CRM, an ERP and web analytics, both ways side by side, then shows why they answer different questions and how organisations combine them.',
  },
  {
    ...W('lakehouse-table-formats', 'Lakehouse table formats: snapshots and time travel', 'data-integration', 'archimate', 'live'),
    intro: 'A data lake is just files until a table format adds a log of snapshots. This walkthrough follows an orders table in object storage through commits, an update, concurrent readers and writers, time travel and cleanup, the ideas shared by Delta Lake, Apache Iceberg and Apache Hudi.',
  },
  {
    ...W('dbt-model-dag', 'A dbt model DAG run', 'data-integration', 'archimate', 'live'),
    intro: 'This walkthrough runs a small dbt project: raw sources, staging, intermediate and mart models linked by ref() into a DAG, built in dependency order with different materialisations, a failing test that stops bad data spreading, and a selective rebuild after the fix.',
  },
  {
    ...W('data-lineage', 'Data lineage from source to dashboard', 'data-integration', 'archimate', 'live'),
    intro: 'When a dashboard number looks wrong, lineage is how you find out why. This walkthrough traces net revenue from a dashboard back to the CRM, showing automated capture, column-level lineage, impact analysis before a change and root-cause analysis after a fault.',
  },
  {
    ...W('master-data-golden-record', 'Master data management: the golden record', 'data-integration', 'archimate', 'live'),
    intro: 'The same customer often exists three different ways in three systems. This walkthrough shows master data management turning them into one golden record: matching, survivorship rules, a cross-reference, a data steward for uncertain matches, and sharing the result.',
  },
  {
    ...W('data-quality-checks', 'Data quality checks in a pipeline', 'data-integration', 'archimate', 'live'),
    intro: 'Bad data travels until something stops it. This walkthrough places checks along an orders pipeline, from a data contract and arrival checks through row rules with quarantine and reconciliation to volume anomaly alerts, and shows what each one catches.',
  },
  {
    ...W('ipaas-integration-flow', 'An iPaaS integration flow', 'data-integration', 'archimate', 'live'),
    intro: 'This walkthrough follows one web order through an integration platform as a service: a webhook trigger, field mapping, a CRM lookup through a connector, routing, creating the ERP order, and what happens when the ERP is down: retries, an error handler and replay.',
  },
  {
    ...W('gdpr-subject-access-request', 'A GDPR subject access request', 'data-integration', 'archimate', 'live'),
    intro: 'This walkthrough follows a subject access request through an organisation under UK GDPR, based on the ICO’s guidance: recognising a request that arrives by email, checking identity, the one-month time limit and when it pauses or extends, searching systems, redacting other people’s data, and what the reply must contain.',
  },
  {
    ...W('database-replication-failover', 'Database replication and failover', 'data-integration', 'archimate', 'live'),
    intro: 'This walkthrough replicates an order database to a synchronous and an asynchronous replica, uses one for reads, then fails the primary and follows the failover step by step: detection, promotion, fencing to prevent split brain, clients reconnecting, and the resulting RPO and RTO.',
  },
  {
    ...W('btree-index-vs-scan', 'B-tree index lookup vs a full table scan', 'data-integration', 'archimate', 'live'),
    intro: 'Why does an index make a query thousands of times faster? This walkthrough looks up one customer in a ten-million-row table twice: once by scanning every page, once by descending a B-tree index, then covers range queries, the cost of indexes on writes and why the planner sometimes still scans.',
  },
  {
    ...W('sharding-consistent-hashing', 'Sharding and consistent hashing', 'data-integration', 'archimate', 'live'),
    intro: 'This walkthrough spreads keys across database servers with hash mod N, shows how adding one server moves most of them, then redoes it with consistent hashing on a ring, where a new server takes over only its own arc, and finishes with virtual nodes.',
  },
  {
    ...W('transaction-isolation-levels', 'Transaction isolation levels and locking', 'data-integration', 'archimate', 'live'),
    intro: 'Two transactions touch the same bank account at once. This walkthrough shows each classic anomaly, dirty read, non-repeatable read, phantom and lost update, which isolation level prevents it, how databases enforce isolation with locks or snapshots, and the common defaults.',
  },
  {
    ...W('cap-theorem-partition', 'The CAP theorem during a network partition', 'data-integration', 'archimate', 'live'),
    intro: 'The CAP theorem is easiest to understand at the moment it applies. This walkthrough replicates a booking system across London and Dublin, cuts the link between them, and plays out both choices, consistency or availability, before adding the everyday trade-off described by PACELC.',
  },
  {
    ...W('transformer-attention', 'Transformer attention, visualised', 'ai', 'archimate', 'live'),
    intro: 'Attention is the mechanism at the heart of every large language model. This walkthrough follows one sentence, “The river flooded the bank”, through self-attention: queries, keys and values, softmax weights, the context-aware result, causal masking, many heads and layers, and the cost of long contexts.',
  },
  {
    ...W('prompting-rag-fine-tuning', 'Prompting vs RAG vs fine-tuning', 'ai', 'decision', 'live'),
    intro: 'When a language model’s answers aren’t good enough, which fix should you reach for? This decision walkthrough runs four scenarios through a short tree: better prompts, retrieval-augmented generation, fine-tuning, and a case where none of them is the answer.',
  },
  {
    ...W('tokenisation-context-window', 'Tokenisation and the context window', 'ai', 'archimate', 'live'),
    intro: 'Language models read tokens, not words, and every request has a fixed token budget. This walkthrough splits a sentence into tokens, explains why counts vary, then fills a context window with a system prompt, history, documents, a question and room for the answer.',
  },
  {
    ...W('rag-chunking-strategies', 'Chunking strategies for RAG', 'ai', 'archimate', 'live'),
    intro: 'A RAG system can only retrieve what its chunks contain. This walkthrough splits the same policy document several ways, fixed-size, overlapping, structure-aware and semantic, and shows how each affects whether a real question gets a complete answer.',
  },
  {
    ...W('hybrid-search-reranking', 'Hybrid search and reranking', 'ai', 'archimate', 'live'),
    intro: 'Keyword search and vector search each miss things the other finds. This walkthrough runs a question containing an error code through both, merges the rankings with reciprocal rank fusion, reranks the shortlist and sends only the best chunks to the model.',
  },
  {
    ...W('hnsw-vector-index', 'Vector index (HNSW) search', 'ai', 'archimate', 'live'),
    intro: 'Vector databases don’t compare a query with every stored embedding. This walkthrough follows a search through an HNSW index: greedy hops across sparse upper layers, a wider search at the bottom, how new vectors are added and the settings that trade speed for recall.',
  },
  {
    ...W('graphrag', 'GraphRAG', 'ai', 'archimate', 'live'),
    intro: 'Some questions need the whole collection, not the closest few chunks. This walkthrough builds a GraphRAG index from incident reports, with entities, a knowledge graph, communities and summaries, then answers a big-picture question with map-reduce and a specific one from the graph.',
  },
  {
    ...W('model-context-protocol', 'Model Context Protocol (MCP)', 'mcp', 'archimate', 'live'),
    intro: 'MCP is how many AI apps now connect to tools. This walkthrough follows a question from a user to a ticketing tool and back: the host and its clients, tool discovery, the model choosing a call, the user approving it, and why every server is treated as untrusted.',
  },
  {
    ...W('mcp-stdio-tool-call', 'An MCP tool call, message by message', 'mcp', 'sequence', 'live'),
    intro: 'What actually passes between an AI app and an MCP server on your computer? This sequence diagram follows one question through every message: starting the server, discovery, the tool list, your approval, the call and its result, using the July 2026 version of the protocol, which dropped the opening handshake.',
  },
  {
    ...W('mcp-remote-oauth', 'Remote MCP servers and OAuth', 'mcp', 'sequence', 'live'),
    intro: 'A remote MCP server needs to know who you are, without the AI app ever seeing your password. This sequence diagram follows the sign-in from the first 401 to a working token, then shows how an app asks for more access later and why a server must never pass your token on.',
  },
  {
    ...W('where-mcp-fits', 'Where MCP fits: function calling, plugins and APIs', 'mcp', 'archimate', 'live'),
    intro: 'Do you need an MCP server, or is function calling enough? This walkthrough puts function calling, product plugins and MCP side by side on one architecture diagram, shows how they work together, and ends with a simple way to choose.',
  },
  {
    ...W('multi-agent-orchestration', 'Multi-agent orchestration', 'ai', 'archimate', 'live'),
    intro: 'Some AI tasks are better split across several agents. This walkthrough follows a lead agent planning a product comparison, three workers researching in parallel, a reviewer catching a mistake, and the extra cost that comes with it.',
  },
  {
    ...W('prompt-injection-guardrails', 'Prompt injection and guardrails', 'ai', 'archimate', 'live'),
    intro: 'An AI assistant that reads email can be told what to do by the email. This walkthrough follows an indirect prompt injection through an email assistant and shows the layers that stop it doing harm: input checks, output checks, least privilege and human approval.',
  },
  {
    ...W('llm-evaluation-pipeline', 'LLM evaluation pipeline', 'ai', 'archimate', 'live'),
    intro: 'Without tests, every prompt tweak is a gamble. This walkthrough runs a change to a helpdesk assistant through an evaluation pipeline: a test set, code checks, an LLM judge, human spot-checks, a comparison with the baseline, a release gate and feedback from production.',
  },
  {
    ...W('lora-fine-tuning', 'LoRA fine-tuning', 'ai', 'archimate', 'live'),
    intro: 'LoRA is the most common way to fine-tune large models on modest hardware. This walkthrough follows one layer: the frozen original weights, two small matrices that learn the change, training only those, adapter files, merging and QLoRA.',
  },
  {
    ...W('quantisation-webgpu', 'Quantisation and models in the browser with WebGPU', 'ai', 'archimate', 'live'),
    intro: 'Language models can run in a web page, with nothing sent to a server. This walkthrough shrinks a model by storing its weights in fewer bits, then downloads it into the browser, runs it on the GPU with WebGPU and keeps a pasted log on the device.',
  },
  {
    ...W('mlops-lifecycle', 'The MLOps lifecycle', 'ai', 'archimate', 'live'),
    intro: 'A model that works in a notebook still has to be deployed, watched and retrained. This walkthrough follows a ticket-routing model through an MLOps pipeline, from validated data to registry, deployment, drift and automated retraining.',
  },
  {
    ...W('diffusion-image-generation', 'How diffusion image generation works', 'ai', 'archimate', 'live'),
    intro: 'Text-to-image models create pictures by removing noise. This walkthrough shows how a diffusion model is trained, then generates an image from a prompt: random noise, a text encoder, step-by-step denoising with guidance, and a decoder.',
  },
  {
    ...W('shared-responsibility-model', 'The shared responsibility model', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Moving to the cloud does not hand over all of security. This walkthrough lines up on-premises, IaaS, PaaS and SaaS layer by layer, showing what the provider takes over at each step and what always stays with you.',
  },
  {
    ...W('active-active-vs-passive', 'Active-active vs active-passive multi-region', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Running in two regions can mean very different things. This walkthrough takes one app through a regional outage twice, first as active-passive with a warm standby and then as active-active, showing failover, data loss, conflicts and cost.',
  },
  {
    ...W('iac-plan-apply-drift', 'Infrastructure as code: plan, apply, drift', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Infrastructure as code only works if the code stays the truth. This walkthrough follows one change from a pull request through plan, review and apply with a state lock, then shows a manual portal change being caught as drift.',
  },
  {
    ...W('gitops-reconcile-loop', 'GitOps reconcile loop', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'GitOps turns deployment into a commit. This walkthrough follows a new version from CI to the config repo, then watches a controller like Argo CD or Flux sync it, undo a manual kubectl change and roll back with a revert.',
  },
  {
    ...W('vms-containers-serverless', 'VMs vs containers vs serverless', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'There are three common ways to run the same code in the cloud. This walkthrough deploys one order API on VMs, containers and serverless functions side by side, then puts each through a traffic spike and a quiet night.',
  },
  {
    ...W('finops-cost-allocation', 'FinOps: cost allocation and showback', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'A cloud bill only changes behaviour when teams can see their share. This walkthrough takes one month of spend from a tagging policy and the billing export to per-team showback, dealing with untagged and shared costs on the way.',
  },
  {
    ...W('opentelemetry-trace', 'A trace with OpenTelemetry', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'When a request crosses four services, logs alone rarely show where it slowed down. This walkthrough traces one slow checkout with OpenTelemetry, from the first span through context propagation and the Collector to the waterfall view.',
  },
  {
    ...W('mqtt-publish-subscribe', 'MQTT publish and subscribe', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'MQTT is how many IoT devices talk to the cloud. This walkthrough connects sensors and apps to a broker, then follows subscriptions with wildcards, a publish with QoS, a retained value and a Last Will when a sensor loses power.',
  },
  {
    ...W('iot-device-provisioning', 'IoT device provisioning at scale', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Typing keys into 20,000 devices does not scale. This walkthrough follows one gateway from the factory, where it gets a unique certificate, through first-boot attestation and hub allocation, to being revoked after it is stolen.',
  },
  {
    ...W('edge-vs-cloud-processing', 'Edge processing vs cloud', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'Not every sensor reading needs to reach the cloud. This walkthrough monitors a factory motor two ways, streaming everything versus processing on an edge gateway, and shows where each kind of work belongs.',
  },
  {
    ...W('digital-twin-telemetry', 'A digital twin updating from telemetry', 'cloud-infrastructure', 'archimate', 'live'),
    intro: 'A digital twin is more than a 3D model. This walkthrough builds a twin graph of an office, then follows sensor telemetry into it, watches changes roll up to the floor, and tests a fix on the twin before sending it to the real equipment.',
  },
  {
    ...W('problem-management', 'Problem management: from incidents to known error', 'itsm-sre', 'archimate', 'live'),
    intro: 'Fixing the same incident every week is a sign of an unmanaged problem. This walkthrough follows a run of VPN drops from incident records to a problem, root cause, a known error the service desk can use, and the change that ends them.',
  },
  {
    ...W('chaos-engineering-experiment', 'A chaos engineering experiment', 'itsm-sre', 'archimate', 'live'),
    intro: 'Chaos engineering is careful science, not breaking things for fun. This walkthrough runs one experiment end to end: a steady state, a hypothesis, injected latency for 5% of shoppers, an abort, a retry storm found and fixed, and a passing re-run.',
  },
  {
    ...W('sap-clean-core', 'S/4HANA clean core and SAP BTP extensions', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Custom code that changes SAP itself is the main reason upgrades stall. This walkthrough contrasts the old modification approach with a clean core, then builds the same needs three cleaner ways: key user, ABAP Cloud and side-by-side on SAP BTP.',
  },
  {
    ...W('sap-procure-to-pay', 'Procure-to-Pay in S/4HANA', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Procure-to-Pay is where purchasing and finance meet in SAP. This walkthrough follows 20 monitors from a purchase requisition through release, purchase order, goods receipt, invoice matching and the payment run, with the accounting each step posts.',
  },
  {
    ...W('sap-order-to-cash', 'Order-to-Cash in S/4HANA', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Order-to-Cash connects a customer’s order to the money arriving. This walkthrough follows a 200-unit order through S/4HANA: pricing and credit check, delivery, goods issue, billing and payment, with the accounting each step creates.',
  },
  {
    ...W('sap-universal-journal', 'Record-to-Report and the Universal Journal', 'enterprise-apps', 'archimate', 'live'),
    intro: 'The Universal Journal is the biggest change in SAP finance for decades. This walkthrough shows postings from purchasing, sales, assets and payroll landing as single lines in ACDOCA, then follows the period close and real-time reporting.',
  },
  {
    ...W('sap-plan-to-produce', 'Plan-to-Produce in S/4HANA', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Manufacturing in SAP runs from a demand signal to finished goods in stock. This walkthrough follows 500 e-bikes through the MRP run, planned and production orders, component issue, confirmation, goods receipt and settlement.',
  },
  {
    ...W('sap-successfactors-hire-to-retire', 'Hire-to-Retire with SAP SuccessFactors', 'enterprise-apps', 'archimate', 'live'),
    intro: 'HR data drives payroll, access and finance. This walkthrough follows one engineer through SAP SuccessFactors from recruiting and onboarding to Employee Central, payroll, account provisioning and finance, and out again when she leaves.',
  },
  {
    ...W('sap-authorisation-concept', 'The SAP authorisation concept', 'enterprise-apps', 'decision', 'live'),
    intro: 'Every SAP action is guarded by authorisation checks. This decision walkthrough follows three attempts to post a supplier invoice, showing PFCG roles and profiles, the S_TCODE start check and the activity and company code fields of F_BKPF_BUK.',
  },
  {
    ...W('sap-transport-management', 'SAP transport management: DEV to QAS to PRD', 'enterprise-apps', 'archimate', 'live'),
    intro: 'SAP changes travel through a landscape, not straight into production. This walkthrough records a change in development, releases it, imports and tests it in quality assurance, moves it to production in a change window, then adds Git with gCTS.',
  },
  {
    ...W('sap-integration-options', 'SAP integration options: IDoc, BAPI, OData, Integration Suite', 'enterprise-apps', 'archimate', 'live'),
    intro: 'There is more than one way into SAP. This walkthrough meets four real needs with four integration styles, an EDI order as an IDoc, a stock lookup by BAPI, a portal on OData and a CRM through SAP Integration Suite, and says when to use each.',
  },
  {
    ...W('sap-fiori-request-path', 'Fiori request path to S/4HANA', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Opening a Fiori app sets off a chain of requests. This walkthrough follows one from the launchpad through the Web Dispatcher and SAP Gateway to CDS views on HANA, and shows the three authorisation checks behind most access tickets.',
  },
  {
    ...W('sap-business-partner', 'The SAP Business Partner model', 'enterprise-apps', 'archimate', 'live'),
    intro: 'S/4HANA treats a company that is both your customer and your supplier as one record. This walkthrough moves Fabrikam from two old masters into one Business Partner with roles, CVI and a contact person, then shows it used in sales and purchasing.',
  },
  {
    ...W('sap-s4hana-migration-paths', 'Migration paths to S/4HANA', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Every SAP ECC customer has to choose a route to S/4HANA. This walkthrough starts from one system with 15 years of history, runs the readiness check, then follows greenfield, brownfield and selective data transition side by side.',
  },
  {
    ...W('rise-with-sap', 'RISE with SAP: who runs what', 'enterprise-apps', 'archimate', 'live'),
    intro: 'RISE with SAP moves the running of S/4HANA to SAP, but not everything. This walkthrough lays out the customer, SAP and the hyperscaler side by side and shows which layers each one runs, and where joint work is still needed.',
  },
  {
    ...W('sap-event-mesh', 'Events with SAP Event Mesh', 'enterprise-apps', 'archimate', 'live'),
    intro: 'Events let S/4HANA tell other systems what changed without calling each one. This walkthrough follows one Business Partner change from a standard event through SAP Event Mesh to three subscriber queues, including one consumer that was down.',
  },
]

export const catalogueItem = (slug: string) => WALKTHROUGHS.find((w) => w.slug === slug)
export const shipped = () => WALKTHROUGHS.filter((w) => w.status !== 'planned')
