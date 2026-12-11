-- ANERP Web Platform database baseline
-- Generated from the central ANERP platform PostgreSQL schema on 2026-12-09.
-- Schema only: no company, client, employee, payment, document or operational row data is included.
-- Apply to an empty platform database before app traffic. Existing databases should use
-- the normal migration history; do not replay this baseline over an independently managed schema.
-- This is the Vercel platform database, not a customer's on-premises ERP database.

BEGIN;

CREATE SEQUENCE IF NOT EXISTS public."activity_events_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."branches_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."companies_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."customer_invoices_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."customers_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."employees_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."evaluation_access_requests_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."inventory_balances_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."license_activation_attempts_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."license_activations_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."payment_events_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."payroll_runs_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."platform_audit_log_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."platform_bootstrap_tokens_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."platform_users_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."portal_access_requests_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."portal_users_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."products_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."purchase_orders_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."sales_orders_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."stock_movements_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."supplier_bills_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."suppliers_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."support_ticket_messages_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."support_tickets_ticket_number_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."support_time_entries_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."terms_acceptances_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."users_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."warehouses_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public."website_traffic_events_id_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 NO CYCLE;

CREATE TABLE IF NOT EXISTS public."activity_events" (
  "id" bigint DEFAULT nextval('activity_events_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "event_type" character varying(50) NOT NULL,
  "title" character varying(180) NOT NULL,
  "detail" character varying(260),
  "amount" numeric(14,2),
  "occurred_at" timestamp with time zone NOT NULL
);

CREATE TABLE IF NOT EXISTS public."branches" (
  "id" bigint DEFAULT nextval('branches_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "code" character varying(20) NOT NULL,
  "name" character varying(140) NOT NULL,
  "province" character varying(100),
  "district" character varying(100),
  "address" text,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."companies" (
  "id" bigint DEFAULT nextval('companies_id_seq'::regclass) NOT NULL,
  "name" character varying(180) NOT NULL,
  "legal_name" character varying(180),
  "slug" character varying(100) NOT NULL,
  "registration_number" character varying(80),
  "tin" character varying(80),
  "currency" character(3) DEFAULT 'PGK'::bpchar NOT NULL,
  "country" character(2) DEFAULT 'PG'::bpchar NOT NULL,
  "timezone" character varying(80) DEFAULT 'Pacific/Port_Moresby'::character varying NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "is_demo" boolean DEFAULT false NOT NULL,
  "description" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."company_user" (
  "company_id" bigint NOT NULL,
  "user_id" bigint NOT NULL,
  "branch_id" bigint,
  "role_code" character varying(40) DEFAULT 'viewer'::character varying NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "access_expires_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS public."company_user_permissions" (
  "company_id" bigint NOT NULL,
  "user_id" bigint NOT NULL,
  "permission_code" character varying(100) NOT NULL,
  "effect" character varying(8) NOT NULL,
  "granted_by" bigint,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."customer_invoices" (
  "id" bigint DEFAULT nextval('customer_invoices_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "customer_id" bigint NOT NULL,
  "invoice_number" character varying(50) NOT NULL,
  "invoice_date" date NOT NULL,
  "due_date" date NOT NULL,
  "status" character varying(24) NOT NULL,
  "subtotal" numeric(14,2) NOT NULL,
  "tax_amount" numeric(14,2) DEFAULT 0 NOT NULL,
  "total_amount" numeric(14,2) NOT NULL,
  "paid_amount" numeric(14,2) DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."customers" (
  "id" bigint DEFAULT nextval('customers_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "code" character varying(30) NOT NULL,
  "name" character varying(180) NOT NULL,
  "email" character varying(190),
  "status" character varying(24) DEFAULT 'active'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."employees" (
  "id" bigint DEFAULT nextval('employees_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "employee_number" character varying(30) NOT NULL,
  "first_name" character varying(80) NOT NULL,
  "last_name" character varying(80) NOT NULL,
  "email" character varying(190),
  "department" character varying(100),
  "position" character varying(100),
  "status" character varying(24) DEFAULT 'active'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."evaluation_access_requests" (
  "id" bigint DEFAULT nextval('evaluation_access_requests_id_seq'::regclass) NOT NULL,
  "company_name" character varying(200) NOT NULL,
  "contact_name" character varying(160) NOT NULL,
  "email" character varying(255) NOT NULL,
  "phone" character varying(60),
  "requested_role" character varying(24) DEFAULT 'employee'::character varying NOT NULL,
  "requested_days" smallint DEFAULT 14 NOT NULL,
  "message" text,
  "status" character varying(24) DEFAULT 'pending'::character varying NOT NULL,
  "requested_at" timestamp with time zone DEFAULT now() NOT NULL,
  "reviewed_by" bigint,
  "reviewed_at" timestamp with time zone,
  "trial_user_id" bigint,
  "trial_expires_at" timestamp with time zone,
  "reviewer_note" character varying(1000)
);

CREATE TABLE IF NOT EXISTS public."inventory_balances" (
  "id" bigint DEFAULT nextval('inventory_balances_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "warehouse_id" bigint NOT NULL,
  "product_id" bigint NOT NULL,
  "quantity_on_hand" numeric(14,3) DEFAULT 0 NOT NULL,
  "average_unit_cost" numeric(14,2) DEFAULT 0 NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."license_activation_attempts" (
  "id" bigint DEFAULT nextval('license_activation_attempts_id_seq'::regclass) NOT NULL,
  "ip_hash" character(64) NOT NULL,
  "succeeded" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."license_activations" (
  "id" bigint DEFAULT nextval('license_activations_id_seq'::regclass) NOT NULL,
  "license_id" uuid NOT NULL,
  "installation_id" uuid NOT NULL,
  "fingerprint_hash" character(64) NOT NULL,
  "server_version" character varying(60),
  "accepted_terms_version" character varying(40) NOT NULL,
  "accepted_documents" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "accepted_at" timestamp with time zone NOT NULL,
  "accepted_ip_hash" character(64),
  "activated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deactivated_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."license_plans" (
  "code" text NOT NULL,
  "name" character varying(120) NOT NULL,
  "duration_months" smallint NOT NULL,
  "description" text DEFAULT ''::text NOT NULL,
  "price" numeric(14,2),
  "currency" character(3) DEFAULT 'PGK'::bpchar NOT NULL,
  "paypal_price" numeric(14,2),
  "paypal_currency" character(3),
  "active" boolean DEFAULT true NOT NULL,
  "sort_order" smallint DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."licenses" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL,
  "branch_id" uuid NOT NULL,
  "plan_code" text NOT NULL,
  "key_hash" character(64) NOT NULL,
  "status" character varying(24) DEFAULT 'active'::character varying NOT NULL,
  "issued_at" timestamp with time zone DEFAULT now() NOT NULL,
  "starts_at" timestamp with time zone DEFAULT now() NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "activated_at" timestamp with time zone,
  "installation_id" uuid,
  "fingerprint_hash" character(64),
  "activation_secret_hash" character(64),
  "last_validated_at" timestamp with time zone,
  "created_by" bigint,
  "updated_by" bigint,
  "notes" text,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "key_ciphertext" bytea,
  "key_encryption_version" smallint,
  "key_revealed_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS public."payment_events" (
  "id" bigint DEFAULT nextval('payment_events_id_seq'::regclass) NOT NULL,
  "provider" character varying(24) NOT NULL,
  "event_id" character varying(255) NOT NULL,
  "event_type" character varying(120) NOT NULL,
  "payload_hash" character(64) NOT NULL,
  "processed_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."payment_records" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL,
  "branch_ids" uuid[] NOT NULL,
  "plan_code" text NOT NULL,
  "provider" character varying(24) NOT NULL,
  "status" character varying(28) DEFAULT 'pending'::character varying NOT NULL,
  "amount" numeric(14,2) NOT NULL,
  "currency" character(3) NOT NULL,
  "reference" character varying(120),
  "external_reference" character varying(255),
  "checkout_url" text,
  "receipt_ciphertext" bytea,
  "receipt_mime" character varying(80),
  "receipt_filename" character varying(180),
  "receipt_sha256" character(64),
  "encryption_version" smallint,
  "notes" text,
  "created_by_portal_user" bigint,
  "reviewed_by" bigint,
  "reviewed_at" timestamp with time zone,
  "paid_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."payroll_runs" (
  "id" bigint DEFAULT nextval('payroll_runs_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "period_start" date NOT NULL,
  "period_end" date NOT NULL,
  "status" character varying(24) NOT NULL,
  "employee_count" integer NOT NULL,
  "gross_pay" numeric(14,2) NOT NULL,
  "net_pay" numeric(14,2) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."platform_audit_log" (
  "id" bigint DEFAULT nextval('platform_audit_log_id_seq'::regclass) NOT NULL,
  "actor_platform_user_id" bigint,
  "actor_portal_user_id" bigint,
  "action" character varying(100) NOT NULL,
  "resource_type" character varying(80) NOT NULL,
  "resource_id" character varying(120),
  "details" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."platform_bootstrap_tokens" (
  "id" bigint DEFAULT nextval('platform_bootstrap_tokens_id_seq'::regclass) NOT NULL,
  "email" character varying(255) NOT NULL,
  "token_hash" character(64) NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "used_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."platform_branches" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL,
  "branch_code" character varying(60) NOT NULL,
  "name" character varying(160) NOT NULL,
  "location" character varying(255),
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."platform_companies" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "legal_name" character varying(200) NOT NULL,
  "display_name" character varying(200) NOT NULL,
  "registration_number" character varying(100),
  "tin" character varying(100),
  "contact_name" character varying(160),
  "contact_email" character varying(255) NOT NULL,
  "contact_phone" character varying(60),
  "country" character(2) DEFAULT 'PG'::bpchar NOT NULL,
  "status" character varying(24) DEFAULT 'active'::character varying NOT NULL,
  "notes" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."platform_settings" (
  "key" character varying(80) NOT NULL,
  "value" jsonb NOT NULL,
  "updated_by" bigint,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."platform_users" (
  "id" bigint DEFAULT nextval('platform_users_id_seq'::regclass) NOT NULL,
  "email" character varying(255) NOT NULL,
  "display_name" character varying(160) NOT NULL,
  "password_hash" text NOT NULL,
  "role_code" character varying(32) NOT NULL,
  "permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "last_login_at" timestamp with time zone,
  "created_by" bigint,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."portal_access_requests" (
  "id" bigint DEFAULT nextval('portal_access_requests_id_seq'::regclass) NOT NULL,
  "company_name" character varying(200) NOT NULL,
  "contact_name" character varying(160) NOT NULL,
  "email" character varying(255) NOT NULL,
  "phone" character varying(60),
  "branch_names" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "desired_plan_code" text,
  "message" text,
  "status" character varying(24) DEFAULT 'pending'::character varying NOT NULL,
  "reviewed_by" bigint,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."portal_users" (
  "id" bigint DEFAULT nextval('portal_users_id_seq'::regclass) NOT NULL,
  "company_id" uuid NOT NULL,
  "email" character varying(255) NOT NULL,
  "display_name" character varying(160) NOT NULL,
  "password_hash" text NOT NULL,
  "role_code" character varying(32) DEFAULT 'company_admin'::character varying NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "last_login_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."products" (
  "id" bigint DEFAULT nextval('products_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "sku" character varying(40) NOT NULL,
  "name" character varying(180) NOT NULL,
  "category" character varying(100),
  "unit" character varying(20) DEFAULT 'each'::character varying NOT NULL,
  "standard_cost" numeric(14,2) DEFAULT 0 NOT NULL,
  "selling_price" numeric(14,2) DEFAULT 0 NOT NULL,
  "reorder_level" numeric(14,3) DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."purchase_orders" (
  "id" bigint DEFAULT nextval('purchase_orders_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "supplier_id" bigint NOT NULL,
  "order_number" character varying(50) NOT NULL,
  "order_date" date NOT NULL,
  "status" character varying(24) NOT NULL,
  "total_amount" numeric(14,2) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."sales_orders" (
  "id" bigint DEFAULT nextval('sales_orders_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "customer_id" bigint NOT NULL,
  "order_number" character varying(50) NOT NULL,
  "order_date" date NOT NULL,
  "status" character varying(24) NOT NULL,
  "total_amount" numeric(14,2) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."stock_movements" (
  "id" bigint DEFAULT nextval('stock_movements_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "warehouse_id" bigint NOT NULL,
  "product_id" bigint NOT NULL,
  "movement_type" character varying(40) NOT NULL,
  "quantity" numeric(14,3) NOT NULL,
  "unit_cost" numeric(14,2) DEFAULT 0 NOT NULL,
  "reference" character varying(80),
  "occurred_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."supplier_bills" (
  "id" bigint DEFAULT nextval('supplier_bills_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "supplier_id" bigint NOT NULL,
  "bill_number" character varying(50) NOT NULL,
  "bill_date" date NOT NULL,
  "due_date" date NOT NULL,
  "status" character varying(24) NOT NULL,
  "total_amount" numeric(14,2) NOT NULL,
  "paid_amount" numeric(14,2) DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."suppliers" (
  "id" bigint DEFAULT nextval('suppliers_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "code" character varying(30) NOT NULL,
  "name" character varying(180) NOT NULL,
  "email" character varying(190),
  "status" character varying(24) DEFAULT 'active'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."support_ticket_messages" (
  "id" bigint DEFAULT nextval('support_ticket_messages_id_seq'::regclass) NOT NULL,
  "ticket_id" uuid NOT NULL,
  "author_type" character varying(16) NOT NULL,
  "author_id" bigint,
  "message" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."support_tickets" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "ticket_number" bigint DEFAULT nextval('support_tickets_ticket_number_seq'::regclass) NOT NULL,
  "company_id" uuid NOT NULL,
  "branch_id" uuid,
  "opened_by_portal_user" bigint,
  "assigned_to" bigint,
  "subject" character varying(200) NOT NULL,
  "category" character varying(60) DEFAULT 'general'::character varying NOT NULL,
  "priority" character varying(16) DEFAULT 'normal'::character varying NOT NULL,
  "status" character varying(24) DEFAULT 'open'::character varying NOT NULL,
  "description" text NOT NULL,
  "billable" boolean DEFAULT false NOT NULL,
  "hourly_rate" numeric(14,2),
  "currency" character(3) DEFAULT 'PGK'::bpchar NOT NULL,
  "billable_minutes" integer DEFAULT 0 NOT NULL,
  "total_amount" numeric(14,2) DEFAULT 0 NOT NULL,
  "billing_status" character varying(24) DEFAULT 'not_billable'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "resolved_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS public."support_time_entries" (
  "id" bigint DEFAULT nextval('support_time_entries_id_seq'::regclass) NOT NULL,
  "ticket_id" uuid NOT NULL,
  "platform_user_id" bigint NOT NULL,
  "minutes" integer NOT NULL,
  "hourly_rate" numeric(14,2) NOT NULL,
  "currency" character(3) NOT NULL,
  "note" character varying(1000) NOT NULL,
  "billable" boolean DEFAULT true NOT NULL,
  "billed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."terms_acceptances" (
  "id" bigint DEFAULT nextval('terms_acceptances_id_seq'::regclass) NOT NULL,
  "license_id" uuid,
  "company_id" uuid,
  "branch_id" uuid,
  "installation_id" uuid,
  "accepted_by" character varying(160) NOT NULL,
  "accepted_documents" jsonb NOT NULL,
  "accepted_ip_hash" character(64),
  "accepted_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."terms_documents" (
  "code" character varying(40) NOT NULL,
  "version" character varying(40) NOT NULL,
  "title" character varying(200) NOT NULL,
  "body" text NOT NULL,
  "published" boolean DEFAULT true NOT NULL,
  "published_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."users" (
  "id" bigint DEFAULT nextval('users_id_seq'::regclass) NOT NULL,
  "name" character varying(160) NOT NULL,
  "email" character varying(190) NOT NULL,
  "password_hash" text NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."warehouses" (
  "id" bigint DEFAULT nextval('warehouses_id_seq'::regclass) NOT NULL,
  "company_id" bigint NOT NULL,
  "branch_id" bigint,
  "code" character varying(30) NOT NULL,
  "name" character varying(140) NOT NULL,
  "location" character varying(160),
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."website_traffic_events" (
  "id" bigint DEFAULT nextval('website_traffic_events_id_seq'::regclass) NOT NULL,
  "visitor_hash" character varying(64) NOT NULL,
  "session_hash" character varying(64) NOT NULL,
  "event_type" character varying(24) NOT NULL,
  "page_path" character varying(255) NOT NULL,
  "referrer_host" character varying(255),
  "event_name" character varying(80),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

-- Constraints are installed after every table exists so cross-table references are order independent.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."activity_events"'::regclass AND conname = 'activity_events_branch_id_fkey') THEN
    ALTER TABLE public."activity_events" ADD CONSTRAINT "activity_events_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."activity_events"'::regclass AND conname = 'activity_events_company_id_fkey') THEN
    ALTER TABLE public."activity_events" ADD CONSTRAINT "activity_events_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."activity_events"'::regclass AND conname = 'activity_events_pkey') THEN
    ALTER TABLE public."activity_events" ADD CONSTRAINT "activity_events_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."branches"'::regclass AND conname = 'branches_company_id_fkey') THEN
    ALTER TABLE public."branches" ADD CONSTRAINT "branches_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."branches"'::regclass AND conname = 'branches_pkey') THEN
    ALTER TABLE public."branches" ADD CONSTRAINT "branches_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."branches"'::regclass AND conname = 'branches_company_id_code_key') THEN
    ALTER TABLE public."branches" ADD CONSTRAINT "branches_company_id_code_key" UNIQUE (company_id, code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."branches"'::regclass AND conname = 'branches_company_id_id_key') THEN
    ALTER TABLE public."branches" ADD CONSTRAINT "branches_company_id_id_key" UNIQUE (company_id, id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."companies"'::regclass AND conname = 'companies_pkey') THEN
    ALTER TABLE public."companies" ADD CONSTRAINT "companies_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."companies"'::regclass AND conname = 'companies_slug_key') THEN
    ALTER TABLE public."companies" ADD CONSTRAINT "companies_slug_key" UNIQUE (slug);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user"'::regclass AND conname = 'company_user_branch_id_fkey') THEN
    ALTER TABLE public."company_user" ADD CONSTRAINT "company_user_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user"'::regclass AND conname = 'company_user_company_id_fkey') THEN
    ALTER TABLE public."company_user" ADD CONSTRAINT "company_user_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user"'::regclass AND conname = 'company_user_user_id_fkey') THEN
    ALTER TABLE public."company_user" ADD CONSTRAINT "company_user_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user"'::regclass AND conname = 'company_user_pkey') THEN
    ALTER TABLE public."company_user" ADD CONSTRAINT "company_user_pkey" PRIMARY KEY (company_id, user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user_permissions"'::regclass AND conname = 'company_user_permissions_effect_check') THEN
    ALTER TABLE public."company_user_permissions" ADD CONSTRAINT "company_user_permissions_effect_check" CHECK (effect::text = ANY (ARRAY['allow'::character varying, 'deny'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user_permissions"'::regclass AND conname = 'company_user_permissions_company_id_fkey') THEN
    ALTER TABLE public."company_user_permissions" ADD CONSTRAINT "company_user_permissions_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user_permissions"'::regclass AND conname = 'company_user_permissions_granted_by_fkey') THEN
    ALTER TABLE public."company_user_permissions" ADD CONSTRAINT "company_user_permissions_granted_by_fkey" FOREIGN KEY (granted_by) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user_permissions"'::regclass AND conname = 'company_user_permissions_user_id_fkey') THEN
    ALTER TABLE public."company_user_permissions" ADD CONSTRAINT "company_user_permissions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."company_user_permissions"'::regclass AND conname = 'company_user_permissions_pkey') THEN
    ALTER TABLE public."company_user_permissions" ADD CONSTRAINT "company_user_permissions_pkey" PRIMARY KEY (company_id, user_id, permission_code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customer_invoices"'::regclass AND conname = 'customer_invoices_branch_id_fkey') THEN
    ALTER TABLE public."customer_invoices" ADD CONSTRAINT "customer_invoices_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customer_invoices"'::regclass AND conname = 'customer_invoices_company_id_fkey') THEN
    ALTER TABLE public."customer_invoices" ADD CONSTRAINT "customer_invoices_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customer_invoices"'::regclass AND conname = 'customer_invoices_customer_id_fkey') THEN
    ALTER TABLE public."customer_invoices" ADD CONSTRAINT "customer_invoices_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES customers(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customer_invoices"'::regclass AND conname = 'customer_invoices_pkey') THEN
    ALTER TABLE public."customer_invoices" ADD CONSTRAINT "customer_invoices_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customer_invoices"'::regclass AND conname = 'customer_invoices_company_id_invoice_number_key') THEN
    ALTER TABLE public."customer_invoices" ADD CONSTRAINT "customer_invoices_company_id_invoice_number_key" UNIQUE (company_id, invoice_number);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customers"'::regclass AND conname = 'customers_company_id_fkey') THEN
    ALTER TABLE public."customers" ADD CONSTRAINT "customers_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customers"'::regclass AND conname = 'customers_pkey') THEN
    ALTER TABLE public."customers" ADD CONSTRAINT "customers_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."customers"'::regclass AND conname = 'customers_company_id_code_key') THEN
    ALTER TABLE public."customers" ADD CONSTRAINT "customers_company_id_code_key" UNIQUE (company_id, code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."employees"'::regclass AND conname = 'employees_branch_id_fkey') THEN
    ALTER TABLE public."employees" ADD CONSTRAINT "employees_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."employees"'::regclass AND conname = 'employees_company_id_fkey') THEN
    ALTER TABLE public."employees" ADD CONSTRAINT "employees_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."employees"'::regclass AND conname = 'employees_pkey') THEN
    ALTER TABLE public."employees" ADD CONSTRAINT "employees_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."employees"'::regclass AND conname = 'employees_company_id_employee_number_key') THEN
    ALTER TABLE public."employees" ADD CONSTRAINT "employees_company_id_employee_number_key" UNIQUE (company_id, employee_number);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."evaluation_access_requests"'::regclass AND conname = 'evaluation_access_requests_requested_days_check') THEN
    ALTER TABLE public."evaluation_access_requests" ADD CONSTRAINT "evaluation_access_requests_requested_days_check" CHECK (requested_days = ANY (ARRAY[7, 14, 30]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."evaluation_access_requests"'::regclass AND conname = 'evaluation_access_requests_requested_role_check') THEN
    ALTER TABLE public."evaluation_access_requests" ADD CONSTRAINT "evaluation_access_requests_requested_role_check" CHECK (requested_role::text = ANY (ARRAY['owner'::character varying, 'employee'::character varying, 'viewer'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."evaluation_access_requests"'::regclass AND conname = 'evaluation_access_requests_status_check') THEN
    ALTER TABLE public."evaluation_access_requests" ADD CONSTRAINT "evaluation_access_requests_status_check" CHECK (status::text = ANY (ARRAY['pending'::character varying, 'approved'::character varying, 'declined'::character varying, 'expired'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."evaluation_access_requests"'::regclass AND conname = 'evaluation_access_requests_reviewed_by_fkey') THEN
    ALTER TABLE public."evaluation_access_requests" ADD CONSTRAINT "evaluation_access_requests_reviewed_by_fkey" FOREIGN KEY (reviewed_by) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."evaluation_access_requests"'::regclass AND conname = 'evaluation_access_requests_trial_user_id_fkey') THEN
    ALTER TABLE public."evaluation_access_requests" ADD CONSTRAINT "evaluation_access_requests_trial_user_id_fkey" FOREIGN KEY (trial_user_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."evaluation_access_requests"'::regclass AND conname = 'evaluation_access_requests_pkey') THEN
    ALTER TABLE public."evaluation_access_requests" ADD CONSTRAINT "evaluation_access_requests_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."inventory_balances"'::regclass AND conname = 'inventory_balances_branch_id_fkey') THEN
    ALTER TABLE public."inventory_balances" ADD CONSTRAINT "inventory_balances_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."inventory_balances"'::regclass AND conname = 'inventory_balances_company_id_fkey') THEN
    ALTER TABLE public."inventory_balances" ADD CONSTRAINT "inventory_balances_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."inventory_balances"'::regclass AND conname = 'inventory_balances_product_id_fkey') THEN
    ALTER TABLE public."inventory_balances" ADD CONSTRAINT "inventory_balances_product_id_fkey" FOREIGN KEY (product_id) REFERENCES products(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."inventory_balances"'::regclass AND conname = 'inventory_balances_warehouse_id_fkey') THEN
    ALTER TABLE public."inventory_balances" ADD CONSTRAINT "inventory_balances_warehouse_id_fkey" FOREIGN KEY (warehouse_id) REFERENCES warehouses(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."inventory_balances"'::regclass AND conname = 'inventory_balances_pkey') THEN
    ALTER TABLE public."inventory_balances" ADD CONSTRAINT "inventory_balances_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."inventory_balances"'::regclass AND conname = 'inventory_balances_company_id_warehouse_id_product_id_key') THEN
    ALTER TABLE public."inventory_balances" ADD CONSTRAINT "inventory_balances_company_id_warehouse_id_product_id_key" UNIQUE (company_id, warehouse_id, product_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_activation_attempts"'::regclass AND conname = 'license_activation_attempts_pkey') THEN
    ALTER TABLE public."license_activation_attempts" ADD CONSTRAINT "license_activation_attempts_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_activations"'::regclass AND conname = 'license_activations_license_id_fkey') THEN
    ALTER TABLE public."license_activations" ADD CONSTRAINT "license_activations_license_id_fkey" FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_activations"'::regclass AND conname = 'license_activations_pkey') THEN
    ALTER TABLE public."license_activations" ADD CONSTRAINT "license_activations_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_activations"'::regclass AND conname = 'license_activations_license_id_installation_id_key') THEN
    ALTER TABLE public."license_activations" ADD CONSTRAINT "license_activations_license_id_installation_id_key" UNIQUE (license_id, installation_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_plans"'::regclass AND conname = 'license_plans_duration_months_check') THEN
    ALTER TABLE public."license_plans" ADD CONSTRAINT "license_plans_duration_months_check" CHECK (duration_months = ANY (ARRAY[3, 6, 12]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_plans"'::regclass AND conname = 'license_plans_paypal_price_check') THEN
    ALTER TABLE public."license_plans" ADD CONSTRAINT "license_plans_paypal_price_check" CHECK (paypal_price IS NULL OR paypal_price >= 0::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_plans"'::regclass AND conname = 'license_plans_price_check') THEN
    ALTER TABLE public."license_plans" ADD CONSTRAINT "license_plans_price_check" CHECK (price IS NULL OR price >= 0::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."license_plans"'::regclass AND conname = 'license_plans_pkey') THEN
    ALTER TABLE public."license_plans" ADD CONSTRAINT "license_plans_pkey" PRIMARY KEY (code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_check') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_check" CHECK (expires_at > starts_at);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_status_check') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_status_check" CHECK (status::text = ANY (ARRAY['active'::character varying, 'expired'::character varying, 'suspended'::character varying, 'revoked'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_branch_id_fkey') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES platform_branches(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_company_id_fkey') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_company_id_fkey" FOREIGN KEY (company_id) REFERENCES platform_companies(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_created_by_fkey') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_created_by_fkey" FOREIGN KEY (created_by) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_plan_code_fkey') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_plan_code_fkey" FOREIGN KEY (plan_code) REFERENCES license_plans(code) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_updated_by_fkey') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_updated_by_fkey" FOREIGN KEY (updated_by) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_pkey') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."licenses"'::regclass AND conname = 'licenses_key_hash_key') THEN
    ALTER TABLE public."licenses" ADD CONSTRAINT "licenses_key_hash_key" UNIQUE (key_hash);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_events"'::regclass AND conname = 'payment_events_pkey') THEN
    ALTER TABLE public."payment_events" ADD CONSTRAINT "payment_events_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_events"'::regclass AND conname = 'payment_events_provider_event_id_key') THEN
    ALTER TABLE public."payment_events" ADD CONSTRAINT "payment_events_provider_event_id_key" UNIQUE (provider, event_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_amount_check') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_amount_check" CHECK (amount >= 0::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_branch_ids_check') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_branch_ids_check" CHECK (cardinality(branch_ids) > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_check') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_check" CHECK (receipt_ciphertext IS NULL OR receipt_mime IS NOT NULL AND receipt_filename IS NOT NULL);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_provider_check') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_provider_check" CHECK (provider::text = ANY (ARRAY['bank_deposit'::character varying, 'stripe'::character varying, 'paypal'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_status_check') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_status_check" CHECK (status::text = ANY (ARRAY['pending'::character varying, 'pending_review'::character varying, 'paid'::character varying, 'rejected'::character varying, 'failed'::character varying, 'cancelled'::character varying, 'refunded'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_company_id_fkey') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_company_id_fkey" FOREIGN KEY (company_id) REFERENCES platform_companies(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_created_by_portal_user_fkey') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_created_by_portal_user_fkey" FOREIGN KEY (created_by_portal_user) REFERENCES portal_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_plan_code_fkey') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_plan_code_fkey" FOREIGN KEY (plan_code) REFERENCES license_plans(code) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_reviewed_by_fkey') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_reviewed_by_fkey" FOREIGN KEY (reviewed_by) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payment_records"'::regclass AND conname = 'payment_records_pkey') THEN
    ALTER TABLE public."payment_records" ADD CONSTRAINT "payment_records_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payroll_runs"'::regclass AND conname = 'payroll_runs_company_id_fkey') THEN
    ALTER TABLE public."payroll_runs" ADD CONSTRAINT "payroll_runs_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."payroll_runs"'::regclass AND conname = 'payroll_runs_pkey') THEN
    ALTER TABLE public."payroll_runs" ADD CONSTRAINT "payroll_runs_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_audit_log"'::regclass AND conname = 'platform_audit_log_actor_platform_user_id_fkey') THEN
    ALTER TABLE public."platform_audit_log" ADD CONSTRAINT "platform_audit_log_actor_platform_user_id_fkey" FOREIGN KEY (actor_platform_user_id) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_audit_log"'::regclass AND conname = 'platform_audit_log_actor_portal_user_id_fkey') THEN
    ALTER TABLE public."platform_audit_log" ADD CONSTRAINT "platform_audit_log_actor_portal_user_id_fkey" FOREIGN KEY (actor_portal_user_id) REFERENCES portal_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_audit_log"'::regclass AND conname = 'platform_audit_log_pkey') THEN
    ALTER TABLE public."platform_audit_log" ADD CONSTRAINT "platform_audit_log_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_bootstrap_tokens"'::regclass AND conname = 'platform_bootstrap_tokens_pkey') THEN
    ALTER TABLE public."platform_bootstrap_tokens" ADD CONSTRAINT "platform_bootstrap_tokens_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_bootstrap_tokens"'::regclass AND conname = 'platform_bootstrap_tokens_token_hash_key') THEN
    ALTER TABLE public."platform_bootstrap_tokens" ADD CONSTRAINT "platform_bootstrap_tokens_token_hash_key" UNIQUE (token_hash);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_branches"'::regclass AND conname = 'platform_branches_company_id_fkey') THEN
    ALTER TABLE public."platform_branches" ADD CONSTRAINT "platform_branches_company_id_fkey" FOREIGN KEY (company_id) REFERENCES platform_companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_branches"'::regclass AND conname = 'platform_branches_pkey') THEN
    ALTER TABLE public."platform_branches" ADD CONSTRAINT "platform_branches_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_branches"'::regclass AND conname = 'platform_branches_company_id_branch_code_key') THEN
    ALTER TABLE public."platform_branches" ADD CONSTRAINT "platform_branches_company_id_branch_code_key" UNIQUE (company_id, branch_code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_companies"'::regclass AND conname = 'platform_companies_status_check') THEN
    ALTER TABLE public."platform_companies" ADD CONSTRAINT "platform_companies_status_check" CHECK (status::text = ANY (ARRAY['active'::character varying, 'pending'::character varying, 'suspended'::character varying, 'closed'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_companies"'::regclass AND conname = 'platform_companies_pkey') THEN
    ALTER TABLE public."platform_companies" ADD CONSTRAINT "platform_companies_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_settings"'::regclass AND conname = 'platform_settings_updated_by_fkey') THEN
    ALTER TABLE public."platform_settings" ADD CONSTRAINT "platform_settings_updated_by_fkey" FOREIGN KEY (updated_by) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_settings"'::regclass AND conname = 'platform_settings_pkey') THEN
    ALTER TABLE public."platform_settings" ADD CONSTRAINT "platform_settings_pkey" PRIMARY KEY (key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_users"'::regclass AND conname = 'platform_users_role_code_check') THEN
    ALTER TABLE public."platform_users" ADD CONSTRAINT "platform_users_role_code_check" CHECK (role_code::text = ANY (ARRAY['super_admin'::character varying, 'sub_admin'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_users"'::regclass AND conname = 'platform_users_created_by_fkey') THEN
    ALTER TABLE public."platform_users" ADD CONSTRAINT "platform_users_created_by_fkey" FOREIGN KEY (created_by) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_users"'::regclass AND conname = 'platform_users_pkey') THEN
    ALTER TABLE public."platform_users" ADD CONSTRAINT "platform_users_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."platform_users"'::regclass AND conname = 'platform_users_email_key') THEN
    ALTER TABLE public."platform_users" ADD CONSTRAINT "platform_users_email_key" UNIQUE (email);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_access_requests"'::regclass AND conname = 'portal_access_requests_status_check') THEN
    ALTER TABLE public."portal_access_requests" ADD CONSTRAINT "portal_access_requests_status_check" CHECK (status::text = ANY (ARRAY['pending'::character varying, 'approved'::character varying, 'declined'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_access_requests"'::regclass AND conname = 'portal_access_requests_desired_plan_code_fkey') THEN
    ALTER TABLE public."portal_access_requests" ADD CONSTRAINT "portal_access_requests_desired_plan_code_fkey" FOREIGN KEY (desired_plan_code) REFERENCES license_plans(code) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_access_requests"'::regclass AND conname = 'portal_access_requests_reviewed_by_fkey') THEN
    ALTER TABLE public."portal_access_requests" ADD CONSTRAINT "portal_access_requests_reviewed_by_fkey" FOREIGN KEY (reviewed_by) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_access_requests"'::regclass AND conname = 'portal_access_requests_pkey') THEN
    ALTER TABLE public."portal_access_requests" ADD CONSTRAINT "portal_access_requests_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_users"'::regclass AND conname = 'portal_users_role_code_check') THEN
    ALTER TABLE public."portal_users" ADD CONSTRAINT "portal_users_role_code_check" CHECK (role_code::text = ANY (ARRAY['company_admin'::character varying, 'billing'::character varying, 'support'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_users"'::regclass AND conname = 'portal_users_company_id_fkey') THEN
    ALTER TABLE public."portal_users" ADD CONSTRAINT "portal_users_company_id_fkey" FOREIGN KEY (company_id) REFERENCES platform_companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_users"'::regclass AND conname = 'portal_users_pkey') THEN
    ALTER TABLE public."portal_users" ADD CONSTRAINT "portal_users_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."portal_users"'::regclass AND conname = 'portal_users_company_id_email_key') THEN
    ALTER TABLE public."portal_users" ADD CONSTRAINT "portal_users_company_id_email_key" UNIQUE (company_id, email);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."products"'::regclass AND conname = 'products_company_id_fkey') THEN
    ALTER TABLE public."products" ADD CONSTRAINT "products_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."products"'::regclass AND conname = 'products_pkey') THEN
    ALTER TABLE public."products" ADD CONSTRAINT "products_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."products"'::regclass AND conname = 'products_company_id_sku_key') THEN
    ALTER TABLE public."products" ADD CONSTRAINT "products_company_id_sku_key" UNIQUE (company_id, sku);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."purchase_orders"'::regclass AND conname = 'purchase_orders_branch_id_fkey') THEN
    ALTER TABLE public."purchase_orders" ADD CONSTRAINT "purchase_orders_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."purchase_orders"'::regclass AND conname = 'purchase_orders_company_id_fkey') THEN
    ALTER TABLE public."purchase_orders" ADD CONSTRAINT "purchase_orders_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."purchase_orders"'::regclass AND conname = 'purchase_orders_supplier_id_fkey') THEN
    ALTER TABLE public."purchase_orders" ADD CONSTRAINT "purchase_orders_supplier_id_fkey" FOREIGN KEY (supplier_id) REFERENCES suppliers(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."purchase_orders"'::regclass AND conname = 'purchase_orders_pkey') THEN
    ALTER TABLE public."purchase_orders" ADD CONSTRAINT "purchase_orders_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."purchase_orders"'::regclass AND conname = 'purchase_orders_company_id_order_number_key') THEN
    ALTER TABLE public."purchase_orders" ADD CONSTRAINT "purchase_orders_company_id_order_number_key" UNIQUE (company_id, order_number);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."sales_orders"'::regclass AND conname = 'sales_orders_branch_id_fkey') THEN
    ALTER TABLE public."sales_orders" ADD CONSTRAINT "sales_orders_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."sales_orders"'::regclass AND conname = 'sales_orders_company_id_fkey') THEN
    ALTER TABLE public."sales_orders" ADD CONSTRAINT "sales_orders_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."sales_orders"'::regclass AND conname = 'sales_orders_customer_id_fkey') THEN
    ALTER TABLE public."sales_orders" ADD CONSTRAINT "sales_orders_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES customers(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."sales_orders"'::regclass AND conname = 'sales_orders_pkey') THEN
    ALTER TABLE public."sales_orders" ADD CONSTRAINT "sales_orders_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."sales_orders"'::regclass AND conname = 'sales_orders_company_id_order_number_key') THEN
    ALTER TABLE public."sales_orders" ADD CONSTRAINT "sales_orders_company_id_order_number_key" UNIQUE (company_id, order_number);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."stock_movements"'::regclass AND conname = 'stock_movements_branch_id_fkey') THEN
    ALTER TABLE public."stock_movements" ADD CONSTRAINT "stock_movements_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."stock_movements"'::regclass AND conname = 'stock_movements_company_id_fkey') THEN
    ALTER TABLE public."stock_movements" ADD CONSTRAINT "stock_movements_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."stock_movements"'::regclass AND conname = 'stock_movements_product_id_fkey') THEN
    ALTER TABLE public."stock_movements" ADD CONSTRAINT "stock_movements_product_id_fkey" FOREIGN KEY (product_id) REFERENCES products(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."stock_movements"'::regclass AND conname = 'stock_movements_warehouse_id_fkey') THEN
    ALTER TABLE public."stock_movements" ADD CONSTRAINT "stock_movements_warehouse_id_fkey" FOREIGN KEY (warehouse_id) REFERENCES warehouses(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."stock_movements"'::regclass AND conname = 'stock_movements_pkey') THEN
    ALTER TABLE public."stock_movements" ADD CONSTRAINT "stock_movements_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."supplier_bills"'::regclass AND conname = 'supplier_bills_branch_id_fkey') THEN
    ALTER TABLE public."supplier_bills" ADD CONSTRAINT "supplier_bills_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."supplier_bills"'::regclass AND conname = 'supplier_bills_company_id_fkey') THEN
    ALTER TABLE public."supplier_bills" ADD CONSTRAINT "supplier_bills_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."supplier_bills"'::regclass AND conname = 'supplier_bills_supplier_id_fkey') THEN
    ALTER TABLE public."supplier_bills" ADD CONSTRAINT "supplier_bills_supplier_id_fkey" FOREIGN KEY (supplier_id) REFERENCES suppliers(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."supplier_bills"'::regclass AND conname = 'supplier_bills_pkey') THEN
    ALTER TABLE public."supplier_bills" ADD CONSTRAINT "supplier_bills_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."supplier_bills"'::regclass AND conname = 'supplier_bills_company_id_bill_number_key') THEN
    ALTER TABLE public."supplier_bills" ADD CONSTRAINT "supplier_bills_company_id_bill_number_key" UNIQUE (company_id, bill_number);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."suppliers"'::regclass AND conname = 'suppliers_company_id_fkey') THEN
    ALTER TABLE public."suppliers" ADD CONSTRAINT "suppliers_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."suppliers"'::regclass AND conname = 'suppliers_pkey') THEN
    ALTER TABLE public."suppliers" ADD CONSTRAINT "suppliers_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."suppliers"'::regclass AND conname = 'suppliers_company_id_code_key') THEN
    ALTER TABLE public."suppliers" ADD CONSTRAINT "suppliers_company_id_code_key" UNIQUE (company_id, code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_ticket_messages"'::regclass AND conname = 'support_ticket_messages_author_type_check') THEN
    ALTER TABLE public."support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_author_type_check" CHECK (author_type::text = ANY (ARRAY['portal'::character varying, 'platform'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_ticket_messages"'::regclass AND conname = 'support_ticket_messages_ticket_id_fkey') THEN
    ALTER TABLE public."support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_ticket_id_fkey" FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_ticket_messages"'::regclass AND conname = 'support_ticket_messages_pkey') THEN
    ALTER TABLE public."support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_billable_minutes_check') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_billable_minutes_check" CHECK (billable_minutes >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_billing_status_check') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_billing_status_check" CHECK (billing_status::text = ANY (ARRAY['not_billable'::character varying, 'not_ready'::character varying, 'pending'::character varying, 'invoiced'::character varying, 'paid'::character varying, 'waived'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_priority_check') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_priority_check" CHECK (priority::text = ANY (ARRAY['low'::character varying, 'normal'::character varying, 'high'::character varying, 'urgent'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_status_check') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_status_check" CHECK (status::text = ANY (ARRAY['open'::character varying, 'in_progress'::character varying, 'waiting_customer'::character varying, 'resolved'::character varying, 'closed'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_total_amount_check') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_total_amount_check" CHECK (total_amount >= 0::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_assigned_to_fkey') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_assigned_to_fkey" FOREIGN KEY (assigned_to) REFERENCES platform_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_branch_id_fkey') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES platform_branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_company_id_fkey') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_company_id_fkey" FOREIGN KEY (company_id) REFERENCES platform_companies(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_opened_by_portal_user_fkey') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_opened_by_portal_user_fkey" FOREIGN KEY (opened_by_portal_user) REFERENCES portal_users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_pkey') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_tickets"'::regclass AND conname = 'support_tickets_ticket_number_key') THEN
    ALTER TABLE public."support_tickets" ADD CONSTRAINT "support_tickets_ticket_number_key" UNIQUE (ticket_number);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_time_entries"'::regclass AND conname = 'support_time_entries_hourly_rate_check') THEN
    ALTER TABLE public."support_time_entries" ADD CONSTRAINT "support_time_entries_hourly_rate_check" CHECK (hourly_rate >= 0::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_time_entries"'::regclass AND conname = 'support_time_entries_minutes_check') THEN
    ALTER TABLE public."support_time_entries" ADD CONSTRAINT "support_time_entries_minutes_check" CHECK (minutes > 0 AND minutes <= 1440);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_time_entries"'::regclass AND conname = 'support_time_entries_platform_user_id_fkey') THEN
    ALTER TABLE public."support_time_entries" ADD CONSTRAINT "support_time_entries_platform_user_id_fkey" FOREIGN KEY (platform_user_id) REFERENCES platform_users(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_time_entries"'::regclass AND conname = 'support_time_entries_ticket_id_fkey') THEN
    ALTER TABLE public."support_time_entries" ADD CONSTRAINT "support_time_entries_ticket_id_fkey" FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."support_time_entries"'::regclass AND conname = 'support_time_entries_pkey') THEN
    ALTER TABLE public."support_time_entries" ADD CONSTRAINT "support_time_entries_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."terms_acceptances"'::regclass AND conname = 'terms_acceptances_branch_id_fkey') THEN
    ALTER TABLE public."terms_acceptances" ADD CONSTRAINT "terms_acceptances_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES platform_branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."terms_acceptances"'::regclass AND conname = 'terms_acceptances_company_id_fkey') THEN
    ALTER TABLE public."terms_acceptances" ADD CONSTRAINT "terms_acceptances_company_id_fkey" FOREIGN KEY (company_id) REFERENCES platform_companies(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."terms_acceptances"'::regclass AND conname = 'terms_acceptances_license_id_fkey') THEN
    ALTER TABLE public."terms_acceptances" ADD CONSTRAINT "terms_acceptances_license_id_fkey" FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."terms_acceptances"'::regclass AND conname = 'terms_acceptances_pkey') THEN
    ALTER TABLE public."terms_acceptances" ADD CONSTRAINT "terms_acceptances_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."terms_documents"'::regclass AND conname = 'terms_documents_pkey') THEN
    ALTER TABLE public."terms_documents" ADD CONSTRAINT "terms_documents_pkey" PRIMARY KEY (code, version);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."users"'::regclass AND conname = 'users_pkey') THEN
    ALTER TABLE public."users" ADD CONSTRAINT "users_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."users"'::regclass AND conname = 'users_email_key') THEN
    ALTER TABLE public."users" ADD CONSTRAINT "users_email_key" UNIQUE (email);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."warehouses"'::regclass AND conname = 'warehouses_branch_id_fkey') THEN
    ALTER TABLE public."warehouses" ADD CONSTRAINT "warehouses_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."warehouses"'::regclass AND conname = 'warehouses_company_id_fkey') THEN
    ALTER TABLE public."warehouses" ADD CONSTRAINT "warehouses_company_id_fkey" FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."warehouses"'::regclass AND conname = 'warehouses_pkey') THEN
    ALTER TABLE public."warehouses" ADD CONSTRAINT "warehouses_pkey" PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."warehouses"'::regclass AND conname = 'warehouses_company_id_code_key') THEN
    ALTER TABLE public."warehouses" ADD CONSTRAINT "warehouses_company_id_code_key" UNIQUE (company_id, code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."website_traffic_events"'::regclass AND conname = 'website_traffic_events_event_type_check') THEN
    ALTER TABLE public."website_traffic_events" ADD CONSTRAINT "website_traffic_events_event_type_check" CHECK (event_type::text = ANY (ARRAY['page_view'::character varying, 'heartbeat'::character varying, 'cta_click'::character varying]::text[]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."website_traffic_events"'::regclass AND conname = 'website_traffic_events_pkey') THEN
    ALTER TABLE public."website_traffic_events" ADD CONSTRAINT "website_traffic_events_pkey" PRIMARY KEY (id);
  END IF;
END $$;

-- Restore serial sequence ownership.

-- Secondary indexes (constraint-backed primary/unique indexes are created with their constraints).
CREATE INDEX IF NOT EXISTS idx_demo_activity_company_date ON public.activity_events USING btree (company_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS company_user_demo_expiry_idx ON public.company_user USING btree (company_id, access_expires_at) WHERE (access_expires_at IS NOT NULL);
CREATE INDEX IF NOT EXISTS company_user_permissions_user_idx ON public.company_user_permissions USING btree (company_id, user_id);
CREATE INDEX IF NOT EXISTS idx_demo_invoice_company_date ON public.customer_invoices USING btree (company_id, invoice_date, status);
CREATE INDEX IF NOT EXISTS evaluation_requests_email_idx ON public.evaluation_access_requests USING btree (lower((email)::text), requested_at DESC);
CREATE INDEX IF NOT EXISTS evaluation_requests_status_idx ON public.evaluation_access_requests USING btree (status, requested_at DESC);
CREATE INDEX IF NOT EXISTS license_activation_attempts_idx ON public.license_activation_attempts USING btree (ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS license_activations_seen_idx ON public.license_activations USING btree (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS licenses_branch_status_idx ON public.licenses USING btree (branch_id, status, expires_at);
CREATE INDEX IF NOT EXISTS licenses_company_idx ON public.licenses USING btree (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS licenses_expiry_idx ON public.licenses USING btree (expires_at) WHERE ((status)::text = 'active'::text);
CREATE INDEX IF NOT EXISTS payment_records_company_idx ON public.payment_records USING btree (company_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS payment_records_provider_external_idx ON public.payment_records USING btree (provider, external_reference) WHERE (external_reference IS NOT NULL);
CREATE INDEX IF NOT EXISTS payment_records_status_idx ON public.payment_records USING btree (status, created_at DESC);
CREATE INDEX IF NOT EXISTS platform_audit_log_created_idx ON public.platform_audit_log USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS platform_audit_log_resource_idx ON public.platform_audit_log USING btree (resource_type, resource_id, created_at DESC);
CREATE INDEX IF NOT EXISTS platform_branches_company_idx ON public.platform_branches USING btree (company_id);
CREATE INDEX IF NOT EXISTS platform_companies_email_idx ON public.platform_companies USING btree (lower((contact_email)::text));
CREATE INDEX IF NOT EXISTS portal_access_requests_email_recent_idx ON public.portal_access_requests USING btree (lower((email)::text), created_at DESC);
CREATE INDEX IF NOT EXISTS portal_access_requests_status_idx ON public.portal_access_requests USING btree (status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS portal_users_email_global_uq ON public.portal_users USING btree (lower((email)::text));
CREATE INDEX IF NOT EXISTS portal_users_email_idx ON public.portal_users USING btree (lower((email)::text));
CREATE INDEX IF NOT EXISTS idx_demo_stock_company_date ON public.stock_movements USING btree (company_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS support_ticket_messages_ticket_idx ON public.support_ticket_messages USING btree (ticket_id, created_at);
CREATE INDEX IF NOT EXISTS support_tickets_assignee_idx ON public.support_tickets USING btree (assigned_to, status, created_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_company_idx ON public.support_tickets USING btree (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS support_time_entries_ticket_idx ON public.support_time_entries USING btree (ticket_id, created_at);
CREATE INDEX IF NOT EXISTS terms_acceptances_license_idx ON public.terms_acceptances USING btree (license_id, accepted_at DESC);
CREATE INDEX IF NOT EXISTS website_traffic_events_created_idx ON public.website_traffic_events USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS website_traffic_events_path_created_idx ON public.website_traffic_events USING btree (page_path, created_at DESC);
CREATE INDEX IF NOT EXISTS website_traffic_events_type_created_idx ON public.website_traffic_events USING btree (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS website_traffic_events_visitor_created_idx ON public.website_traffic_events USING btree (visitor_hash, created_at DESC);

COMMIT;
