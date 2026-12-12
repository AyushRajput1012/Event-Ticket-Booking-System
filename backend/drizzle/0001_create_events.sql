CREATE TYPE "public"."event_category" AS ENUM('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE');--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(30) NOT NULL,
	"name" varchar(150) NOT NULL,
	"venue" varchar(200) NOT NULL,
	"category" "event_category" NOT NULL,
	"date_time" timestamp with time zone NOT NULL,
	"ticket_price_cents" integer NOT NULL,
	"seats_available" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_code_unique" UNIQUE("code"),
	CONSTRAINT "events_seats_non_negative" CHECK ("events"."seats_available" >= 0),
	CONSTRAINT "events_price_non_negative" CHECK ("events"."ticket_price_cents" >= 0)
);
--> statement-breakpoint
CREATE INDEX "events_date_time_idx" ON "events" USING btree ("date_time");