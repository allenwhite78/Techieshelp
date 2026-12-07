import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_walkthroughs_scene_slug" AS ENUM('kerberos-authentication', 'ntlm-challenge-response', 'oauth2-authorisation-code-pkce', 'saml-single-sign-on', 'openid-connect-tokens', 'conditional-access-evaluation', 'mfa-number-matching', 'zero-trust-request-path', 'ransomware-kill-chain', 'pki-certificate-chain', 'dns-resolution', 'tls-13-handshake', 'tcp-handshake', 'dhcp-dora', 'nat-port-forwarding', 'bgp-route-propagation', 'vpn-vs-ztna', 'load-balancer-backend-choice', 'cdn-cache-hit-miss', 'mail-flow-spf-dkim-dmarc', 'exchange-hybrid-mail-routing', 'azure-hub-spoke-packet-path', 'private-endpoint-dns', 'autoscaling-under-load', 'kubernetes-service-request', 'container-build-deploy', 'blue-green-vs-canary', 'backup-3-2-1-restore', 'dr-failover-failback', 'request-through-all-layers', 'capability-to-application-map', 'value-stream', 'baseline-to-target-architecture', 'motivation-chain', 'etl-vs-elt', 'event-driven-pub-sub', 'change-data-capture', 'api-gateway-lifecycle', 'medallion-lakehouse', 'llm-request-flow', 'rag-retrieval-augmented-generation', 'embeddings-vector-search', 'ai-agent-tool-calls', 'incident-lifecycle', 'change-advisory-board', 'slo-error-budget-burn', 'alert-on-call-postmortem', 'git-branching-strategies', 'cicd-pipeline-stages', 'what-happens-when-you-type-a-url');
  CREATE TYPE "public"."enum_walkthroughs_status" AS ENUM('planned', 'beta', 'live');
  CREATE TYPE "public"."enum_walkthroughs_category" AS ENUM('identity-security', 'networking', 'email', 'cloud-infrastructure', 'archimate', 'data-integration', 'ai', 'itsm-sre', 'developer');
  CREATE TYPE "public"."enum_walkthroughs_notation" AS ENUM('archimate', 'c4', 'network', 'sequence');
  CREATE TABLE "walkthroughs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"summary" varchar,
  	"intro" varchar,
  	"meta_title" varchar,
  	"meta_image_id" integer,
  	"meta_description" varchar,
  	"slug" varchar NOT NULL,
  	"scene_slug" "enum_walkthroughs_scene_slug" NOT NULL,
  	"status" "enum_walkthroughs_status" DEFAULT 'planned' NOT NULL,
  	"category" "enum_walkthroughs_category" NOT NULL,
  	"notation" "enum_walkthroughs_notation",
  	"order" numeric DEFAULT 100,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "walkthroughs_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "walkthroughs_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"apps_id" integer,
  	"articles_id" integer,
  	"walkthroughs_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "walkthroughs_id" integer;
  ALTER TABLE "walkthroughs" ADD CONSTRAINT "walkthroughs_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "walkthroughs_texts" ADD CONSTRAINT "walkthroughs_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "walkthroughs_rels" ADD CONSTRAINT "walkthroughs_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "walkthroughs_rels" ADD CONSTRAINT "walkthroughs_rels_apps_fk" FOREIGN KEY ("apps_id") REFERENCES "public"."apps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "walkthroughs_rels" ADD CONSTRAINT "walkthroughs_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "walkthroughs_rels" ADD CONSTRAINT "walkthroughs_rels_walkthroughs_fk" FOREIGN KEY ("walkthroughs_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "walkthroughs_meta_meta_image_idx" ON "walkthroughs" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "walkthroughs_slug_idx" ON "walkthroughs" USING btree ("slug");
  CREATE INDEX "walkthroughs_updated_at_idx" ON "walkthroughs" USING btree ("updated_at");
  CREATE INDEX "walkthroughs_created_at_idx" ON "walkthroughs" USING btree ("created_at");
  CREATE INDEX "walkthroughs_texts_order_parent" ON "walkthroughs_texts" USING btree ("order","parent_id");
  CREATE INDEX "walkthroughs_rels_order_idx" ON "walkthroughs_rels" USING btree ("order");
  CREATE INDEX "walkthroughs_rels_parent_idx" ON "walkthroughs_rels" USING btree ("parent_id");
  CREATE INDEX "walkthroughs_rels_path_idx" ON "walkthroughs_rels" USING btree ("path");
  CREATE INDEX "walkthroughs_rels_apps_id_idx" ON "walkthroughs_rels" USING btree ("apps_id");
  CREATE INDEX "walkthroughs_rels_articles_id_idx" ON "walkthroughs_rels" USING btree ("articles_id");
  CREATE INDEX "walkthroughs_rels_walkthroughs_id_idx" ON "walkthroughs_rels" USING btree ("walkthroughs_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_walkthroughs_fk" FOREIGN KEY ("walkthroughs_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_walkthroughs_id_idx" ON "payload_locked_documents_rels" USING btree ("walkthroughs_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "walkthroughs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "walkthroughs_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "walkthroughs_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "walkthroughs" CASCADE;
  DROP TABLE "walkthroughs_texts" CASCADE;
  DROP TABLE "walkthroughs_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_walkthroughs_fk";
  
  DROP INDEX "payload_locked_documents_rels_walkthroughs_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "walkthroughs_id";
  DROP TYPE "public"."enum_walkthroughs_scene_slug";
  DROP TYPE "public"."enum_walkthroughs_status";
  DROP TYPE "public"."enum_walkthroughs_category";
  DROP TYPE "public"."enum_walkthroughs_notation";`)
}
