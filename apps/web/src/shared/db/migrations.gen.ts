// 자동 생성 파일입니다. 직접 고치지 말고 `bun run db:generate`를 실행하세요.
export const MIGRATIONS: ReadonlyArray<{ name: string; statements: readonly string[] }> = [
  {
    "name": "0000_init",
    "statements": [
      "CREATE TABLE \"account\" (\n\t\"id\" text PRIMARY KEY NOT NULL,\n\t\"account_id\" text NOT NULL,\n\t\"provider_id\" text NOT NULL,\n\t\"user_id\" text NOT NULL,\n\t\"access_token\" text,\n\t\"refresh_token\" text,\n\t\"id_token\" text,\n\t\"access_token_expires_at\" timestamp,\n\t\"refresh_token_expires_at\" timestamp,\n\t\"scope\" text,\n\t\"password\" text,\n\t\"created_at\" timestamp DEFAULT now() NOT NULL,\n\t\"updated_at\" timestamp DEFAULT now() NOT NULL\n);",
      "CREATE TABLE \"order_items\" (\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"order_id\" text NOT NULL,\n\t\"product_slug\" text NOT NULL,\n\t\"category\" text NOT NULL,\n\t\"name\" text NOT NULL,\n\t\"unit_price\" integer NOT NULL,\n\t\"sale_price\" integer NOT NULL,\n\t\"quantity\" integer NOT NULL\n);",
      "CREATE TABLE \"orders\" (\n\t\"id\" text PRIMARY KEY NOT NULL,\n\t\"user_id\" text NOT NULL,\n\t\"status\" text DEFAULT 'paid' NOT NULL,\n\t\"subtotal\" integer NOT NULL,\n\t\"discount\" integer NOT NULL,\n\t\"shipping_fee\" integer NOT NULL,\n\t\"total\" integer NOT NULL,\n\t\"recipient\" text NOT NULL,\n\t\"phone\" text NOT NULL,\n\t\"postcode\" text NOT NULL,\n\t\"address\" text NOT NULL,\n\t\"memo\" text,\n\t\"created_at\" timestamp DEFAULT now() NOT NULL\n);",
      "CREATE TABLE \"payments\" (\n\t\"id\" text PRIMARY KEY NOT NULL,\n\t\"order_id\" text,\n\t\"user_id\" text NOT NULL,\n\t\"provider\" text NOT NULL,\n\t\"method\" text NOT NULL,\n\t\"status\" text NOT NULL,\n\t\"amount\" integer NOT NULL,\n\t\"card_last4\" text,\n\t\"transaction_key\" text NOT NULL,\n\t\"failure_reason\" text,\n\t\"created_at\" timestamp DEFAULT now() NOT NULL\n);",
      "CREATE TABLE \"session\" (\n\t\"id\" text PRIMARY KEY NOT NULL,\n\t\"expires_at\" timestamp NOT NULL,\n\t\"token\" text NOT NULL,\n\t\"created_at\" timestamp DEFAULT now() NOT NULL,\n\t\"updated_at\" timestamp DEFAULT now() NOT NULL,\n\t\"ip_address\" text,\n\t\"user_agent\" text,\n\t\"user_id\" text NOT NULL,\n\tCONSTRAINT \"session_token_unique\" UNIQUE(\"token\")\n);",
      "CREATE TABLE \"user\" (\n\t\"id\" text PRIMARY KEY NOT NULL,\n\t\"name\" text NOT NULL,\n\t\"email\" text NOT NULL,\n\t\"email_verified\" boolean DEFAULT false NOT NULL,\n\t\"image\" text,\n\t\"role\" text DEFAULT 'customer' NOT NULL,\n\t\"created_at\" timestamp DEFAULT now() NOT NULL,\n\t\"updated_at\" timestamp DEFAULT now() NOT NULL,\n\tCONSTRAINT \"user_email_unique\" UNIQUE(\"email\")\n);",
      "CREATE TABLE \"verification\" (\n\t\"id\" text PRIMARY KEY NOT NULL,\n\t\"identifier\" text NOT NULL,\n\t\"value\" text NOT NULL,\n\t\"expires_at\" timestamp NOT NULL,\n\t\"created_at\" timestamp DEFAULT now() NOT NULL,\n\t\"updated_at\" timestamp DEFAULT now() NOT NULL\n);",
      "ALTER TABLE \"account\" ADD CONSTRAINT \"account_user_id_user_id_fk\" FOREIGN KEY (\"user_id\") REFERENCES \"public\".\"user\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"order_items\" ADD CONSTRAINT \"order_items_order_id_orders_id_fk\" FOREIGN KEY (\"order_id\") REFERENCES \"public\".\"orders\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"orders\" ADD CONSTRAINT \"orders_user_id_user_id_fk\" FOREIGN KEY (\"user_id\") REFERENCES \"public\".\"user\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"payments\" ADD CONSTRAINT \"payments_order_id_orders_id_fk\" FOREIGN KEY (\"order_id\") REFERENCES \"public\".\"orders\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"payments\" ADD CONSTRAINT \"payments_user_id_user_id_fk\" FOREIGN KEY (\"user_id\") REFERENCES \"public\".\"user\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"session\" ADD CONSTRAINT \"session_user_id_user_id_fk\" FOREIGN KEY (\"user_id\") REFERENCES \"public\".\"user\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "CREATE INDEX \"account_user_idx\" ON \"account\" USING btree (\"user_id\");",
      "CREATE INDEX \"order_items_order_idx\" ON \"order_items\" USING btree (\"order_id\");",
      "CREATE INDEX \"orders_user_idx\" ON \"orders\" USING btree (\"user_id\");",
      "CREATE INDEX \"orders_created_idx\" ON \"orders\" USING btree (\"created_at\");",
      "CREATE INDEX \"payments_order_idx\" ON \"payments\" USING btree (\"order_id\");",
      "CREATE INDEX \"session_user_idx\" ON \"session\" USING btree (\"user_id\");"
    ]
  },
  {
    "name": "0001_early_mandarin",
    "statements": [
      "CREATE TABLE \"product_stock\" (\n\t\"slug\" text PRIMARY KEY NOT NULL,\n\t\"stock\" integer NOT NULL,\n\t\"updated_at\" timestamp DEFAULT now() NOT NULL\n);"
    ]
  },
  {
    "name": "0002_glamorous_professor_monster",
    "statements": [
      "ALTER TABLE \"orders\" ADD COLUMN \"coupon_code\" text;",
      "ALTER TABLE \"orders\" ADD COLUMN \"coupon_discount\" integer DEFAULT 0 NOT NULL;"
    ]
  },
  {
    "name": "0003_sloppy_wendigo",
    "statements": [
      "ALTER TABLE \"orders\" ADD COLUMN \"points_used\" integer DEFAULT 0 NOT NULL;",
      "ALTER TABLE \"orders\" ADD COLUMN \"points_earned\" integer DEFAULT 0 NOT NULL;"
    ]
  },
  {
    "name": "0004_glorious_leech",
    "statements": [
      "CREATE TABLE \"product_overrides\" (\n\t\"slug\" text PRIMARY KEY NOT NULL,\n\t\"name\" text NOT NULL,\n\t\"price\" integer NOT NULL,\n\t\"updated_at\" timestamp DEFAULT now() NOT NULL\n);"
    ]
  },
  {
    "name": "0005_previous_thing",
    "statements": [
      "CREATE TABLE \"site_settings\" (\n\t\"key\" text PRIMARY KEY NOT NULL,\n\t\"value\" text NOT NULL,\n\t\"updated_at\" timestamp DEFAULT now() NOT NULL\n);"
    ]
  }
];
