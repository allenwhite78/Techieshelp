import type { ReferenceData } from '../engine/types'
import { cloudServiceEquivalents } from './cloud-service-equivalents'
import { entraId } from './entra-id'

/**
 * Every data-driven reference (reference guides handoff §R0). To add one: write a data file in this folder
 * (a CatalogueRef or FrameworkRef from ../engine/types), import it here and add it to the list. It gets a page at
 * /reference/<id>, a hub card, a Markdown twin, llms.txt and sitemap entries once its `published` is true.
 * `src/reference/engine/engine.test.ts` checks every entry: sources, anchors and internal links.
 */
export const REFERENCES: ReferenceData[] = [cloudServiceEquivalents, entraId]
