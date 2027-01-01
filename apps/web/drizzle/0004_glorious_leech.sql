CREATE TABLE "product_overrides" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"price" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
