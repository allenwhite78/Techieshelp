import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_hall_of_fame_status" AS ENUM('pending', 'listed', 'dropped', 'expired');
  CREATE TYPE "public"."enum_hall_of_fame_grade" AS ENUM('A', 'B', 'C', 'D', 'F');
  ALTER TYPE "public"."enum_users_role" ADD VALUE 'domain-health-bot';
  CREATE TABLE "hall_of_fame" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"domain" varchar NOT NULL,
  	"token" varchar NOT NULL,
  	"status" "enum_hall_of_fame_status" DEFAULT 'pending' NOT NULL,
  	"grade" "enum_hall_of_fame_grade",
  	"score" numeric,
  	"verified_at" timestamp(3) with time zone,
  	"last_checked_at" timestamp(3) with time zone,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "hall_of_fame_id" integer;
  CREATE UNIQUE INDEX "hall_of_fame_domain_idx" ON "hall_of_fame" USING btree ("domain");
  CREATE INDEX "hall_of_fame_status_idx" ON "hall_of_fame" USING btree ("status");
  CREATE INDEX "hall_of_fame_updated_at_idx" ON "hall_of_fame" USING btree ("updated_at");
  CREATE INDEX "hall_of_fame_created_at_idx" ON "hall_of_fame" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hall_of_fame_fk" FOREIGN KEY ("hall_of_fame_id") REFERENCES "public"."hall_of_fame"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_hall_of_fame_id_idx" ON "payload_locked_documents_rels" USING btree ("hall_of_fame_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "hall_of_fame" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "hall_of_fame" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_hall_of_fame_fk";
  
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'admin'::text;
  DROP TYPE "public"."enum_users_role";
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'patch-bot', 'freshness-bot');
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'admin'::"public"."enum_users_role";
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."enum_users_role" USING "role"::"public"."enum_users_role";
  DROP INDEX "payload_locked_documents_rels_hall_of_fame_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "hall_of_fame_id";
  DROP TYPE "public"."enum_hall_of_fame_status";
  DROP TYPE "public"."enum_hall_of_fame_grade";`)
}
