CREATE TABLE "product_stock" (
	"slug" text PRIMARY KEY NOT NULL,
	"stock" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
