import { referenceMarkdown as homeAssistant } from './HomeAssistant.reference.logic'
import { referenceMarkdown as homebridge } from './Homebridge.reference.logic'

/** Markdown for the server-rendered reference sections on tool pages (TOOL_REFERENCE), so the Markdown twin carries them too. */
export const TOOL_REFERENCE_MD: Record<string, () => string> = {
  'home-assistant-yaml': homeAssistant,
  'homebridge-config-builder': homebridge,
}
