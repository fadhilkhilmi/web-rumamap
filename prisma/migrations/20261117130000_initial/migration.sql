-- Supabase PostGIS is kept in the extensions schema where available.
CREATE SCHEMA IF NOT EXISTS "extensions";
CREATE EXTENSION IF NOT EXISTS "postgis" WITH SCHEMA "extensions";
SET search_path = "public", "extensions";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('ADMIN', 'BUYER', 'SELLER');

-- CreateEnum
CREATE TYPE "public"."ProfileStatus" AS ENUM ('ACTIVE', 'PENDING', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "public"."PropertyVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."AvailabilityStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'SOLD');

-- CreateEnum
CREATE TYPE "public"."StorageProvider" AS ENUM ('LOCAL_DEMO', 'R2');

-- CreateEnum
CREATE TYPE "public"."DocumentType" AS ENUM ('IDENTITY', 'LAND_CERTIFICATE', 'OWNERSHIP_PROOF', 'OTHER');

-- CreateEnum
CREATE TYPE "public"."DocumentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."ApplicationType" AS ENUM ('VISIT', 'PURCHASE_INTEREST');

-- CreateEnum
CREATE TYPE "public"."ApplicationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."NotificationType" AS ENUM ('GENERAL', 'APPLICATION', 'PROPERTY', 'SYSTEM');

-- CreateEnum
CREATE TYPE "public"."PaymentProvider" AS ENUM ('MIDTRANS');

-- CreateEnum
CREATE TYPE "public"."PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "public"."GisGeometryType" AS ENUM ('POINT', 'MULTIPOINT', 'LINESTRING', 'MULTILINESTRING', 'POLYGON', 'MULTIPOLYGON', 'GEOMETRYCOLLECTION');

