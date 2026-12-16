import { referenceMarkdown as homebridge } from './Homebridge.reference.logic'

/** Markdown for the server-rendered reference sections on tool pages (TOOL_REFERENCE), so the Markdown twin carries them too. */
export const TOOL_REFERENCE_MD: Record<string, () => string> = {
  'homebridge-config-builder': homebridge,
}
