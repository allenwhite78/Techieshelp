/**
 * Seed content for setup guides: one file per guide, `src/seed/guides/<slug>.ts`, exporting a GuideData.
 * Add each file to GUIDE_SEEDS. Waves G1–G8 arrive in later PRs (GC2 onwards); GC1 ships the engine only.
 *
 * Series guides (SSO, site-to-site VPN, email authentication) build from a shared outline in ./patterns,
 * with the vendor-specific steps written fresh for each page (part 2 §2.7).
 */
import type { GuideData } from '../../guides/types'

/**
 * Related content, by slug. Required on every guide (enforced by guides.test.ts): it fills the page's sidebar
 * and "See how it works" / "Related reading" sections. Sync fills these only where the admin copy is empty.
 */
export type GuideRelated = { tools: string[]; walkthroughs: string[]; articles: string[]; cheatSheets?: string[]; guides?: string[] }
export type GuideSeed = Omit<GuideData, 'vendors'> & { vendors: string[]; related: GuideRelated }

import { entraIdTenantSecurityBaseline } from './entra-id-tenant-security-baseline'
import { entraBreakGlassAccounts } from './entra-break-glass-accounts'
import { conditionalAccessBaseline } from './conditional-access-baseline'
import { exchangeOnlineSpfDkimDmarc } from './exchange-online-spf-dkim-dmarc'
import { awsNewAccountLockdown } from './aws-new-account-lockdown'
import { azureHubAndSpokeNetwork } from './azure-hub-and-spoke-network'
import { opnsenseBaseline } from './opnsense-baseline'
import { fortigateAzureSiteToSiteVpn } from './fortigate-azure-site-to-site-vpn'
import { caddyReverseProxyAutomaticHttps } from './caddy-reverse-proxy-automatic-https'
import { githubActionsPullOnlyDeploy } from './github-actions-pull-only-deploy'
import { intuneWindowsLaps } from './intune-windows-laps'
import { entraSelfServicePasswordReset } from './entra-self-service-password-reset'
import { sharepointOnedriveExternalSharing } from './sharepoint-onedrive-external-sharing'
import { defenderOffice365PresetPolicies } from './defender-office-365-preset-policies'
import { azureBudgetsCostAlerts } from './azure-budgets-cost-alerts'
import { entraAppSecretCertificateRotation } from './entra-app-secret-certificate-rotation'
import { intuneBitlocker } from './intune-bitlocker'
import { azureKeyVaultManagedIdentity } from './azure-key-vault-managed-identity'
import { azureBastion } from './azure-bastion'
import { exchangeSharedRoomMailboxes } from './exchange-shared-room-mailboxes'
import { azurePrivateEndpointDns } from './azure-private-endpoint-dns'
import { azureBackupVms } from './azure-backup-vms'
import { azureLogAnalyticsAlerts } from './azure-log-analytics-alerts'
import { teamsExternalAccessGuestSettings } from './teams-external-access-guest-settings'
import { defenderAntivirusAsrBaseline } from './defender-antivirus-asr-baseline'
import { azureAppServiceVnetIntegration } from './azure-app-service-vnet-integration'
import { azureStaticWebAppsEntraSignIn } from './azure-static-web-apps-entra-sign-in'
import { defenderForCloudBaseline } from './defender-for-cloud-baseline'
import { azureArcServers } from './azure-arc-servers'
import { intuneWindowsUpdateRingsAutopatch } from './intune-windows-update-rings-autopatch'
import { entraB2bGuestSettings } from './entra-b2b-guest-settings'
import { entraAccessReviews } from './entra-access-reviews'
import { entraSamlSsoEnterpriseApp } from './entra-saml-sso-enterprise-app'
import { purviewSensitivityLabels } from './purview-sensitivity-labels'
import { purviewRetentionPolicies } from './purview-retention-policies'
import { purviewDataLossPrevention } from './purview-data-loss-prevention'
import { intuneAppProtectionPolicies } from './intune-app-protection-policies'
import { defenderEndpointOnboardingIntune } from './defender-endpoint-onboarding-intune'
import { intuneWindowsAutopilot } from './intune-windows-autopilot'
import { azureSiteRecovery } from './azure-site-recovery'
import { entraConnectCloudSync } from './entra-connect-cloud-sync'
import { intuneMacosEnrolment } from './intune-macos-enrolment'
import { activeDirectoryNewForest } from './active-directory-new-forest'
import { windowsServerDnsDhcp } from './windows-server-dns-dhcp'
import { dfsNamespaces } from './dfs-namespaces'
import { entraMfaPasskeyRollout } from './entra-mfa-passkey-rollout'
import { entraPrivilegedIdentityManagement } from './entra-privileged-identity-management'
import { intuneComplianceConditionalAccess } from './intune-compliance-conditional-access'
import { groupPolicySecurityBaseline } from './group-policy-security-baseline'
import { domainControllerUpgrade } from './domain-controller-upgrade'
import { wsusWindowsUpdates } from './wsus-windows-updates'
import { hyperVFailoverCluster } from './hyper-v-failover-cluster'
import { entraGlobalSecureAccessPrivateAccess } from './entra-global-secure-access-private-access'
import { azureLandingZoneStarter } from './azure-landing-zone-starter'
import { adCsTwoTierPki } from './ad-cs-two-tier-pki'
import { exchangeHybrid } from './exchange-hybrid'
import { azureSiteToSiteVpnGateway } from './azure-site-to-site-vpn-gateway'
import { aksBaselineCluster } from './aks-baseline-cluster'
import { windowsServer2016Upgrade2025 } from './windows-server-2016-upgrade-2025'
import { windowsServer2016EsuAzureArc } from './windows-server-2016-esu-azure-arc'
import { exchangeOnlineSmtpAuthBasic } from './exchange-online-smtp-auth-basic'
import { secureBoot2023Certificates } from './secure-boot-2023-certificates'
import { automateCertificateRenewal } from './automate-certificate-renewal'
import { mcpServerClaudeVscode } from './mcp-server-claude-vscode'
import { mcpServersSafelyOrganisation } from './mcp-servers-safely-organisation'
import { sqlServer2017Upgrade } from './sql-server-2017-upgrade'
import { windows1124h2FeatureUpdateIntune } from './windows-11-24h2-feature-update-intune'
import { vmwareToProxmoxMigration } from './vmware-to-proxmox-migration'
import { proxmoxCluster } from './proxmox-cluster'
import { proxmoxBackupServer } from './proxmox-backup-server'
import { hyperVFirstVms } from './hyper-v-first-vms'
import { awsVpcPublicPrivateSubnetsNat } from './aws-vpc-public-private-subnets-nat'
import { awsIamIdentityCenterEntraId } from './aws-iam-identity-center-entra-id'
import { awsEc2SessionManager } from './aws-ec2-session-manager'