-- CreateTable
CREATE TABLE "public"."profiles" (
    "id" UUID NOT NULL,
    "auth_user_id" UUID,
    "demo_user_id" TEXT,
    "full_name" VARCHAR(160) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "phone" VARCHAR(32),
    "role" "public"."UserRole" NOT NULL DEFAULT 'BUYER',
    "status" "public"."ProfileStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."categories" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."properties" (
    "id" TEXT NOT NULL,
    "listing_code" VARCHAR(40) NOT NULL,
    "seller_id" UUID NOT NULL,
    "category_id" TEXT NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "description" TEXT NOT NULL,
    "location" VARCHAR(180) NOT NULL,
    "address" VARCHAR(400) NOT NULL,
    "price" BIGINT NOT NULL,
    "land_area" DECIMAL(12,2) NOT NULL,
    "building_area" DECIMAL(12,2) NOT NULL,
    "bedrooms" INTEGER NOT NULL,
    "bathrooms" INTEGER NOT NULL,
    "latitude" DECIMAL(10,7) NOT NULL,
    "longitude" DECIMAL(10,7) NOT NULL,
    "verification_status" "public"."PropertyVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "availability_status" "public"."AvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE',
    "rejection_reason" TEXT,
    "reviewed_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "public"."properties"
ADD CONSTRAINT "properties_latitude_check" CHECK ("latitude" BETWEEN -90 AND 90),
ADD CONSTRAINT "properties_longitude_check" CHECK ("longitude" BETWEEN -180 AND 180),
ADD CONSTRAINT "properties_price_check" CHECK ("price" >= 0),
ADD CONSTRAINT "properties_land_area_check" CHECK ("land_area" >= 0),
ADD CONSTRAINT "properties_building_area_check" CHECK ("building_area" >= 0),
ADD CONSTRAINT "properties_bedrooms_check" CHECK ("bedrooms" >= 0),
ADD CONSTRAINT "properties_bathrooms_check" CHECK ("bathrooms" >= 0);

-- CreateTable
CREATE TABLE "public"."property_images" (
    "id" TEXT NOT NULL,
    "property_id" TEXT NOT NULL,
    "storage_provider" "public"."StorageProvider" NOT NULL DEFAULT 'R2',
    "storage_key" VARCHAR(1024) NOT NULL,
    "alt_text" VARCHAR(300),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."property_documents" (
    "id" TEXT NOT NULL,
    "property_id" TEXT NOT NULL,
    "uploaded_by_id" UUID NOT NULL,
    "type" "public"."DocumentType" NOT NULL,
    "status" "public"."DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "storage_key" VARCHAR(1024) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(120) NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_documents" (
    "id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "public"."DocumentType" NOT NULL,
    "status" "public"."DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "storage_key" VARCHAR(1024) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(120) NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."favorites" (
    "id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "property_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."applications" (
    "id" TEXT NOT NULL,
    "buyer_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "property_id" TEXT NOT NULL,
    "type" "public"."ApplicationType" NOT NULL,
    "status" "public"."ApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "followup_note" TEXT,
    "requested_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."notifications" (
    "id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "public"."NotificationType" NOT NULL DEFAULT 'GENERAL',
    "title" VARCHAR(180) NOT NULL,
    "description" TEXT NOT NULL,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."push_subscriptions" (
    "id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "endpoint" VARCHAR(2048) NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "expiration" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."activity_logs" (
    "id" TEXT NOT NULL,
    "actor_id" UUID,
    "action" VARCHAR(120) NOT NULL,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" VARCHAR(180),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."payments" (
    "id" TEXT NOT NULL,
    "order_id" VARCHAR(100) NOT NULL,
    "buyer_id" UUID NOT NULL,
    "property_id" TEXT,
    "application_id" TEXT,
    "provider" "public"."PaymentProvider" NOT NULL DEFAULT 'MIDTRANS',
    "status" "public"."PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'IDR',
    "provider_transaction_id" VARCHAR(150),
    "provider_response" JSONB,
    "expires_at" TIMESTAMPTZ(6),
    "paid_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."gis_layers" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "description" TEXT,
    "source_filename" VARCHAR(255),
    "storage_key" VARCHAR(1024),
    "geometry_type" "public"."GisGeometryType",
    "srid" INTEGER NOT NULL DEFAULT 4326,
    "uploaded_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gis_layers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."gis_features" (
    "id" TEXT NOT NULL,
    "layer_id" TEXT,
    "property_id" TEXT,
    "geometry_type" "public"."GisGeometryType" NOT NULL,
    "properties" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "geometry" geometry(Geometry,4326),

    CONSTRAINT "gis_features_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "public"."gis_features"
ADD CONSTRAINT "gis_features_reference_check"
CHECK ("layer_id" IS NOT NULL OR "property_id" IS NOT NULL);

ALTER TABLE "public"."payments"
ADD CONSTRAINT "payments_amount_check" CHECK ("amount" > 0);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_auth_user_id_key" ON "public"."profiles"("auth_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_demo_user_id_key" ON "public"."profiles"("demo_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_email_key" ON "public"."profiles"("email");

-- CreateIndex
CREATE INDEX "profiles_role_status_idx" ON "public"."profiles"("role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "public"."categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "public"."categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "properties_listing_code_key" ON "public"."properties"("listing_code");

-- CreateIndex
CREATE INDEX "properties_seller_id_verification_status_idx" ON "public"."properties"("seller_id", "verification_status");

-- CreateIndex
CREATE INDEX "properties_category_id_verification_status_availability_sta_idx" ON "public"."properties"("category_id", "verification_status", "availability_status");

-- CreateIndex
CREATE INDEX "properties_verification_status_availability_status_idx" ON "public"."properties"("verification_status", "availability_status");

-- CreateIndex
CREATE INDEX "properties_price_idx" ON "public"."properties"("price");

-- CreateIndex
CREATE INDEX "properties_latitude_longitude_idx" ON "public"."properties"("latitude", "longitude");

-- CreateIndex
CREATE UNIQUE INDEX "properties_id_seller_id_key" ON "public"."properties"("id", "seller_id");

-- CreateIndex
CREATE INDEX "property_images_property_id_is_primary_idx" ON "public"."property_images"("property_id", "is_primary");

-- CreateIndex
CREATE UNIQUE INDEX "property_images_property_id_sort_order_key" ON "public"."property_images"("property_id", "sort_order");

-- CreateIndex
CREATE INDEX "property_documents_property_id_status_idx" ON "public"."property_documents"("property_id", "status");

-- CreateIndex
CREATE INDEX "property_documents_uploaded_by_id_type_idx" ON "public"."property_documents"("uploaded_by_id", "type");

-- CreateIndex
CREATE INDEX "user_documents_user_id_status_idx" ON "public"."user_documents"("user_id", "status");

-- CreateIndex
CREATE INDEX "favorites_property_id_idx" ON "public"."favorites"("property_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorites_user_id_property_id_key" ON "public"."favorites"("user_id", "property_id");

-- CreateIndex
CREATE INDEX "applications_buyer_id_status_idx" ON "public"."applications"("buyer_id", "status");

-- CreateIndex
CREATE INDEX "applications_seller_id_status_idx" ON "public"."applications"("seller_id", "status");

-- CreateIndex
CREATE INDEX "applications_property_id_status_idx" ON "public"."applications"("property_id", "status");

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_created_at_idx" ON "public"."notifications"("user_id", "read_at", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "public"."push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_user_id_idx" ON "public"."push_subscriptions"("user_id");

-- CreateIndex
CREATE INDEX "activity_logs_actor_id_created_at_idx" ON "public"."activity_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_entity_type_entity_id_idx" ON "public"."activity_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_order_id_key" ON "public"."payments"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_transaction_id_key" ON "public"."payments"("provider_transaction_id");

-- CreateIndex
CREATE INDEX "payments_buyer_id_status_idx" ON "public"."payments"("buyer_id", "status");

-- CreateIndex
CREATE INDEX "payments_property_id_idx" ON "public"."payments"("property_id");

-- CreateIndex
CREATE INDEX "payments_application_id_idx" ON "public"."payments"("application_id");

-- CreateIndex
CREATE INDEX "gis_layers_uploaded_by_id_created_at_idx" ON "public"."gis_layers"("uploaded_by_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "gis_features_property_id_key" ON "public"."gis_features"("property_id");

-- CreateIndex
CREATE INDEX "gis_features_layer_id_idx" ON "public"."gis_features"("layer_id");

-- AddForeignKey
ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_auth_user_id_fkey" FOREIGN KEY ("auth_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."properties" ADD CONSTRAINT "properties_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."properties" ADD CONSTRAINT "properties_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."properties" ADD CONSTRAINT "properties_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."property_images" ADD CONSTRAINT "property_images_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."property_documents" ADD CONSTRAINT "property_documents_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."property_documents" ADD CONSTRAINT "property_documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_documents" ADD CONSTRAINT "user_documents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."favorites" ADD CONSTRAINT "favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."favorites" ADD CONSTRAINT "favorites_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."applications" ADD CONSTRAINT "applications_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."applications" ADD CONSTRAINT "applications_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."applications" ADD CONSTRAINT "applications_property_id_seller_id_fkey" FOREIGN KEY ("property_id", "seller_id") REFERENCES "public"."properties"("id", "seller_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."activity_logs" ADD CONSTRAINT "activity_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payments" ADD CONSTRAINT "payments_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payments" ADD CONSTRAINT "payments_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payments" ADD CONSTRAINT "payments_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."gis_layers" ADD CONSTRAINT "gis_layers_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."gis_features" ADD CONSTRAINT "gis_features_layer_id_fkey" FOREIGN KEY ("layer_id") REFERENCES "public"."gis_layers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."gis_features" ADD CONSTRAINT "gis_features_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Spatial index for GIS layer features.
CREATE INDEX "gis_features_geometry_gix"
ON "public"."gis_features" USING GIST ("geometry");

-- All application tables are accessed through trusted server code.
ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."properties" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."property_images" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."property_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."user_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."favorites" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."applications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."push_subscriptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."activity_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."gis_layers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."gis_features" ENABLE ROW LEVEL SECURITY;
