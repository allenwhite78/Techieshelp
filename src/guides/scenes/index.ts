/**
 * "What you'll build" diagrams for setup guides. Each is an ordinary walkthrough scene (src/walkthroughs/types),
 * drawn by the walkthrough engine: its steps are the build stages that "Play overview" runs, and each guide
 * step's `diagramFocus` picks the nodes to highlight. Add each new scene file here.
 *
 * Notation (part 2 §2.5): AWS guides use the official AWS icons, Azure and Microsoft cloud guides the official
 * Azure icons, everything else ArchiMate or the network notation.
 */
import type { Scene } from '../../walkthroughs/types'
import { withIcons } from '../../walkthroughs/icons'
import { engineFixtureScene } from './engine-fixture'
import { entraTenantBaselineScene } from './entra-tenant-baseline'
import { entraBreakGlassScene } from './entra-break-glass'
import { conditionalAccessBaselineScene } from './conditional-access-baseline'
import { exchangeEmailAuthScene } from './exchange-email-auth'
import { awsAccountLockdownScene } from './aws-account-lockdown'
import { azureHubAndSpokeScene } from './azure-hub-and-spoke'
import { opnsenseBaselineScene } from './opnsense-baseline'
import { fortigateAzureVpnScene } from './fortigate-azure-vpn'
import { caddyReverseProxyScene } from './caddy-reverse-proxy'
import { githubPullOnlyDeployScene } from './github-pull-only-deploy'
import { intuneWindowsLapsScene } from './intune-windows-laps'
import { entraSsprScene } from './entra-sspr'
import { sharepointExternalSharingScene } from './sharepoint-external-sharing'
import { defenderO365PresetsScene } from './defender-o365-presets'
import { azureBudgetsScene } from './azure-budgets'
import { entraAppRotationScene } from './entra-app-rotation'
import { intuneBitlockerScene } from './intune-bitlocker'
import { azureKeyVaultMiScene } from './azure-key-vault-mi'
import { azureBastionScene } from './azure-bastion'
import { exchangeSharedRoomScene } from './exchange-shared-room'
import { azurePrivateEndpointScene } from './azure-private-endpoint'
import { azureBackupVmsScene } from './azure-backup-vms'
import { azureLogAnalyticsScene } from './azure-log-analytics'
import { teamsExternalGuestScene } from './teams-external-guest'
import { defenderAsrScene } from './defender-asr'
import { appServiceVnetScene } from './app-service-vnet'
import { swaEntraScene } from './swa-entra'
import { defenderForCloudScene } from './defender-for-cloud'
import { azureArcScene } from './azure-arc'
import { updateRingsScene } from './update-rings'
import { entraB2bScene } from './entra-b2b'
import { entraAccessReviewsScene } from './entra-access-reviews'
import { entraSamlScene } from './entra-saml'
import { purviewLabelsScene } from './purview-labels'
import { purviewRetentionScene } from './purview-retention'
import { purviewDlpScene } from './purview-dlp'
import { intuneMamScene } from './intune-mam'
import { mdeOnboardingScene } from './mde-onboarding'
import { autopilotScene } from './autopilot'
import { azureSiteRecoveryScene } from './azure-site-recovery'
import { entraCloudSyncScene } from './entra-cloud-sync'
import { intuneMacosScene } from './intune-macos'
import { adForestScene } from './ad-forest'
import { dnsDhcpScene } from './dns-dhcp'
import { dfsNamespacesScene } from './dfs-namespaces'

export const GUIDE_SCENES: Record<string, Scene> = Object.fromEntries([engineFixtureScene, entraTenantBaselineScene, entraBreakGlassScene, conditionalAccessBaselineScene, exchangeEmailAuthScene, awsAccountLockdownScene, azureHubAndSpokeScene, opnsenseBaselineScene, fortigateAzureVpnScene, caddyReverseProxyScene, githubPullOnlyDeployScene, intuneWindowsLapsScene, entraSsprScene, sharepointExternalSharingScene, defenderO365PresetsScene, azureBudgetsScene, entraAppRotationScene, intuneBitlockerScene, azureKeyVaultMiScene, azureBastionScene, exchangeSharedRoomScene, azurePrivateEndpointScene, azureBackupVmsScene, azureLogAnalyticsScene, teamsExternalGuestScene, defenderAsrScene, appServiceVnetScene, swaEntraScene, defenderForCloudScene, azureArcScene, updateRingsScene, entraB2bScene, entraAccessReviewsScene, entraSamlScene, purviewLabelsScene, purviewRetentionScene, purviewDlpScene, intuneMamScene, mdeOnboardingScene, autopilotScene, azureSiteRecoveryScene, entraCloudSyncScene, intuneMacosScene, adForestScene, dnsDhcpScene, dfsNamespacesScene].map((s) => [s.slug, withIcons(s)]))

export const getGuideScene = (slug?: string | null): Scene | undefined => (slug ? GUIDE_SCENES[slug] : undefined)
