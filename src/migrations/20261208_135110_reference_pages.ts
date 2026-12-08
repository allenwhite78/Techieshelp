import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_walkthroughs_scene_slug" ADD VALUE 'archimate-in-5-minutes' BEFORE 'request-through-all-layers';
  ALTER TYPE "public"."enum_walkthroughs_scene_slug" ADD VALUE 'c4-in-5-minutes' BEFORE 'request-through-all-layers';
  ALTER TYPE "public"."enum_walkthroughs_scene_slug" ADD VALUE 'togaf-in-5-minutes' BEFORE 'request-through-all-layers';
  ALTER TYPE "public"."enum_walkthroughs_notation" ADD VALUE 'togaf';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "walkthroughs" ALTER COLUMN "scene_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_walkthroughs_scene_slug";
  CREATE TYPE "public"."enum_walkthroughs_scene_slug" AS ENUM('kerberos-authentication', 'ntlm-challenge-response', 'oauth2-authorisation-code-pkce', 'saml-single-sign-on', 'openid-connect-tokens', 'conditional-access-evaluation', 'mfa-number-matching', 'zero-trust-request-path', 'ransomware-kill-chain', 'pki-certificate-chain', 'dns-resolution', 'tls-13-handshake', 'tcp-handshake', 'dhcp-dora', 'nat-port-forwarding', 'bgp-route-propagation', 'vpn-vs-ztna', 'load-balancer-backend-choice', 'cdn-cache-hit-miss', 'mail-flow-spf-dkim-dmarc', 'exchange-hybrid-mail-routing', 'azure-hub-spoke-packet-path', 'private-endpoint-dns', 'autoscaling-under-load', 'kubernetes-service-request', 'container-build-deploy', 'blue-green-vs-canary', 'backup-3-2-1-restore', 'dr-failover-failback', 'request-through-all-layers', 'capability-to-application-map', 'value-stream', 'baseline-to-target-architecture', 'motivation-chain', 'etl-vs-elt', 'event-driven-pub-sub', 'change-data-capture', 'api-gateway-lifecycle', 'medallion-lakehouse', 'llm-request-flow', 'rag-retrieval-augmented-generation', 'embeddings-vector-search', 'ai-agent-tool-calls', 'incident-lifecycle', 'change-advisory-board', 'slo-error-budget-burn', 'alert-on-call-postmortem', 'git-branching-strategies', 'cicd-pipeline-stages', 'what-happens-when-you-type-a-url');
  ALTER TABLE "walkthroughs" ALTER COLUMN "scene_slug" SET DATA TYPE "public"."enum_walkthroughs_scene_slug" USING "scene_slug"::"public"."enum_walkthroughs_scene_slug";
  ALTER TABLE "walkthroughs" ALTER COLUMN "notation" SET DATA TYPE text;
  DROP TYPE "public"."enum_walkthroughs_notation";
  CREATE TYPE "public"."enum_walkthroughs_notation" AS ENUM('archimate', 'c4', 'network', 'sequence');
  ALTER TABLE "walkthroughs" ALTER COLUMN "notation" SET DATA TYPE "public"."enum_walkthroughs_notation" USING "notation"::"public"."enum_walkthroughs_notation";`)
}
