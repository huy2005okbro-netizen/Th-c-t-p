BEGIN;
-- CreateEnum
CREATE TYPE "KnowledgeStatus" AS ENUM ('UNKNOWN', 'DECLARED', 'VERIFIED');

-- CreateEnum
CREATE TYPE "RevisionStatus" AS ENUM ('DRAFT', 'RELEASED');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EatingStatus" AS ENUM ('FINISHED', 'PARTIAL', 'SKIPPED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "TargetPeriod" AS ENUM ('DAY', 'MEAL');

-- CreateEnum
CREATE TYPE "ApprovalAction" AS ENUM ('SUBMIT', 'APPROVE', 'RETURN', 'PUBLISH');

-- CreateEnum
CREATE TYPE "PreparationStatus" AS ENUM ('PLANNED', 'PREPARING', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "InspectionStage" AS ENUM ('RECEIVING', 'BEFORE_PREPARATION', 'BEFORE_SERVING');

-- CreateEnum
CREATE TYPE "InspectionResult" AS ENUM ('INCOMPLETE', 'PASS', 'FAIL');

-- CreateEnum
CREATE TYPE "SampleStatus" AS ENUM ('STORED', 'DISPOSED');

-- CreateEnum
CREATE TYPE "AdjustmentKind" AS ENUM ('WASTE', 'CORRECTION_IN', 'CORRECTION_OUT');

-- CreateEnum
CREATE TYPE "DietStatus" AS ENUM ('PENDING', 'CONFIRMED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('ACTIVE', 'RELEASED', 'CONSUMED');

-- CreateEnum
CREATE TYPE "OperationStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "NotificationKind" AS ENUM ('MENU_REVIEW', 'MENU_PUBLISHED', 'MEAL_COUNT_CHANGED', 'ABSENCE', 'STOCK_ALERT', 'GENERAL');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.



-- AlterEnum

-- DropIndex
DROP INDEX "nutrition_standards_age_group_effective_from_key";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deactivated_at" TIMESTAMPTZ(3),
ADD COLUMN     "verified_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "classrooms" ADD COLUMN     "inactive_from" DATE,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "children" ADD COLUMN     "inactive_from" DATE;

-- AlterTable
ALTER TABLE "guardian_children" ADD COLUMN     "verified_at" TIMESTAMPTZ(3),
ADD COLUMN     "verified_by_id" UUID;

-- AlterTable
ALTER TABLE "child_allergens" ADD COLUMN     "confirmed_at" TIMESTAMPTZ(3),
ADD COLUMN     "confirmed_by_id" UUID,
ADD COLUMN     "source" VARCHAR(500);

-- AlterTable
ALTER TABLE "ingredients" ADD COLUMN     "allergen_knowledge" "KnowledgeStatus" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "category" VARCHAR(100),
ADD COLUMN     "nutrition_source" VARCHAR(500),
ADD COLUMN     "nutrition_updated_at" TIMESTAMPTZ(3),
ADD COLUMN     "standard_unit" VARCHAR(20) NOT NULL DEFAULT 'g',
ALTER COLUMN "energy_kcal" DROP NOT NULL,
ALTER COLUMN "protein_grams" DROP NOT NULL,
ALTER COLUMN "fat_grams" DROP NOT NULL,
ALTER COLUMN "carb_grams" DROP NOT NULL,
ALTER COLUMN "fiber_grams" DROP NOT NULL,
ALTER COLUMN "fiber_grams" DROP DEFAULT,
ALTER COLUMN "calcium_mg" DROP NOT NULL,
ALTER COLUMN "calcium_mg" DROP DEFAULT,
ALTER COLUMN "iron_mg" DROP NOT NULL,
ALTER COLUMN "iron_mg" DROP DEFAULT,
ALTER COLUMN "edible_ratio" DROP NOT NULL,
ALTER COLUMN "edible_ratio" DROP DEFAULT;

-- AlterTable
ALTER TABLE "dishes" ADD COLUMN     "photo_url" VARCHAR(1000),
ADD COLUMN     "suitable_meals" "MealType"[] DEFAULT ARRAY[]::"MealType"[];

-- AlterTable
ALTER TABLE "nutrition_standards" ADD COLUMN     "confirmed_at" TIMESTAMPTZ(3),
ADD COLUMN     "confirmed_by_id" UUID,
ADD COLUMN     "effective_to" DATE,
ADD COLUMN     "meal_type" "MealType",
ADD COLUMN     "period" "TargetPeriod" NOT NULL DEFAULT 'DAY',
ALTER COLUMN "energy_min_kcal" DROP NOT NULL,
ALTER COLUMN "energy_max_kcal" DROP NOT NULL,
ALTER COLUMN "protein_min_grams" DROP NOT NULL,
ALTER COLUMN "fat_min_grams" DROP NOT NULL,
ALTER COLUMN "carb_min_grams" DROP NOT NULL;

-- AlterTable
ALTER TABLE "stock_receipts" ADD COLUMN     "confirmed_at" TIMESTAMPTZ(3),
ADD COLUMN     "confirmed_by_id" UUID,
ADD COLUMN     "idempotency_key" VARCHAR(150),
ADD COLUMN     "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE "stock_receipt_items" ADD COLUMN     "lock_version" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "stock_issues" ADD COLUMN     "confirmed_at" TIMESTAMPTZ(3),
ADD COLUMN     "confirmed_by_id" UUID,
ADD COLUMN     "idempotency_key" VARCHAR(150),
ADD COLUMN     "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "meal_count_version_id" UUID,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT';

-- CreateTable
CREATE TABLE "age_groups" (
    "code" "AgeGroup" NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "min_months" INTEGER,
    "max_months" INTEGER,
    "confirmed_at" TIMESTAMPTZ(3),

    CONSTRAINT "age_groups_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "school_policies" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "version_no" INTEGER NOT NULL,
    "meal_cutoffs" JSONB,
    "sample_retention_hours" INTEGER,
    "inspection_template" JSONB,
    "confirmed_at" TIMESTAMPTZ(3),
    "confirmed_by_id" UUID,
    "source" VARCHAR(500),

    CONSTRAINT "school_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "device_label" VARCHAR(150),

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "child_diets" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "child_id" UUID NOT NULL,
    "code" VARCHAR(60) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "status" "DietStatus" NOT NULL DEFAULT 'PENDING',
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "confirmed_by_id" UUID,
    "confirmed_at" TIMESTAMPTZ(3),
    "source" VARCHAR(500),

    CONSTRAINT "child_diets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredient_versions" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "ingredient_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "status" "RevisionStatus" NOT NULL DEFAULT 'DRAFT',
    "energy_kcal" DECIMAL(16,3),
    "protein_grams" DECIMAL(16,3),
    "fat_grams" DECIMAL(16,3),
    "carb_grams" DECIMAL(16,3),
    "fiber_grams" DECIMAL(16,3),
    "calcium_mg" DECIMAL(16,3),
    "iron_mg" DECIMAL(16,3),
    "edible_ratio" DECIMAL(8,6),
    "nutrition_source" VARCHAR(500),
    "assessed_at" TIMESTAMPTZ(3),
    "allergen_knowledge" "KnowledgeStatus" NOT NULL DEFAULT 'UNKNOWN',

    CONSTRAINT "ingredient_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredient_version_allergens" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "ingredient_version_id" UUID NOT NULL,
    "allergen_id" UUID NOT NULL,

    CONSTRAINT "ingredient_version_allergens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dish_versions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "dish_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "status" "RevisionStatus" NOT NULL DEFAULT 'DRAFT',
    "name" VARCHAR(150) NOT NULL,
    "yield_grams" DECIMAL(16,3),
    "instructions" VARCHAR(4000),
    "photo_url" VARCHAR(1000),
    "suitable_meals" "MealType"[] DEFAULT ARRAY[]::"MealType"[],

    CONSTRAINT "dish_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dish_version_ingredients" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "dish_version_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "ingredient_version_id" UUID NOT NULL,
    "edible_grams" DECIMAL(16,3),
    "preparation_notes" VARCHAR(500),

    CONSTRAINT "dish_version_ingredients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_versions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "menu_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "status" "MenuStatus" NOT NULL DEFAULT 'DRAFT',
    "needs_review" BOOLEAN NOT NULL DEFAULT true,
    "approved_by_id" UUID,
    "approved_at" TIMESTAMPTZ(3),
    "published_by_id" UUID,
    "published_at" TIMESTAMPTZ(3),
    "return_reason" VARCHAR(500),
    "change_reason" VARCHAR(500),

    CONSTRAINT "menu_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_version_meals" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "menu_version_id" UUID NOT NULL,
    "meal_type" "MealType" NOT NULL,
    "serving_at" VARCHAR(5),
    "legacy_menu_meal_id" UUID,

    CONSTRAINT "menu_version_meals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_version_dishes" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "menu_version_meal_id" UUID NOT NULL,
    "dish_version_id" UUID NOT NULL,
    "portion_factor" DECIMAL(16,3) NOT NULL DEFAULT 1,

    CONSTRAINT "menu_version_dishes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_approvals" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "menu_version_id" UUID NOT NULL,
    "action" "ApprovalAction" NOT NULL,
    "reason" VARCHAR(500),
    "idempotency_key" VARCHAR(150),

    CONSTRAINT "menu_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "special_meal_assignments" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "child_id" UUID NOT NULL,
    "menu_version_meal_id" UUID NOT NULL,
    "replacement_dish_version_id" UUID,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'PENDING',
    "reason" VARCHAR(500) NOT NULL,
    "cross_contact_notes" VARCHAR(500),
    "confirmed_by_id" UUID,
    "confirmed_at" TIMESTAMPTZ(3),

    CONSTRAINT "special_meal_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_attendance" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "child_id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "service_date" DATE NOT NULL,
    "meal_type" "MealType" NOT NULL,
    "status" "AttendanceStatus" NOT NULL DEFAULT 'NOT_MARKED',
    "recorded_at" TIMESTAMPTZ(3),
    "change_reason" VARCHAR(500),

    CONSTRAINT "meal_attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_revisions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "meal_attendance_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "previous_status" "AttendanceStatus",
    "status" "AttendanceStatus" NOT NULL,
    "reason" VARCHAR(500),

    CONSTRAINT "attendance_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "absence_requests" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "child_id" UUID NOT NULL,
    "guardian_id" UUID NOT NULL,
    "service_date" DATE NOT NULL,
    "meal_type" "MealType" NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "reason" VARCHAR(500),
    "after_cutoff" BOOLEAN NOT NULL DEFAULT false,
    "handled_by_id" UUID,
    "handled_at" TIMESTAMPTZ(3),
    "decision_reason" VARCHAR(500),
    "cancelled_at" TIMESTAMPTZ(3),
    "idempotency_key" VARCHAR(150),

    CONSTRAINT "absence_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_counts" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "classroom_id" UUID NOT NULL,
    "service_date" DATE NOT NULL,
    "meal_type" "MealType" NOT NULL,

    CONSTRAINT "meal_counts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_count_versions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "meal_count_id" UUID NOT NULL,
    "menu_version_meal_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "regular_count" INTEGER NOT NULL,
    "special_count" INTEGER NOT NULL,
    "unmarked_count" INTEGER NOT NULL DEFAULT 0,
    "regular_delta" INTEGER NOT NULL DEFAULT 0,
    "special_delta" INTEGER NOT NULL DEFAULT 0,
    "change_reason" VARCHAR(500),
    "locked_by_id" UUID,
    "locked_at" TIMESTAMPTZ(3),
    "kitchen_acknowledged_by_id" UUID,
    "kitchen_acknowledged_at" TIMESTAMPTZ(3),
    "idempotency_key" VARCHAR(150),

    CONSTRAINT "meal_count_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_count_items" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "meal_count_version_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "special_meal_assignment_id" UUID,

    CONSTRAINT "meal_count_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portion_calculations" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "meal_count_version_id" UUID NOT NULL,
    "menu_version_meal_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "change_reason" VARCHAR(500),
    "is_complete" BOOLEAN NOT NULL DEFAULT false,
    "idempotency_key" VARCHAR(150),

    CONSTRAINT "portion_calculations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portion_calculation_items" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "portion_calculation_id" UUID NOT NULL,
    "ingredient_version_id" UUID NOT NULL,
    "group_key" VARCHAR(100) NOT NULL,
    "special_meal_assignment_id" UUID,
    "servings" INTEGER NOT NULL,
    "edible_grams" DECIMAL(16,3),
    "purchase_grams" DECIMAL(16,3),
    "energy_kcal" DECIMAL(16,3),
    "protein_grams" DECIMAL(16,3),
    "fat_grams" DECIMAL(16,3),
    "carb_grams" DECIMAL(16,3),
    "unit_price_per_kg" DECIMAL(16,3),
    "estimated_cost" DECIMAL(16,3),
    "price_source" VARCHAR(500),
    "missing_data" JSONB,

    CONSTRAINT "portion_calculation_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_consumption" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "child_id" UUID NOT NULL,
    "menu_version_meal_id" UUID NOT NULL,
    "meal_attendance_id" UUID NOT NULL,
    "status" "EatingStatus" NOT NULL DEFAULT 'UNKNOWN',
    "notes" VARCHAR(500),
    "shared_with_parent" BOOLEAN NOT NULL DEFAULT false,
    "recorded_at" TIMESTAMPTZ(3),

    CONSTRAINT "meal_consumption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_consumption_revisions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "meal_consumption_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "status" "EatingStatus" NOT NULL,
    "notes" VARCHAR(500),
    "change_reason" VARCHAR(500),

    CONSTRAINT "meal_consumption_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopping_lists" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "code" VARCHAR(60) NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "confirmed_by_id" UUID,
    "confirmed_at" TIMESTAMPTZ(3),
    "reason" VARCHAR(500),
    "idempotency_key" VARCHAR(150),
    "portion_calculation_id" UUID NOT NULL,
    "version_no" INTEGER NOT NULL,
    "previous_list_id" UUID,

    CONSTRAINT "shopping_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopping_list_items" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "shopping_list_id" UUID NOT NULL,
    "ingredient_version_id" UUID NOT NULL,
    "supplier_id" UUID,
    "required_grams" DECIMAL(16,3) NOT NULL,
    "available_grams" DECIMAL(16,3) NOT NULL,
    "purchase_grams" DECIMAL(16,3) NOT NULL,
    "estimated_unit_price_per_kg" DECIMAL(16,3),
    "price_source" VARCHAR(500),
    "adjustment_reason" VARCHAR(500),

    CONSTRAINT "shopping_list_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_reservations" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "receipt_item_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "meal_count_version_id" UUID NOT NULL,
    "quantity_grams" DECIMAL(16,3) NOT NULL,
    "status" "ReservationStatus" NOT NULL DEFAULT 'ACTIVE',
    "released_at" TIMESTAMPTZ(3),

    CONSTRAINT "inventory_reservations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_returns" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "code" VARCHAR(60) NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "confirmed_by_id" UUID,
    "confirmed_at" TIMESTAMPTZ(3),
    "reason" VARCHAR(500),
    "idempotency_key" VARCHAR(150),
    "original_issue_id" UUID NOT NULL,
    "returned_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stock_returns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_return_items" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "stock_return_id" UUID NOT NULL,
    "source_issue_item_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "quantity_grams" DECIMAL(16,3) NOT NULL,

    CONSTRAINT "stock_return_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_adjustments" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "code" VARCHAR(60) NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "confirmed_by_id" UUID,
    "confirmed_at" TIMESTAMPTZ(3),
    "reason" VARCHAR(500),
    "idempotency_key" VARCHAR(150),
    "kind" "AdjustmentKind" NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stock_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_adjustment_items" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "stock_adjustment_id" UUID NOT NULL,
    "receipt_item_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "source_issue_item_id" UUID,
    "quantity_grams" DECIMAL(16,3) NOT NULL,

    CONSTRAINT "stock_adjustment_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kitchen_production" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "meal_count_version_id" UUID NOT NULL,
    "status" "PreparationStatus" NOT NULL DEFAULT 'PLANNED',
    "started_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "completed_by_id" UUID,
    "change_notes" VARCHAR(500),
    "idempotency_key" VARCHAR(150),

    CONSTRAINT "kitchen_production_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kitchen_usage" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "kitchen_production_id" UUID NOT NULL,
    "source_issue_item_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "used_grams" DECIMAL(16,3) NOT NULL,
    "returned_grams" DECIMAL(16,3) NOT NULL,
    "waste_grams" DECIMAL(16,3) NOT NULL,
    "notes" VARCHAR(500),

    CONSTRAINT "kitchen_usage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_inspections" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "code" VARCHAR(60) NOT NULL,
    "menu_version_meal_id" UUID,
    "receipt_item_id" UUID,
    "stage" "InspectionStage" NOT NULL,
    "result" "InspectionResult" NOT NULL DEFAULT 'INCOMPLETE',
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "form_data" JSONB,
    "checked_at" TIMESTAMPTZ(3),
    "checked_by_id" UUID,
    "corrective_action" VARCHAR(500),
    "responsible_id" UUID,
    "notes" VARCHAR(500),

    CONSTRAINT "food_inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_samples" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "code" VARCHAR(60) NOT NULL,
    "menu_version_meal_id" UUID NOT NULL,
    "dish_version_id" UUID NOT NULL,
    "quantity_grams" DECIMAL(16,3) NOT NULL,
    "location" VARCHAR(200) NOT NULL,
    "stored_at" TIMESTAMPTZ(3) NOT NULL,
    "planned_disposal_at" TIMESTAMPTZ(3),
    "status" "SampleStatus" NOT NULL DEFAULT 'STORED',
    "disposed_at" TIMESTAMPTZ(3),
    "disposed_by_id" UUID,
    "notes" VARCHAR(500),

    CONSTRAINT "food_samples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" UUID,
    "kind" "NotificationKind" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "message" VARCHAR(1000) NOT NULL,
    "entity_type" VARCHAR(100),
    "entity_id" UUID,
    "event_key" VARCHAR(200) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_recipients" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "notification_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "delivered_at" TIMESTAMPTZ(3),
    "read_at" TIMESTAMPTZ(3),

    CONSTRAINT "notification_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_requests" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "legacy_imported" BOOLEAN NOT NULL DEFAULT false,
    "user_id" UUID NOT NULL,
    "route" VARCHAR(200) NOT NULL,
    "request_key" VARCHAR(150) NOT NULL,
    "request_hash" VARCHAR(128) NOT NULL,
    "status" "OperationStatus" NOT NULL DEFAULT 'PROCESSING',
    "result_id" UUID,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "school_policies_school_id_idx" ON "school_policies"("school_id");

-- CreateIndex
CREATE INDEX "school_policies_created_by_id_idx" ON "school_policies"("created_by_id");

-- CreateIndex
CREATE INDEX "school_policies_confirmed_by_id_school_id_idx" ON "school_policies"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "school_policies_id_school_id_key" ON "school_policies"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "school_policies_school_id_version_no_key" ON "school_policies"("school_id", "version_no");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_token_hash_key" ON "user_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "user_sessions_user_id_idx" ON "user_sessions"("user_id");

-- CreateIndex
CREATE INDEX "child_diets_school_id_idx" ON "child_diets"("school_id");

-- CreateIndex
CREATE INDEX "child_diets_created_by_id_idx" ON "child_diets"("created_by_id");

-- CreateIndex
CREATE INDEX "child_diets_child_id_school_id_idx" ON "child_diets"("child_id", "school_id");

-- CreateIndex
CREATE INDEX "child_diets_confirmed_by_id_school_id_idx" ON "child_diets"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "child_diets_id_school_id_key" ON "child_diets"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "child_diets_child_id_code_effective_from_key" ON "child_diets"("child_id", "code", "effective_from");

-- CreateIndex
CREATE INDEX "ingredient_versions_created_by_id_idx" ON "ingredient_versions"("created_by_id");

-- CreateIndex
CREATE INDEX "ingredient_versions_ingredient_id_idx" ON "ingredient_versions"("ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "ingredient_versions_ingredient_id_version_no_key" ON "ingredient_versions"("ingredient_id", "version_no");

-- CreateIndex
CREATE UNIQUE INDEX "ingredient_versions_id_ingredient_id_key" ON "ingredient_versions"("id", "ingredient_id");

-- CreateIndex
CREATE INDEX "ingredient_version_allergens_ingredient_version_id_idx" ON "ingredient_version_allergens"("ingredient_version_id");

-- CreateIndex
CREATE INDEX "ingredient_version_allergens_allergen_id_idx" ON "ingredient_version_allergens"("allergen_id");

-- CreateIndex
CREATE UNIQUE INDEX "ingredient_version_allergens_ingredient_version_id_allergen_key" ON "ingredient_version_allergens"("ingredient_version_id", "allergen_id");

-- CreateIndex
CREATE INDEX "dish_versions_school_id_idx" ON "dish_versions"("school_id");

-- CreateIndex
CREATE INDEX "dish_versions_created_by_id_idx" ON "dish_versions"("created_by_id");

-- CreateIndex
CREATE INDEX "dish_versions_dish_id_school_id_idx" ON "dish_versions"("dish_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "dish_versions_id_school_id_key" ON "dish_versions"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "dish_versions_dish_id_version_no_key" ON "dish_versions"("dish_id", "version_no");

-- CreateIndex
CREATE INDEX "dish_version_ingredients_school_id_idx" ON "dish_version_ingredients"("school_id");

-- CreateIndex
CREATE INDEX "dish_version_ingredients_dish_version_id_school_id_idx" ON "dish_version_ingredients"("dish_version_id", "school_id");

-- CreateIndex
CREATE INDEX "dish_version_ingredients_ingredient_version_id_ingredient_i_idx" ON "dish_version_ingredients"("ingredient_version_id", "ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "dish_version_ingredients_id_school_id_key" ON "dish_version_ingredients"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "dish_version_ingredients_dish_version_id_ingredient_id_key" ON "dish_version_ingredients"("dish_version_id", "ingredient_id");

-- CreateIndex
CREATE INDEX "menu_versions_school_id_idx" ON "menu_versions"("school_id");

-- CreateIndex
CREATE INDEX "menu_versions_created_by_id_idx" ON "menu_versions"("created_by_id");

-- CreateIndex
CREATE INDEX "menu_versions_menu_id_school_id_idx" ON "menu_versions"("menu_id", "school_id");

-- CreateIndex
CREATE INDEX "menu_versions_approved_by_id_school_id_idx" ON "menu_versions"("approved_by_id", "school_id");

-- CreateIndex
CREATE INDEX "menu_versions_published_by_id_school_id_idx" ON "menu_versions"("published_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_versions_id_school_id_key" ON "menu_versions"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_versions_menu_id_version_no_key" ON "menu_versions"("menu_id", "version_no");

-- CreateIndex
CREATE INDEX "menu_version_meals_school_id_idx" ON "menu_version_meals"("school_id");

-- CreateIndex
CREATE INDEX "menu_version_meals_menu_version_id_school_id_idx" ON "menu_version_meals"("menu_version_id", "school_id");

-- CreateIndex
CREATE INDEX "menu_version_meals_legacy_menu_meal_id_school_id_idx" ON "menu_version_meals"("legacy_menu_meal_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_version_meals_id_school_id_key" ON "menu_version_meals"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_version_meals_menu_version_id_meal_type_key" ON "menu_version_meals"("menu_version_id", "meal_type");

-- CreateIndex
CREATE INDEX "menu_version_dishes_school_id_idx" ON "menu_version_dishes"("school_id");

-- CreateIndex
CREATE INDEX "menu_version_dishes_menu_version_meal_id_school_id_idx" ON "menu_version_dishes"("menu_version_meal_id", "school_id");

-- CreateIndex
CREATE INDEX "menu_version_dishes_dish_version_id_school_id_idx" ON "menu_version_dishes"("dish_version_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_version_dishes_id_school_id_key" ON "menu_version_dishes"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_version_dishes_menu_version_meal_id_dish_version_id_key" ON "menu_version_dishes"("menu_version_meal_id", "dish_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_approvals_idempotency_key_key" ON "menu_approvals"("idempotency_key");

-- CreateIndex
CREATE INDEX "menu_approvals_school_id_idx" ON "menu_approvals"("school_id");

-- CreateIndex
CREATE INDEX "menu_approvals_created_by_id_idx" ON "menu_approvals"("created_by_id");

-- CreateIndex
CREATE INDEX "menu_approvals_menu_version_id_school_id_idx" ON "menu_approvals"("menu_version_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_approvals_id_school_id_key" ON "menu_approvals"("id", "school_id");

-- CreateIndex
CREATE INDEX "special_meal_assignments_school_id_idx" ON "special_meal_assignments"("school_id");

-- CreateIndex
CREATE INDEX "special_meal_assignments_created_by_id_idx" ON "special_meal_assignments"("created_by_id");

-- CreateIndex
CREATE INDEX "special_meal_assignments_child_id_school_id_idx" ON "special_meal_assignments"("child_id", "school_id");

-- CreateIndex
CREATE INDEX "special_meal_assignments_menu_version_meal_id_school_id_idx" ON "special_meal_assignments"("menu_version_meal_id", "school_id");

-- CreateIndex
CREATE INDEX "special_meal_assignments_replacement_dish_version_id_school_idx" ON "special_meal_assignments"("replacement_dish_version_id", "school_id");

-- CreateIndex
CREATE INDEX "special_meal_assignments_confirmed_by_id_school_id_idx" ON "special_meal_assignments"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "special_meal_assignments_id_school_id_key" ON "special_meal_assignments"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "special_meal_assignments_child_id_menu_version_meal_id_key" ON "special_meal_assignments"("child_id", "menu_version_meal_id");

-- CreateIndex
CREATE INDEX "meal_attendance_school_id_idx" ON "meal_attendance"("school_id");

-- CreateIndex
CREATE INDEX "meal_attendance_created_by_id_idx" ON "meal_attendance"("created_by_id");

-- CreateIndex
CREATE INDEX "meal_attendance_child_id_school_id_idx" ON "meal_attendance"("child_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_attendance_classroom_id_school_id_idx" ON "meal_attendance"("classroom_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_attendance_id_school_id_key" ON "meal_attendance"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_attendance_child_id_service_date_meal_type_key" ON "meal_attendance"("child_id", "service_date", "meal_type");

-- CreateIndex
CREATE INDEX "attendance_revisions_school_id_idx" ON "attendance_revisions"("school_id");

-- CreateIndex
CREATE INDEX "attendance_revisions_created_by_id_idx" ON "attendance_revisions"("created_by_id");

-- CreateIndex
CREATE INDEX "attendance_revisions_meal_attendance_id_school_id_idx" ON "attendance_revisions"("meal_attendance_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_revisions_id_school_id_key" ON "attendance_revisions"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_revisions_meal_attendance_id_version_no_key" ON "attendance_revisions"("meal_attendance_id", "version_no");

-- CreateIndex
CREATE UNIQUE INDEX "absence_requests_idempotency_key_key" ON "absence_requests"("idempotency_key");

-- CreateIndex
CREATE INDEX "absence_requests_school_id_idx" ON "absence_requests"("school_id");

-- CreateIndex
CREATE INDEX "absence_requests_created_by_id_idx" ON "absence_requests"("created_by_id");

-- CreateIndex
CREATE INDEX "absence_requests_guardian_id_child_id_school_id_idx" ON "absence_requests"("guardian_id", "child_id", "school_id");

-- CreateIndex
CREATE INDEX "absence_requests_handled_by_id_school_id_idx" ON "absence_requests"("handled_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "absence_requests_id_school_id_key" ON "absence_requests"("id", "school_id");

-- CreateIndex
CREATE INDEX "meal_counts_school_id_idx" ON "meal_counts"("school_id");

-- CreateIndex
CREATE INDEX "meal_counts_created_by_id_idx" ON "meal_counts"("created_by_id");

-- CreateIndex
CREATE INDEX "meal_counts_classroom_id_school_id_idx" ON "meal_counts"("classroom_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_counts_id_school_id_key" ON "meal_counts"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_counts_classroom_id_service_date_meal_type_key" ON "meal_counts"("classroom_id", "service_date", "meal_type");

-- CreateIndex
CREATE UNIQUE INDEX "meal_count_versions_idempotency_key_key" ON "meal_count_versions"("idempotency_key");

-- CreateIndex
CREATE INDEX "meal_count_versions_school_id_idx" ON "meal_count_versions"("school_id");

-- CreateIndex
CREATE INDEX "meal_count_versions_created_by_id_idx" ON "meal_count_versions"("created_by_id");

-- CreateIndex
CREATE INDEX "meal_count_versions_meal_count_id_school_id_idx" ON "meal_count_versions"("meal_count_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_count_versions_menu_version_meal_id_school_id_idx" ON "meal_count_versions"("menu_version_meal_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_count_versions_locked_by_id_school_id_idx" ON "meal_count_versions"("locked_by_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_count_versions_kitchen_acknowledged_by_id_school_id_idx" ON "meal_count_versions"("kitchen_acknowledged_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_count_versions_id_school_id_key" ON "meal_count_versions"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_count_versions_meal_count_id_version_no_key" ON "meal_count_versions"("meal_count_id", "version_no");

-- CreateIndex
CREATE UNIQUE INDEX "meal_count_versions_id_school_id_menu_version_meal_id_key" ON "meal_count_versions"("id", "school_id", "menu_version_meal_id");

-- CreateIndex
CREATE INDEX "meal_count_items_school_id_idx" ON "meal_count_items"("school_id");

-- CreateIndex
CREATE INDEX "meal_count_items_meal_count_version_id_school_id_idx" ON "meal_count_items"("meal_count_version_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_count_items_child_id_school_id_idx" ON "meal_count_items"("child_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_count_items_special_meal_assignment_id_school_id_idx" ON "meal_count_items"("special_meal_assignment_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_count_items_id_school_id_key" ON "meal_count_items"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_count_items_meal_count_version_id_child_id_key" ON "meal_count_items"("meal_count_version_id", "child_id");

-- CreateIndex
CREATE UNIQUE INDEX "portion_calculations_idempotency_key_key" ON "portion_calculations"("idempotency_key");

-- CreateIndex
CREATE INDEX "portion_calculations_school_id_idx" ON "portion_calculations"("school_id");

-- CreateIndex
CREATE INDEX "portion_calculations_created_by_id_idx" ON "portion_calculations"("created_by_id");

-- CreateIndex
CREATE INDEX "portion_calculations_meal_count_version_id_school_id_menu_v_idx" ON "portion_calculations"("meal_count_version_id", "school_id", "menu_version_meal_id");

-- CreateIndex
CREATE UNIQUE INDEX "portion_calculations_id_school_id_key" ON "portion_calculations"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "portion_calculations_meal_count_version_id_version_no_key" ON "portion_calculations"("meal_count_version_id", "version_no");

-- CreateIndex
CREATE INDEX "portion_calculation_items_school_id_idx" ON "portion_calculation_items"("school_id");

-- CreateIndex
CREATE INDEX "portion_calculation_items_portion_calculation_id_school_id_idx" ON "portion_calculation_items"("portion_calculation_id", "school_id");

-- CreateIndex
CREATE INDEX "portion_calculation_items_ingredient_version_id_idx" ON "portion_calculation_items"("ingredient_version_id");

-- CreateIndex
CREATE INDEX "portion_calculation_items_special_meal_assignment_id_school_idx" ON "portion_calculation_items"("special_meal_assignment_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "portion_calculation_items_id_school_id_key" ON "portion_calculation_items"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "portion_calculation_items_portion_calculation_id_ingredient_key" ON "portion_calculation_items"("portion_calculation_id", "ingredient_version_id", "group_key");

-- CreateIndex
CREATE INDEX "meal_consumption_school_id_idx" ON "meal_consumption"("school_id");

-- CreateIndex
CREATE INDEX "meal_consumption_created_by_id_idx" ON "meal_consumption"("created_by_id");

-- CreateIndex
CREATE INDEX "meal_consumption_child_id_school_id_idx" ON "meal_consumption"("child_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_consumption_menu_version_meal_id_school_id_idx" ON "meal_consumption"("menu_version_meal_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_consumption_meal_attendance_id_school_id_idx" ON "meal_consumption"("meal_attendance_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_consumption_id_school_id_key" ON "meal_consumption"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_consumption_child_id_menu_version_meal_id_key" ON "meal_consumption"("child_id", "menu_version_meal_id");

-- CreateIndex
CREATE INDEX "meal_consumption_revisions_school_id_idx" ON "meal_consumption_revisions"("school_id");

-- CreateIndex
CREATE INDEX "meal_consumption_revisions_created_by_id_idx" ON "meal_consumption_revisions"("created_by_id");

-- CreateIndex
CREATE INDEX "meal_consumption_revisions_meal_consumption_id_school_id_idx" ON "meal_consumption_revisions"("meal_consumption_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_consumption_revisions_id_school_id_key" ON "meal_consumption_revisions"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_consumption_revisions_meal_consumption_id_version_no_key" ON "meal_consumption_revisions"("meal_consumption_id", "version_no");

-- CreateIndex
CREATE UNIQUE INDEX "shopping_lists_idempotency_key_key" ON "shopping_lists"("idempotency_key");

-- CreateIndex
CREATE INDEX "shopping_lists_school_id_idx" ON "shopping_lists"("school_id");

-- CreateIndex
CREATE INDEX "shopping_lists_created_by_id_idx" ON "shopping_lists"("created_by_id");

-- CreateIndex
CREATE INDEX "shopping_lists_confirmed_by_id_school_id_idx" ON "shopping_lists"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE INDEX "shopping_lists_portion_calculation_id_school_id_idx" ON "shopping_lists"("portion_calculation_id", "school_id");

-- CreateIndex
CREATE INDEX "shopping_lists_previous_list_id_school_id_idx" ON "shopping_lists"("previous_list_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "shopping_lists_id_school_id_key" ON "shopping_lists"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "shopping_lists_school_id_code_key" ON "shopping_lists"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "shopping_lists_portion_calculation_id_version_no_key" ON "shopping_lists"("portion_calculation_id", "version_no");

-- CreateIndex
CREATE INDEX "shopping_list_items_school_id_idx" ON "shopping_list_items"("school_id");

-- CreateIndex
CREATE INDEX "shopping_list_items_shopping_list_id_school_id_idx" ON "shopping_list_items"("shopping_list_id", "school_id");

-- CreateIndex
CREATE INDEX "shopping_list_items_ingredient_version_id_idx" ON "shopping_list_items"("ingredient_version_id");

-- CreateIndex
CREATE INDEX "shopping_list_items_supplier_id_school_id_idx" ON "shopping_list_items"("supplier_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "shopping_list_items_id_school_id_key" ON "shopping_list_items"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "shopping_list_items_shopping_list_id_ingredient_version_id_key" ON "shopping_list_items"("shopping_list_id", "ingredient_version_id");

-- CreateIndex
CREATE INDEX "inventory_reservations_school_id_idx" ON "inventory_reservations"("school_id");

-- CreateIndex
CREATE INDEX "inventory_reservations_created_by_id_idx" ON "inventory_reservations"("created_by_id");

-- CreateIndex
CREATE INDEX "inventory_reservations_receipt_item_id_school_id_ingredient_idx" ON "inventory_reservations"("receipt_item_id", "school_id", "ingredient_id");

-- CreateIndex
CREATE INDEX "inventory_reservations_meal_count_version_id_school_id_idx" ON "inventory_reservations"("meal_count_version_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_reservations_id_school_id_key" ON "inventory_reservations"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_reservations_receipt_item_id_meal_count_version_i_key" ON "inventory_reservations"("receipt_item_id", "meal_count_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_returns_idempotency_key_key" ON "stock_returns"("idempotency_key");

-- CreateIndex
CREATE INDEX "stock_returns_school_id_idx" ON "stock_returns"("school_id");

-- CreateIndex
CREATE INDEX "stock_returns_created_by_id_idx" ON "stock_returns"("created_by_id");

-- CreateIndex
CREATE INDEX "stock_returns_confirmed_by_id_school_id_idx" ON "stock_returns"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE INDEX "stock_returns_original_issue_id_school_id_idx" ON "stock_returns"("original_issue_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_returns_id_school_id_key" ON "stock_returns"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_returns_school_id_code_key" ON "stock_returns"("school_id", "code");

-- CreateIndex
CREATE INDEX "stock_return_items_school_id_idx" ON "stock_return_items"("school_id");

-- CreateIndex
CREATE INDEX "stock_return_items_stock_return_id_school_id_idx" ON "stock_return_items"("stock_return_id", "school_id");

-- CreateIndex
CREATE INDEX "stock_return_items_source_issue_item_id_school_id_ingredien_idx" ON "stock_return_items"("source_issue_item_id", "school_id", "ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_return_items_id_school_id_key" ON "stock_return_items"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_return_items_stock_return_id_source_issue_item_id_key" ON "stock_return_items"("stock_return_id", "source_issue_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_adjustments_idempotency_key_key" ON "stock_adjustments"("idempotency_key");

-- CreateIndex
CREATE INDEX "stock_adjustments_school_id_idx" ON "stock_adjustments"("school_id");

-- CreateIndex
CREATE INDEX "stock_adjustments_created_by_id_idx" ON "stock_adjustments"("created_by_id");

-- CreateIndex
CREATE INDEX "stock_adjustments_confirmed_by_id_school_id_idx" ON "stock_adjustments"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_adjustments_id_school_id_key" ON "stock_adjustments"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_adjustments_school_id_code_key" ON "stock_adjustments"("school_id", "code");

-- CreateIndex
CREATE INDEX "stock_adjustment_items_school_id_idx" ON "stock_adjustment_items"("school_id");

-- CreateIndex
CREATE INDEX "stock_adjustment_items_stock_adjustment_id_school_id_idx" ON "stock_adjustment_items"("stock_adjustment_id", "school_id");

-- CreateIndex
CREATE INDEX "stock_adjustment_items_receipt_item_id_school_id_ingredient_idx" ON "stock_adjustment_items"("receipt_item_id", "school_id", "ingredient_id");

-- CreateIndex
CREATE INDEX "stock_adjustment_items_source_issue_item_id_school_id_ingre_idx" ON "stock_adjustment_items"("source_issue_item_id", "school_id", "ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_adjustment_items_id_school_id_key" ON "stock_adjustment_items"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_adjustment_items_stock_adjustment_id_receipt_item_id_key" ON "stock_adjustment_items"("stock_adjustment_id", "receipt_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "kitchen_production_idempotency_key_key" ON "kitchen_production"("idempotency_key");

-- CreateIndex
CREATE INDEX "kitchen_production_school_id_idx" ON "kitchen_production"("school_id");

-- CreateIndex
CREATE INDEX "kitchen_production_created_by_id_idx" ON "kitchen_production"("created_by_id");

-- CreateIndex
CREATE INDEX "kitchen_production_meal_count_version_id_school_id_idx" ON "kitchen_production"("meal_count_version_id", "school_id");

-- CreateIndex
CREATE INDEX "kitchen_production_completed_by_id_school_id_idx" ON "kitchen_production"("completed_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "kitchen_production_id_school_id_key" ON "kitchen_production"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "kitchen_production_meal_count_version_id_key" ON "kitchen_production"("meal_count_version_id");

-- CreateIndex
CREATE INDEX "kitchen_usage_school_id_idx" ON "kitchen_usage"("school_id");

-- CreateIndex
CREATE INDEX "kitchen_usage_created_by_id_idx" ON "kitchen_usage"("created_by_id");

-- CreateIndex
CREATE INDEX "kitchen_usage_kitchen_production_id_school_id_idx" ON "kitchen_usage"("kitchen_production_id", "school_id");

-- CreateIndex
CREATE INDEX "kitchen_usage_source_issue_item_id_school_id_ingredient_id_idx" ON "kitchen_usage"("source_issue_item_id", "school_id", "ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "kitchen_usage_id_school_id_key" ON "kitchen_usage"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "kitchen_usage_kitchen_production_id_source_issue_item_id_key" ON "kitchen_usage"("kitchen_production_id", "source_issue_item_id");

-- CreateIndex
CREATE INDEX "food_inspections_school_id_idx" ON "food_inspections"("school_id");

-- CreateIndex
CREATE INDEX "food_inspections_created_by_id_idx" ON "food_inspections"("created_by_id");

-- CreateIndex
CREATE INDEX "food_inspections_menu_version_meal_id_school_id_idx" ON "food_inspections"("menu_version_meal_id", "school_id");

-- CreateIndex
CREATE INDEX "food_inspections_receipt_item_id_school_id_idx" ON "food_inspections"("receipt_item_id", "school_id");

-- CreateIndex
CREATE INDEX "food_inspections_checked_by_id_school_id_idx" ON "food_inspections"("checked_by_id", "school_id");

-- CreateIndex
CREATE INDEX "food_inspections_responsible_id_school_id_idx" ON "food_inspections"("responsible_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "food_inspections_id_school_id_key" ON "food_inspections"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "food_inspections_school_id_code_key" ON "food_inspections"("school_id", "code");

-- CreateIndex
CREATE INDEX "food_samples_school_id_idx" ON "food_samples"("school_id");

-- CreateIndex
CREATE INDEX "food_samples_created_by_id_idx" ON "food_samples"("created_by_id");

-- CreateIndex
CREATE INDEX "food_samples_menu_version_meal_id_school_id_idx" ON "food_samples"("menu_version_meal_id", "school_id");

-- CreateIndex
CREATE INDEX "food_samples_dish_version_id_school_id_idx" ON "food_samples"("dish_version_id", "school_id");

-- CreateIndex
CREATE INDEX "food_samples_disposed_by_id_school_id_idx" ON "food_samples"("disposed_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "food_samples_id_school_id_key" ON "food_samples"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "food_samples_school_id_code_key" ON "food_samples"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_event_key_key" ON "notifications"("event_key");

-- CreateIndex
CREATE INDEX "notifications_school_id_idx" ON "notifications"("school_id");

-- CreateIndex
CREATE INDEX "notifications_created_by_id_idx" ON "notifications"("created_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_id_school_id_key" ON "notifications"("id", "school_id");

-- CreateIndex
CREATE INDEX "notification_recipients_school_id_idx" ON "notification_recipients"("school_id");

-- CreateIndex
CREATE INDEX "notification_recipients_notification_id_school_id_idx" ON "notification_recipients"("notification_id", "school_id");

-- CreateIndex
CREATE INDEX "notification_recipients_user_id_school_id_idx" ON "notification_recipients"("user_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_recipients_id_school_id_key" ON "notification_recipients"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_recipients_notification_id_user_id_key" ON "notification_recipients"("notification_id", "user_id");

-- CreateIndex
CREATE INDEX "idempotency_requests_user_id_idx" ON "idempotency_requests"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_requests_user_id_route_request_key_key" ON "idempotency_requests"("user_id", "route", "request_key");

-- CreateIndex
CREATE INDEX "classrooms_age_group_idx" ON "classrooms"("age_group");

-- CreateIndex
CREATE INDEX "guardian_children_verified_by_id_idx" ON "guardian_children"("verified_by_id");

-- CreateIndex
CREATE INDEX "child_allergens_confirmed_by_id_idx" ON "child_allergens"("confirmed_by_id");

-- CreateIndex
CREATE INDEX "nutrition_standards_age_group_effective_from_idx" ON "nutrition_standards"("age_group", "effective_from");

-- CreateIndex
CREATE INDEX "nutrition_standards_confirmed_by_id_idx" ON "nutrition_standards"("confirmed_by_id");

-- CreateIndex
CREATE INDEX "nutrition_standards_age_group_idx" ON "nutrition_standards"("age_group");

-- CreateIndex
CREATE INDEX "menus_age_group_idx" ON "menus"("age_group");

-- CreateIndex
CREATE UNIQUE INDEX "stock_receipts_idempotency_key_key" ON "stock_receipts"("idempotency_key");

-- CreateIndex
CREATE INDEX "stock_receipts_confirmed_by_id_school_id_idx" ON "stock_receipts"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_receipt_items_id_school_id_key" ON "stock_receipt_items"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_issues_idempotency_key_key" ON "stock_issues"("idempotency_key");

-- CreateIndex
CREATE INDEX "stock_issues_confirmed_by_id_school_id_idx" ON "stock_issues"("confirmed_by_id", "school_id");

-- CreateIndex
CREATE INDEX "stock_issues_meal_count_version_id_school_id_idx" ON "stock_issues"("meal_count_version_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_issue_items_id_school_id_ingredient_id_key" ON "stock_issue_items"("id", "school_id", "ingredient_id");

-- Dữ liệu cũ giữ nguyên; chỉ bổ sung cấu hình chưa xác nhận và các bản chụp có dấu kế thừa.
INSERT INTO age_groups(code, name) VALUES
 ('NURSERY', 'Nhà trẻ'), ('KINDERGARTEN_3_4', 'Mẫu giáo 3–4 tuổi'),
 ('KINDERGARTEN_4_5', 'Mẫu giáo 4–5 tuổi'), ('KINDERGARTEN_5_6', 'Mẫu giáo 5–6 tuổi');

UPDATE stock_receipts SET status='CONFIRMED', legacy_imported=true,
 confirmed_at=received_at, confirmed_by_id=received_by_id;
UPDATE stock_issues SET status='CONFIRMED', legacy_imported=true,
 confirmed_at=issued_at, confirmed_by_id=issued_by_id;

INSERT INTO ingredient_versions(id, ingredient_id, version_no, name, status,
 energy_kcal, protein_grams, fat_grams, carb_grams, fiber_grams, calcium_mg, iron_mg,
 edible_ratio, nutrition_source, assessed_at, allergen_knowledge, legacy_imported)
SELECT gen_random_uuid(), id, 1, name, 'RELEASED', energy_kcal, protein_grams, fat_grams,
 carb_grams, fiber_grams, calcium_mg, iron_mg, edible_ratio,
 nutrition_source, nutrition_updated_at, allergen_knowledge, true FROM ingredients;

INSERT INTO ingredient_version_allergens(id, ingredient_version_id, allergen_id, legacy_imported)
SELECT gen_random_uuid(), v.id, a.allergen_id, true FROM ingredient_allergens a
JOIN ingredient_versions v ON v.ingredient_id=a.ingredient_id AND v.version_no=1;

INSERT INTO dish_versions(id, school_id, dish_id, version_no, status, name,
 yield_grams, instructions, photo_url, suitable_meals, legacy_imported)
SELECT gen_random_uuid(), school_id, id, 1, 'RELEASED', name, yield_grams,
 instructions, photo_url, suitable_meals, true FROM dishes;

INSERT INTO dish_version_ingredients(id, school_id, dish_version_id, ingredient_id,
 ingredient_version_id, edible_grams, preparation_notes, legacy_imported)
SELECT gen_random_uuid(), d.school_id, d.id, di.ingredient_id, i.id,
 di.quantity_grams * i.edible_ratio,
 'Kế thừa lượng mua của mô hình cũ × hệ số phần ăn được; NULL nếu thiếu hệ số.', true
FROM dish_ingredients di JOIN dish_versions d ON d.dish_id=di.dish_id AND d.version_no=1
JOIN ingredient_versions i ON i.ingredient_id=di.ingredient_id AND i.version_no=1;

INSERT INTO menu_versions(id, school_id, menu_id, version_no, status, needs_review,
 created_by_id, created_at, approved_by_id, approved_at, change_reason, legacy_imported)
SELECT gen_random_uuid(), school_id, id, 1, status, true, created_by_id, created_at,
 approved_by_id, approved_at, 'Kế thừa lịch sử trước khi có đặc tả; chưa công bố và cần rà soát.', true
FROM menus;

INSERT INTO menu_version_meals(id, school_id, menu_version_id, meal_type, serving_at,
 legacy_menu_meal_id, legacy_imported)
SELECT gen_random_uuid(), m.school_id, v.id, m.meal_type, m.serving_at, m.id, true
FROM menu_meals m JOIN menu_versions v ON v.menu_id=m.menu_id AND v.version_no=1;

INSERT INTO menu_version_dishes(id, school_id, menu_version_meal_id, dish_version_id,
 portion_factor, legacy_imported)
SELECT gen_random_uuid(), md.school_id, vm.id, dv.id, md.portion_factor, true
FROM menu_dishes md JOIN menu_version_meals vm ON vm.legacy_menu_meal_id=md.menu_meal_id
JOIN dish_versions dv ON dv.dish_id=md.dish_id AND dv.version_no=1;

INSERT INTO menu_approvals(id, school_id, menu_version_id, action, reason, created_by_id,
 created_at, legacy_imported)
SELECT gen_random_uuid(), v.school_id, v.id, 'APPROVE',
 'Sự kiện kế thừa thông tin duyệt đã có, không phải lần xác nhận mới.',
 v.approved_by_id, v.approved_at, true FROM menu_versions v
WHERE v.approved_by_id IS NOT NULL AND v.approved_at IS NOT NULL;

-- Không suy điểm danh cả ngày thành có mặt mọi bữa. Chỉ chuyển khi đã có ghi nhận ăn cụ thể.
INSERT INTO meal_attendance(id, school_id, child_id, classroom_id, service_date, meal_type,
 status, change_reason, legacy_imported)
SELECT DISTINCT ON (r.child_id, m.service_date, mm.meal_type)
 gen_random_uuid(), r.school_id, r.child_id, e.classroom_id, m.service_date,
 mm.meal_type, 'PRESENT', 'Kế thừa bản ghi ăn cụ thể; không suy từ tổng trẻ hoặc điểm danh cả ngày.', true
FROM meal_records r JOIN menu_meals mm ON mm.id=r.menu_meal_id
JOIN menus m ON m.id=mm.menu_id
JOIN enrollments e ON e.child_id=r.child_id AND e.school_id=r.school_id
 AND e.starts_on <= m.service_date AND (e.ends_on IS NULL OR e.ends_on >= m.service_date)
ORDER BY r.child_id, m.service_date, mm.meal_type, e.starts_on DESC;

INSERT INTO attendance_revisions(id, school_id, meal_attendance_id, version_no, status,
 reason, legacy_imported)
SELECT gen_random_uuid(), school_id, id, 1, status, change_reason, true FROM meal_attendance;

INSERT INTO meal_consumption(id, school_id, child_id, menu_version_meal_id,
 meal_attendance_id, status, notes, legacy_imported)
SELECT gen_random_uuid(), r.school_id, r.child_id, vm.id, a.id,
 CASE WHEN r.consumed_percent=100 THEN 'FINISHED'::"EatingStatus"
      WHEN r.consumed_percent=0 THEN 'SKIPPED'::"EatingStatus"
      ELSE 'PARTIAL'::"EatingStatus" END,
 r.notes, true
FROM meal_records r JOIN menu_meals mm ON mm.id=r.menu_meal_id
JOIN menus m ON m.id=mm.menu_id
JOIN menu_version_meals vm ON vm.legacy_menu_meal_id=mm.id
JOIN meal_attendance a ON a.child_id=r.child_id AND a.service_date=m.service_date AND a.meal_type=mm.meal_type;

INSERT INTO meal_consumption_revisions(id, school_id, meal_consumption_id, version_no,
 status, notes, change_reason, legacy_imported)
SELECT gen_random_uuid(), school_id, id, 1, status, notes, 'Kế thừa dữ liệu có sẵn.', true FROM meal_consumption;

INSERT INTO school_policies(id, school_id, version_no, source, legacy_imported)
SELECT gen_random_uuid(), id, 1,
 'Chưa xác nhận giờ chốt, thời hạn lưu mẫu và biểu mẫu; cần nhà trường cấu hình.', true FROM schools;

-- AddForeignKey
ALTER TABLE "classrooms" ADD CONSTRAINT "classrooms_age_group_fkey" FOREIGN KEY ("age_group") REFERENCES "age_groups"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guardian_children" ADD CONSTRAINT "guardian_children_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_allergens" ADD CONSTRAINT "child_allergens_confirmed_by_id_fkey" FOREIGN KEY ("confirmed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrition_standards" ADD CONSTRAINT "nutrition_standards_confirmed_by_id_fkey" FOREIGN KEY ("confirmed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrition_standards" ADD CONSTRAINT "nutrition_standards_age_group_fkey" FOREIGN KEY ("age_group") REFERENCES "age_groups"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_age_group_fkey" FOREIGN KEY ("age_group") REFERENCES "age_groups"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_receipts" ADD CONSTRAINT "stock_receipts_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_issues" ADD CONSTRAINT "stock_issues_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_issues" ADD CONSTRAINT "stock_issues_meal_count_version_id_school_id_fkey" FOREIGN KEY ("meal_count_version_id", "school_id") REFERENCES "meal_count_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_policies" ADD CONSTRAINT "school_policies_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_policies" ADD CONSTRAINT "school_policies_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_policies" ADD CONSTRAINT "school_policies_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_diets" ADD CONSTRAINT "child_diets_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_diets" ADD CONSTRAINT "child_diets_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_diets" ADD CONSTRAINT "child_diets_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_diets" ADD CONSTRAINT "child_diets_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_versions" ADD CONSTRAINT "ingredient_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_versions" ADD CONSTRAINT "ingredient_versions_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_version_allergens" ADD CONSTRAINT "ingredient_version_allergens_ingredient_version_id_fkey" FOREIGN KEY ("ingredient_version_id") REFERENCES "ingredient_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_version_allergens" ADD CONSTRAINT "ingredient_version_allergens_allergen_id_fkey" FOREIGN KEY ("allergen_id") REFERENCES "allergens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_versions" ADD CONSTRAINT "dish_versions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_versions" ADD CONSTRAINT "dish_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_versions" ADD CONSTRAINT "dish_versions_dish_id_school_id_fkey" FOREIGN KEY ("dish_id", "school_id") REFERENCES "dishes"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_version_ingredients" ADD CONSTRAINT "dish_version_ingredients_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_version_ingredients" ADD CONSTRAINT "dish_version_ingredients_dish_version_id_school_id_fkey" FOREIGN KEY ("dish_version_id", "school_id") REFERENCES "dish_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_version_ingredients" ADD CONSTRAINT "dish_version_ingredients_ingredient_version_id_ingredient__fkey" FOREIGN KEY ("ingredient_version_id", "ingredient_id") REFERENCES "ingredient_versions"("id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_versions" ADD CONSTRAINT "menu_versions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_versions" ADD CONSTRAINT "menu_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_versions" ADD CONSTRAINT "menu_versions_menu_id_school_id_fkey" FOREIGN KEY ("menu_id", "school_id") REFERENCES "menus"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_versions" ADD CONSTRAINT "menu_versions_approved_by_id_school_id_fkey" FOREIGN KEY ("approved_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_versions" ADD CONSTRAINT "menu_versions_published_by_id_school_id_fkey" FOREIGN KEY ("published_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_version_meals" ADD CONSTRAINT "menu_version_meals_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_version_meals" ADD CONSTRAINT "menu_version_meals_menu_version_id_school_id_fkey" FOREIGN KEY ("menu_version_id", "school_id") REFERENCES "menu_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_version_meals" ADD CONSTRAINT "menu_version_meals_legacy_menu_meal_id_school_id_fkey" FOREIGN KEY ("legacy_menu_meal_id", "school_id") REFERENCES "menu_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_version_dishes" ADD CONSTRAINT "menu_version_dishes_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_version_dishes" ADD CONSTRAINT "menu_version_dishes_menu_version_meal_id_school_id_fkey" FOREIGN KEY ("menu_version_meal_id", "school_id") REFERENCES "menu_version_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_version_dishes" ADD CONSTRAINT "menu_version_dishes_dish_version_id_school_id_fkey" FOREIGN KEY ("dish_version_id", "school_id") REFERENCES "dish_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_approvals" ADD CONSTRAINT "menu_approvals_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_approvals" ADD CONSTRAINT "menu_approvals_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_approvals" ADD CONSTRAINT "menu_approvals_menu_version_id_school_id_fkey" FOREIGN KEY ("menu_version_id", "school_id") REFERENCES "menu_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_meal_assignments" ADD CONSTRAINT "special_meal_assignments_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_meal_assignments" ADD CONSTRAINT "special_meal_assignments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_meal_assignments" ADD CONSTRAINT "special_meal_assignments_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_meal_assignments" ADD CONSTRAINT "special_meal_assignments_menu_version_meal_id_school_id_fkey" FOREIGN KEY ("menu_version_meal_id", "school_id") REFERENCES "menu_version_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_meal_assignments" ADD CONSTRAINT "special_meal_assignments_replacement_dish_version_id_schoo_fkey" FOREIGN KEY ("replacement_dish_version_id", "school_id") REFERENCES "dish_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_meal_assignments" ADD CONSTRAINT "special_meal_assignments_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_attendance" ADD CONSTRAINT "meal_attendance_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_attendance" ADD CONSTRAINT "meal_attendance_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_attendance" ADD CONSTRAINT "meal_attendance_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_attendance" ADD CONSTRAINT "meal_attendance_classroom_id_school_id_fkey" FOREIGN KEY ("classroom_id", "school_id") REFERENCES "classrooms"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_revisions" ADD CONSTRAINT "attendance_revisions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_revisions" ADD CONSTRAINT "attendance_revisions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_revisions" ADD CONSTRAINT "attendance_revisions_meal_attendance_id_school_id_fkey" FOREIGN KEY ("meal_attendance_id", "school_id") REFERENCES "meal_attendance"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absence_requests" ADD CONSTRAINT "absence_requests_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absence_requests" ADD CONSTRAINT "absence_requests_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absence_requests" ADD CONSTRAINT "absence_requests_guardian_id_child_id_school_id_fkey" FOREIGN KEY ("guardian_id", "child_id", "school_id") REFERENCES "guardian_children"("guardian_id", "child_id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absence_requests" ADD CONSTRAINT "absence_requests_handled_by_id_school_id_fkey" FOREIGN KEY ("handled_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_counts" ADD CONSTRAINT "meal_counts_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_counts" ADD CONSTRAINT "meal_counts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_counts" ADD CONSTRAINT "meal_counts_classroom_id_school_id_fkey" FOREIGN KEY ("classroom_id", "school_id") REFERENCES "classrooms"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_versions" ADD CONSTRAINT "meal_count_versions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_versions" ADD CONSTRAINT "meal_count_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_versions" ADD CONSTRAINT "meal_count_versions_meal_count_id_school_id_fkey" FOREIGN KEY ("meal_count_id", "school_id") REFERENCES "meal_counts"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_versions" ADD CONSTRAINT "meal_count_versions_menu_version_meal_id_school_id_fkey" FOREIGN KEY ("menu_version_meal_id", "school_id") REFERENCES "menu_version_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_versions" ADD CONSTRAINT "meal_count_versions_locked_by_id_school_id_fkey" FOREIGN KEY ("locked_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_versions" ADD CONSTRAINT "meal_count_versions_kitchen_acknowledged_by_id_school_id_fkey" FOREIGN KEY ("kitchen_acknowledged_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_items" ADD CONSTRAINT "meal_count_items_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_items" ADD CONSTRAINT "meal_count_items_meal_count_version_id_school_id_fkey" FOREIGN KEY ("meal_count_version_id", "school_id") REFERENCES "meal_count_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_items" ADD CONSTRAINT "meal_count_items_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_count_items" ADD CONSTRAINT "meal_count_items_special_meal_assignment_id_school_id_fkey" FOREIGN KEY ("special_meal_assignment_id", "school_id") REFERENCES "special_meal_assignments"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_calculations" ADD CONSTRAINT "portion_calculations_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_calculations" ADD CONSTRAINT "portion_calculations_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_calculations" ADD CONSTRAINT "portion_calculations_meal_count_version_id_school_id_menu__fkey" FOREIGN KEY ("meal_count_version_id", "school_id", "menu_version_meal_id") REFERENCES "meal_count_versions"("id", "school_id", "menu_version_meal_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_calculation_items" ADD CONSTRAINT "portion_calculation_items_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_calculation_items" ADD CONSTRAINT "portion_calculation_items_portion_calculation_id_school_id_fkey" FOREIGN KEY ("portion_calculation_id", "school_id") REFERENCES "portion_calculations"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_calculation_items" ADD CONSTRAINT "portion_calculation_items_ingredient_version_id_fkey" FOREIGN KEY ("ingredient_version_id") REFERENCES "ingredient_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_calculation_items" ADD CONSTRAINT "portion_calculation_items_special_meal_assignment_id_schoo_fkey" FOREIGN KEY ("special_meal_assignment_id", "school_id") REFERENCES "special_meal_assignments"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption" ADD CONSTRAINT "meal_consumption_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption" ADD CONSTRAINT "meal_consumption_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption" ADD CONSTRAINT "meal_consumption_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption" ADD CONSTRAINT "meal_consumption_menu_version_meal_id_school_id_fkey" FOREIGN KEY ("menu_version_meal_id", "school_id") REFERENCES "menu_version_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption" ADD CONSTRAINT "meal_consumption_meal_attendance_id_school_id_fkey" FOREIGN KEY ("meal_attendance_id", "school_id") REFERENCES "meal_attendance"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption_revisions" ADD CONSTRAINT "meal_consumption_revisions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption_revisions" ADD CONSTRAINT "meal_consumption_revisions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_consumption_revisions" ADD CONSTRAINT "meal_consumption_revisions_meal_consumption_id_school_id_fkey" FOREIGN KEY ("meal_consumption_id", "school_id") REFERENCES "meal_consumption"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_portion_calculation_id_school_id_fkey" FOREIGN KEY ("portion_calculation_id", "school_id") REFERENCES "portion_calculations"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_previous_list_id_school_id_fkey" FOREIGN KEY ("previous_list_id", "school_id") REFERENCES "shopping_lists"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_list_items" ADD CONSTRAINT "shopping_list_items_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_list_items" ADD CONSTRAINT "shopping_list_items_shopping_list_id_school_id_fkey" FOREIGN KEY ("shopping_list_id", "school_id") REFERENCES "shopping_lists"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_list_items" ADD CONSTRAINT "shopping_list_items_ingredient_version_id_fkey" FOREIGN KEY ("ingredient_version_id") REFERENCES "ingredient_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_list_items" ADD CONSTRAINT "shopping_list_items_supplier_id_school_id_fkey" FOREIGN KEY ("supplier_id", "school_id") REFERENCES "suppliers"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_reservations" ADD CONSTRAINT "inventory_reservations_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_reservations" ADD CONSTRAINT "inventory_reservations_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_reservations" ADD CONSTRAINT "inventory_reservations_receipt_item_id_school_id_ingredien_fkey" FOREIGN KEY ("receipt_item_id", "school_id", "ingredient_id") REFERENCES "stock_receipt_items"("id", "school_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_reservations" ADD CONSTRAINT "inventory_reservations_meal_count_version_id_school_id_fkey" FOREIGN KEY ("meal_count_version_id", "school_id") REFERENCES "meal_count_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_returns" ADD CONSTRAINT "stock_returns_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_returns" ADD CONSTRAINT "stock_returns_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_returns" ADD CONSTRAINT "stock_returns_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_returns" ADD CONSTRAINT "stock_returns_original_issue_id_school_id_fkey" FOREIGN KEY ("original_issue_id", "school_id") REFERENCES "stock_issues"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_return_items" ADD CONSTRAINT "stock_return_items_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_return_items" ADD CONSTRAINT "stock_return_items_stock_return_id_school_id_fkey" FOREIGN KEY ("stock_return_id", "school_id") REFERENCES "stock_returns"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_return_items" ADD CONSTRAINT "stock_return_items_source_issue_item_id_school_id_ingredie_fkey" FOREIGN KEY ("source_issue_item_id", "school_id", "ingredient_id") REFERENCES "stock_issue_items"("id", "school_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_confirmed_by_id_school_id_fkey" FOREIGN KEY ("confirmed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_stock_adjustment_id_school_id_fkey" FOREIGN KEY ("stock_adjustment_id", "school_id") REFERENCES "stock_adjustments"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_receipt_item_id_school_id_ingredien_fkey" FOREIGN KEY ("receipt_item_id", "school_id", "ingredient_id") REFERENCES "stock_receipt_items"("id", "school_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_source_issue_item_id_school_id_ingr_fkey" FOREIGN KEY ("source_issue_item_id", "school_id", "ingredient_id") REFERENCES "stock_issue_items"("id", "school_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_production" ADD CONSTRAINT "kitchen_production_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_production" ADD CONSTRAINT "kitchen_production_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_production" ADD CONSTRAINT "kitchen_production_meal_count_version_id_school_id_fkey" FOREIGN KEY ("meal_count_version_id", "school_id") REFERENCES "meal_count_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_production" ADD CONSTRAINT "kitchen_production_completed_by_id_school_id_fkey" FOREIGN KEY ("completed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_usage" ADD CONSTRAINT "kitchen_usage_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_usage" ADD CONSTRAINT "kitchen_usage_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_usage" ADD CONSTRAINT "kitchen_usage_kitchen_production_id_school_id_fkey" FOREIGN KEY ("kitchen_production_id", "school_id") REFERENCES "kitchen_production"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_usage" ADD CONSTRAINT "kitchen_usage_source_issue_item_id_school_id_ingredient_id_fkey" FOREIGN KEY ("source_issue_item_id", "school_id", "ingredient_id") REFERENCES "stock_issue_items"("id", "school_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_inspections" ADD CONSTRAINT "food_inspections_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_inspections" ADD CONSTRAINT "food_inspections_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_inspections" ADD CONSTRAINT "food_inspections_menu_version_meal_id_school_id_fkey" FOREIGN KEY ("menu_version_meal_id", "school_id") REFERENCES "menu_version_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_inspections" ADD CONSTRAINT "food_inspections_receipt_item_id_school_id_fkey" FOREIGN KEY ("receipt_item_id", "school_id") REFERENCES "stock_receipt_items"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_inspections" ADD CONSTRAINT "food_inspections_checked_by_id_school_id_fkey" FOREIGN KEY ("checked_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_inspections" ADD CONSTRAINT "food_inspections_responsible_id_school_id_fkey" FOREIGN KEY ("responsible_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_samples" ADD CONSTRAINT "food_samples_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_samples" ADD CONSTRAINT "food_samples_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_samples" ADD CONSTRAINT "food_samples_menu_version_meal_id_school_id_fkey" FOREIGN KEY ("menu_version_meal_id", "school_id") REFERENCES "menu_version_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_samples" ADD CONSTRAINT "food_samples_dish_version_id_school_id_fkey" FOREIGN KEY ("dish_version_id", "school_id") REFERENCES "dish_versions"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_samples" ADD CONSTRAINT "food_samples_disposed_by_id_school_id_fkey" FOREIGN KEY ("disposed_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_notification_id_school_id_fkey" FOREIGN KEY ("notification_id", "school_id") REFERENCES "notifications"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_user_id_school_id_fkey" FOREIGN KEY ("user_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_requests" ADD CONSTRAINT "idempotency_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
