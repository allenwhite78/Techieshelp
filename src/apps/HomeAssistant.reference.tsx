import Link from '../components/Link'
import { actionRows, conditionRows, triggerRows, type RefRow } from './HomeAssistant.reference.logic'

/**
 * Server-rendered reference for the Home Assistant YAML Generator page (smart home handoff §1.10): every trigger,
 * condition and action the form builds, with the YAML key it writes. Generated from the tool's own code.
 */
function Table({ id, caption, rows }: { id: string; caption: string; rows: RefRow[] }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={caption}>
      <table className="ha-ref-table" id={id}>
        <caption className="sr-only">{caption}</caption>
        <thead><tr><th scope="col">What</th><th scope="col">YAML it writes</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>
                {r.key.split(' / ').map((k, i) => <span key={k}>{i > 0 && ' or '}<code>{k}</code></span>)}
                {r.note && <span className="muted"> ({r.note})</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function HomeAssistantReference() {
  return (
    <section aria-labelledby="ha-reference" className="ha-ref">
      <h2 className="sub" id="ha-reference">Everything the generator builds</h2>
      <p>
        Every trigger, condition and action the form offers, with the YAML key it writes. It uses the syntax Home Assistant has used since 2024.10
        (<code>triggers:</code>, <code>conditions:</code> and <code>actions:</code>, with <code>trigger:</code> and <code>action:</code> in each item).
        Anything not listed can go in an “Other action” step, or you can paste it on the Check or upgrade tab.
      </p>
      <h3 id="ha-triggers">Triggers ({triggerRows().length})</h3>
      <Table id="ha-trigger-table" caption="Triggers and the YAML they write" rows={triggerRows()} />
      <h3 id="ha-conditions">Conditions ({conditionRows().length})</h3>
      <Table id="ha-condition-table" caption="Conditions and the YAML they write" rows={conditionRows()} />
      <h3 id="ha-actions">Actions ({actionRows().length})</h3>
      <Table id="ha-action-table" caption="Actions and the YAML they write" rows={actionRows()} />
      <h3 id="ha-related">Works well with</h3>
      <ul>
        <li><Link href="/apps/esphome-builder">ESPHome Config Builder</Link>: make the sensors and switches your automations use.</li>
        <li><Link href="/apps/mqtt-topic-designer">MQTT Topic &amp; ACL Designer</Link>: plan the topics behind MQTT triggers and MQTT entities.</li>
        <li><Link href="/guides/caddy-reverse-proxy-automatic-https">Caddy reverse proxy with automatic HTTPS</Link>: put Home Assistant behind HTTPS, then set the trusted proxy on the Configuration tab.</li>
      </ul>
    </section>
  )
}
