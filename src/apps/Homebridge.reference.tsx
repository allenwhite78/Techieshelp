import Link from '../components/Link'
import { PLUGINS_CHECKED, RECIPES, referenceRows } from './Homebridge.plugins'

/**
 * Server-rendered reference for the Homebridge Config Builder page (smart home handoff §2.8): every plugin with a
 * form, pinned to the version its settings schema was read from, and the recipes. Generated from the tool's data.
 */
export default function HomebridgeReference() {
  const rows = referenceRows()
  return (
    <section aria-labelledby="hb-reference" className="ha-ref">
      <h2 className="sub" id="hb-reference">Plugins with a form</h2>
      <p>
        These {rows.length} plugins are Homebridge Verified and were updated in the last year. Each form is drawn from the plugin’s own config.schema.json at the version shown (checked {PLUGINS_CHECKED}).
        Any other plugin works too, with the JSON editor.
      </p>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Plugins with a form">
        <table className="ha-ref-table">
          <caption className="sr-only">Homebridge plugins with a form, their versions and requirements</caption>
          <thead><tr><th scope="col">Plugin</th><th scope="col">Package and version</th><th scope="col">Block</th><th scope="col">Needs</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.label}</th>
                <td><a href={r.repo} rel="noopener" target="_blank"><code>{r.name}</code></a> {r.version} <span className="muted">({r.license})</span></td>
                <td><code>{`"${r.type}": "${r.alias}"`}</code></td>
                <td className="small">Homebridge <code>{r.homebridge || 'any'}</code>, Node.js <code>{r.node || 'any'}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 id="hb-recipes">Recipes ({RECIPES.length})</h3>
      <ul>{RECIPES.map((r) => <li key={r.key}><strong>{r.label}</strong> ({r.plugin}): {r.note}</li>)}</ul>
      <h3 id="hb-related">Works well with</h3>
      <ul>
        <li><Link href="/apps/home-assistant-yaml">Home Assistant YAML Generator</Link>: Home Assistant’s own HomeKit Bridge, on its Configuration tab.</li>
        <li><Link href="/apps/mqtt-topic-designer">MQTT Topic &amp; ACL Designer</Link>: plan topics for Zigbee2MQTT and other MQTT devices.</li>
        <li><Link href="/apps/esphome-builder">ESPHome Config Builder</Link>: ESP32 sensors and switches.</li>
        <li><Link href="/guides/docker-compose-ubuntu">Docker and Docker Compose on Ubuntu</Link>: run Homebridge in a container.</li>
      </ul>
    </section>
  )
}