/** Wave G1: guides 1–5 (GC2) and 6–10 (GC3). Guides 1–3 and OPNsense are lock-out risk: seeded as drafts for Chalks' review. */
export const GUIDE_SEEDS: GuideSeed[] = [entraIdTenantSecurityBaseline, entraBreakGlassAccounts, conditionalAccessBaseline, exchangeOnlineSpfDkimDmarc, awsNewAccountLockdown, azureHubAndSpokeNetwork, opnsenseBaseline, fortigateAzureSiteToSiteVpn, caddyReverseProxyAutomaticHttps, githubActionsPullOnlyDeploy, intuneWindowsLaps, entraSelfServicePasswordReset, sharepointOnedriveExternalSharing, defenderOffice365PresetPolicies, azureBudgetsCostAlerts, entraAppSecretCertificateRotation, intuneBitlocker, azureKeyVaultManagedIdentity, azureBastion, exchangeSharedRoomMailboxes, azurePrivateEndpointDns, azureBackupVms, azureLogAnalyticsAlerts, teamsExternalAccessGuestSettings, defenderAntivirusAsrBaseline, azureAppServiceVnetIntegration, azureStaticWebAppsEntraSignIn, defenderForCloudBaseline, azureArcServers, intuneWindowsUpdateRingsAutopatch, entraB2bGuestSettings, entraAccessReviews, entraSamlSsoEnterpriseApp, purviewSensitivityLabels, purviewRetentionPolicies, purviewDataLossPrevention, intuneAppProtectionPolicies, defenderEndpointOnboardingIntune, intuneWindowsAutopilot, azureSiteRecovery, entraConnectCloudSync, intuneMacosEnrolment, activeDirectoryNewForest, windowsServerDnsDhcp, dfsNamespaces, entraMfaPasskeyRollout, entraPrivilegedIdentityManagement, intuneComplianceConditionalAccess, groupPolicySecurityBaseline, domainControllerUpgrade, wsusWindowsUpdates, hyperVFailoverCluster, entraGlobalSecureAccessPrivateAccess, azureLandingZoneStarter, adCsTwoTierPki, exchangeHybrid, azureSiteToSiteVpnGateway, aksBaselineCluster, windowsServer2016Upgrade2025, windowsServer2016EsuAzureArc, exchangeOnlineSmtpAuthBasic, secureBoot2023Certificates, automateCertificateRenewal, mcpServerClaudeVscode, mcpServersSafelyOrganisation, sqlServer2017Upgrade, windows1124h2FeatureUpdateIntune, vmwareToProxmoxMigration, proxmoxCluster, proxmoxBackupServer, hyperVFirstVms, awsVpcPublicPrivateSubnetsNat, awsIamIdentityCenterEntraId, awsEc2SessionManager]
