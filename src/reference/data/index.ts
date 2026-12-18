import type { ReferenceData } from '../engine/types'
import { bpmn } from './bpmn'
import { cloudServiceEquivalents } from './cloud-service-equivalents'
import { cyberEssentials } from './cyber-essentials'
import { entraId } from './entra-id'
import { nistCsf } from './nist-csf'
import { owaspTop10 } from './owasp-top-10'
import { graphPermissions } from './graph-permissions'
import { m365LicenceFeatures } from './m365-licence-features'
import { mitreAttack } from './mitre-attack'
import { awsServices } from './aws-services'
import { azureServices } from './azure-services'

/**
 * Every data-driven reference (reference guides handoff §R0). To add one: write a data file in this folder
 * (a CatalogueRef or FrameworkRef from ../engine/types), import it here and add it to the list. It gets a page at
 * /reference/<id>, a hub card, a Markdown twin, llms.txt and sitemap entries once its `published` is true.
 * `src/reference/engine/engine.test.ts` checks every entry: sources, anchors and internal links.
 */
export const REFERENCES: ReferenceData[] = [cloudServiceEquivalents, entraId, nistCsf, cyberEssentials, owaspTop10, graphPermissions, m365LicenceFeatures, bpmn, mitreAttack, awsServices, azureServices]
