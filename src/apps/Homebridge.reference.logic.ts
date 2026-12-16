import { PLUGINS_CHECKED, RECIPES, referenceRows } from './Homebridge.plugins'

/** Markdown for the page's Markdown twin (the same content as Homebridge.reference.tsx). */
export function referenceMarkdown(): string {
  return [
    '## Plugins with a form',
    `Homebridge Verified plugins updated in the last year; each form is drawn from the plugin’s own config.schema.json at the version shown (checked ${PLUGINS_CHECKED}). Any other plugin works with the JSON editor.`,
    '',
    '| Plugin | Package | Version | Block | Needs |',
    '| --- | --- | --- | --- | --- |',
    ...referenceRows().map((r) => `| ${r.label} | [${r.name}](${r.repo}) | ${r.version} | \`"${r.type}": "${r.alias}"\` | Homebridge ${r.homebridge || 'any'}, Node.js ${r.node || 'any'} |`),
    '',
    '### Recipes',
    ...RECIPES.map((r) => `- **${r.label}** (${r.plugin}): ${r.note}`),
  ].join('\n')
}
