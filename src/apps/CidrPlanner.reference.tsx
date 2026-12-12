import Link from '../components/Link'
import { PLATFORM, parseCidr, size, subnetInfo, type Cidr } from './CidrPlanner.logic'

/**
 * Subnet calculator reference for the CIDR & Subnet Planner page (SEO quick win E.5): a subnet mask table and
 * worked /24, /26 and /30 examples. Rendered on the server, so it's in the HTML for search engines and readers
 * on slow phones, and every number comes from the same code as the tool.
 */

const PREFIXES = [8, 12, 16, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32]
const fmt = (n: number) => n.toLocaleString('en-GB')
const orDash = (n: number | null) => (n === null ? '—' : fmt(n))

/** The examples are fictional documentation ranges (RFC 1918). */
const EXAMPLES: { cidr: string; why: string }[] = [
  { cidr: '192.168.10.0/24', why: 'The classic office LAN: one /24 gives 254 usable addresses.' },
  { cidr: '192.168.10.64/26', why: 'A quarter of that /24, for example a server VLAN of up to 62 hosts.' },
  { cidr: '10.0.0.8/30', why: 'A point-to-point link between two routers: exactly two usable addresses.' },
]

export function rows() {
  return PREFIXES.map((p) => {
    const i = subnetInfo(parseCidr(`0.0.0.0/${p}`) as Cidr)
    return { prefix: p, mask: i.mask, wildcard: i.wildcard, total: size(p), usable: i.usableHosts, azure: i.azureUsable, aws: i.awsUsable }
  })
}

export function examples() {
  return EXAMPLES.map((e) => ({ ...e, info: subnetInfo(parseCidr(e.cidr) as Cidr) }))
}

export default function SubnetReference() {
  return (
    <section aria-labelledby="subnet-reference" className="subnet-ref">
      <h2 className="sub" id="subnet-reference">Subnet mask cheat table</h2>
      <p>
        Every prefix length with its subnet mask, wildcard mask (for Cisco ACLs and OSPF) and how many addresses it holds. On a normal network the first address is the network and the last is the broadcast,
        so usable hosts are two fewer. Azure and AWS reserve five addresses in every subnet. A /31 is the exception for point-to-point links (RFC 3021), and a /32 is a single host.
      </p>
      <div className="table-wrap">
        <table className="result compact mono">
          <caption className="sr-only">Subnet masks by prefix length</caption>
          <thead><tr><th scope="col">Prefix</th><th scope="col">Subnet mask</th><th scope="col">Wildcard</th><th scope="col">Addresses</th><th scope="col">Usable hosts</th><th scope="col">Usable in Azure</th><th scope="col">Usable in AWS</th></tr></thead>
          <tbody>
            {rows().map((r) => (
              <tr key={r.prefix} id={`prefix-${r.prefix}`}>
                <th scope="row">/{r.prefix}</th><td>{r.mask}</td><td>{r.wildcard}</td><td>{fmt(r.total)}</td><td>{fmt(r.usable)}</td><td>{orDash(r.azure)}</td><td>{orDash(r.aws)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{PLATFORM.azure.note} AWS subnets must be between /16 and /28. A dash means the platform doesn’t allow that size.</p>

      <h2 className="sub" id="worked-examples">Worked examples: /24, /26 and /30</h2>
      <div className="subnet-examples">
        {examples().map(({ cidr, why, info }) => (
          <div key={cidr} className="card" style={{ padding: '14px 18px' }}>
            <h3 className="mono" style={{ marginTop: 0 }}>{cidr}</h3>
            <p>{why}</p>
            <dl className="mono subnet-dl">
              <dt>Subnet mask</dt><dd>{info.mask}</dd>
              <dt>Network address</dt><dd>{info.network}</dd>
              <dt>First usable</dt><dd>{info.first}</dd>
              <dt>Last usable</dt><dd>{info.last}</dd>
              <dt>Broadcast</dt><dd>{info.broadcast}</dd>
              <dt>Usable hosts</dt><dd>{fmt(info.usableHosts)}</dd>
            </dl>
          </div>
        ))}
      </div>
      <p>
        The rule behind every example: a /n network has 2<sup>32−n</sup> addresses, starts on a multiple of that size, and ends one address before the next block starts.
        Planning a whole VNet or VPC? Read <Link href="/articles/subnet-planning-azure-aws-guide">how to plan subnets in Azure and AWS</Link>, then size each subnet with the planner above.
      </p>
    </section>
  )
}
