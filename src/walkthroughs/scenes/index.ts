import type { Scene } from '../types'
import { kerberosAuthentication } from './kerberos-authentication'
import { ntlmChallengeResponse } from './ntlm-challenge-response'
import { oauth2Pkce } from './oauth2-authorisation-code-pkce'
import { samlSingleSignOn } from './saml-single-sign-on'
import { openidConnectTokens } from './openid-connect-tokens'
import { conditionalAccessEvaluation } from './conditional-access-evaluation'
import { mfaNumberMatching } from './mfa-number-matching'
import { zeroTrustRequestPath } from './zero-trust-request-path'
import { ransomwareKillChain } from './ransomware-kill-chain'
import { pkiCertificateChain } from './pki-certificate-chain'
import { dnsResolution } from './dns-resolution'
import { tls13Handshake } from './tls-13-handshake'
import { tcpHandshake } from './tcp-handshake'
import { dhcpDora } from './dhcp-dora'
import { natPortForwarding } from './nat-port-forwarding'
import { bgpRoutePropagation } from './bgp-route-propagation'
import { vpnVsZtna } from './vpn-vs-ztna'
import { loadBalancerBackendChoice } from './load-balancer-backend-choice'
import { cdnCacheHitMiss } from './cdn-cache-hit-miss'
import { mailFlowSpfDkimDmarc } from './mail-flow-spf-dkim-dmarc'
import { exchangeHybridMailRouting } from './exchange-hybrid-mail-routing'
import { azureHubSpokePacketPath } from './azure-hub-spoke-packet-path'
import { privateEndpointDns } from './private-endpoint-dns'
import { autoscalingUnderLoad } from './autoscaling-under-load'
import { kubernetesServiceRequest } from './kubernetes-service-request'
import { containerBuildDeploy } from './container-build-deploy'
import { blueGreenVsCanary } from './blue-green-vs-canary'
import { backup321Restore } from './backup-3-2-1-restore'
import { drFailoverFailback } from './dr-failover-failback'
import { requestThroughAllLayers } from './request-through-all-layers'
import { capabilityToApplicationMap } from './capability-to-application-map'

/** Built scenes by slug. Add each new scene file here. */
export const SCENES: Record<string, Scene> = Object.fromEntries(
  [kerberosAuthentication, ntlmChallengeResponse, oauth2Pkce, samlSingleSignOn, openidConnectTokens, conditionalAccessEvaluation, mfaNumberMatching, zeroTrustRequestPath, ransomwareKillChain, pkiCertificateChain, dnsResolution, tls13Handshake, tcpHandshake, dhcpDora, natPortForwarding, bgpRoutePropagation, vpnVsZtna, loadBalancerBackendChoice, cdnCacheHitMiss, mailFlowSpfDkimDmarc, exchangeHybridMailRouting, azureHubSpokePacketPath, privateEndpointDns, autoscalingUnderLoad, kubernetesServiceRequest, containerBuildDeploy, blueGreenVsCanary, backup321Restore, drFailoverFailback, requestThroughAllLayers, capabilityToApplicationMap].map((s) => [s.slug, s]),
)

export const getScene = (slug: string): Scene | undefined => SCENES[slug]
