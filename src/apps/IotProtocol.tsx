'use client'
import Link from '../components/Link'
import { SourceLinks, type ToolProps } from './kit'
import { AdvisorTool } from './kit/AdvisorTool'
import { CANDIDATES, LAST_CHECKED, QUESTIONS, SOURCES, SPECS } from './IotProtocol.data'

export default function IotProtocol({ query }: ToolProps) {
  return (
    <>
      <AdvisorTool tool="iot-protocol-selector" questions={QUESTIONS} candidates={CANDIDATES} query={query} top={4}
        sample={{ range: ['site'], power: ['years'], data: ['tiny'], downlink: ['rare'], infra: ['own'], market: ['outdoor'], fees: ['no'] }}
        note={`Ranges and rates are typical, not guaranteed: walls, antennas, interference and spreading factor all change them, so test on site. In the UK, 3G has been switched off and 2G will close by 2033, so don’t design new products around 2G or 3G modules. Last checked ${LAST_CHECKED}. Runs in your browser.`} />
      <section className="tool" aria-labelledby="iot-specs">
        <h3 id="iot-specs">Side by side</h3>
        <div className="table-wrap"><table className="result compact">
          <thead><tr><th>Technology</th><th>Typical range</th><th>Data rate</th><th>Power</th><th>Topology</th><th>Band</th><th>IP-native</th></tr></thead>
          <tbody>{SPECS.map((s) => <tr key={s.id}><td>{CANDIDATES.find((c) => c.id === s.id)!.name}</td><td>{s.range}</td><td>{s.rate}</td><td>{s.power}</td><td>{s.topology}</td><td>{s.band}</td><td>{s.ip}</td></tr>)}</tbody>
        </table></div>
        <p className="note">Next steps: size the traffic with the <Link href="/apps/iot-data-volume">sensor data volume calculator</Link>, check battery life with the <Link href="/apps/iot-battery-calculator">battery calculator</Link>, and for LoRaWAN work out airtime with the <Link href="/apps/lorawan-airtime">airtime calculator</Link>.<SourceLinks sources={SOURCES} /></p>
      </section>
    </>
  )
}
