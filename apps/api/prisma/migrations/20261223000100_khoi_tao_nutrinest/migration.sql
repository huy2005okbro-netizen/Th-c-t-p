-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "RoleCode" AS ENUM ('SYSTEM_ADMIN', 'SCHOOL_ADMIN', 'NUTRITIONIST', 'KITCHEN_STAFF', 'TEACHER', 'PARENT');

-- CreateEnum
CREATE TYPE "AgeGroup" AS ENUM ('NURSERY', 'KINDERGARTEN_3_4', 'KINDERGARTEN_4_5', 'KINDERGARTEN_5_6');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateEnum
CREATE TYPE "MenuStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('BREAKFAST', 'LUNCH', 'AFTERNOON_SNACK', 'DINNER');

-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'EXCUSED');

-- CreateEnum
CREATE TYPE "AllergySeverity" AS ENUM ('MILD', 'MODERATE', 'SEVERE');

-- CreateTable
CREATE TABLE "roles" (
    "code" "RoleCode" NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "schools" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "address" VARCHAR(500),
    "phone" VARCHAR(30),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "schools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "school_id" UUID,
    "email" VARCHAR(254) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(30),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" UUID NOT NULL,
    "role_code" "RoleCode" NOT NULL,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_code")
);

-- CreateTable
CREATE TABLE "academic_years" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" VARCHAR(30) NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,

    CONSTRAINT "academic_years_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classrooms" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "age_group" "AgeGroup" NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 30,

    CONSTRAINT "classrooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classroom_teachers" (
    "classroom_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "is_lead" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "classroom_teachers_pkey" PRIMARY KEY ("classroom_id","teacher_id")
);

-- CreateTable
CREATE TABLE "children" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "date_of_birth" DATE NOT NULL,
    "gender" "Gender" NOT NULL,
    "medical_notes" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "children_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollments" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE,

    CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guardian_children" (
    "guardian_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "relationship" VARCHAR(50) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "guardian_children_pkey" PRIMARY KEY ("guardian_id","child_id")
);

-- CreateTable
CREATE TABLE "allergens" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,

    CONSTRAINT "allergens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "child_allergens" (
    "child_id" UUID NOT NULL,
    "allergen_id" UUID NOT NULL,
    "severity" "AllergySeverity" NOT NULL,
    "notes" TEXT,

    CONSTRAINT "child_allergens_pkey" PRIMARY KEY ("child_id","allergen_id")
);

-- CreateTable
CREATE TABLE "ingredients" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "energy_kcal" DECIMAL(10,2) NOT NULL,
    "protein_grams" DECIMAL(10,3) NOT NULL,
    "fat_grams" DECIMAL(10,3) NOT NULL,
    "carb_grams" DECIMAL(10,3) NOT NULL,
    "fiber_grams" DECIMAL(10,3) NOT NULL DEFAULT 0,
    "calcium_mg" DECIMAL(10,3) NOT NULL DEFAULT 0,
    "iron_mg" DECIMAL(10,3) NOT NULL DEFAULT 0,
    "edible_ratio" DECIMAL(5,4) NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ingredients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredient_allergens" (
    "ingredient_id" UUID NOT NULL,
    "allergen_id" UUID NOT NULL,

    CONSTRAINT "ingredient_allergens_pkey" PRIMARY KEY ("ingredient_id","allergen_id")
);

-- CreateTable
CREATE TABLE "dishes" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "yield_grams" DECIMAL(12,3) NOT NULL,
    "instructions" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "dishes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dish_ingredients" (
    "dish_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "quantity_grams" DECIMAL(12,3) NOT NULL,

    CONSTRAINT "dish_ingredients_pkey" PRIMARY KEY ("dish_id","ingredient_id")
);

-- CreateTable
CREATE TABLE "nutrition_standards" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "age_group" "AgeGroup" NOT NULL,
    "effective_from" DATE NOT NULL,
    "energy_min_kcal" DECIMAL(10,2) NOT NULL,
    "energy_max_kcal" DECIMAL(10,2) NOT NULL,
    "protein_min_grams" DECIMAL(10,3) NOT NULL,
    "fat_min_grams" DECIMAL(10,3) NOT NULL,
    "carb_min_grams" DECIMAL(10,3) NOT NULL,
    "source" VARCHAR(500) NOT NULL,

    CONSTRAINT "nutrition_standards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menus" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "service_date" DATE NOT NULL,
    "age_group" "AgeGroup" NOT NULL,
    "status" "MenuStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by_id" UUID NOT NULL,
    "approved_by_id" UUID,
    "approved_at" TIMESTAMPTZ(3),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "menus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_meals" (
    "id" UUID NOT NULL,
    "menu_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "meal_type" "MealType" NOT NULL,
    "serving_at" VARCHAR(5),

    CONSTRAINT "menu_meals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_dishes" (
    "menu_meal_id" UUID NOT NULL,
    "dish_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "portion_factor" DECIMAL(8,3) NOT NULL DEFAULT 1,

    CONSTRAINT "menu_dishes_pkey" PRIMARY KEY ("menu_meal_id","dish_id")
);

-- CreateTable
CREATE TABLE "menu_classrooms" (
    "menu_id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "age_group" "AgeGroup" NOT NULL,

    CONSTRAINT "menu_classrooms_pkey" PRIMARY KEY ("menu_id","classroom_id")
);

-- CreateTable
CREATE TABLE "attendance" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "attendance_date" DATE NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "notes" TEXT,

    CONSTRAINT "attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_records" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "menu_meal_id" UUID NOT NULL,
    "consumed_percent" DECIMAL(5,2) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "meal_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "growth_records" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "measured_by_id" UUID NOT NULL,
    "measured_on" DATE NOT NULL,
    "weight_kg" DECIMAL(6,2) NOT NULL,
    "height_cm" DECIMAL(6,2) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "growth_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "contact_name" VARCHAR(100),
    "phone" VARCHAR(30),
    "address" VARCHAR(500),
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_receipts" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "supplier_id" UUID NOT NULL,
    "received_by_id" UUID NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "stock_receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_receipt_items" (
    "id" UUID NOT NULL,
    "stock_receipt_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "batch_code" VARCHAR(50) NOT NULL,
    "quantity_grams" DECIMAL(14,3) NOT NULL,
    "unit_price_per_kg" DECIMAL(14,2) NOT NULL,
    "expires_on" DATE NOT NULL,

    CONSTRAINT "stock_receipt_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_issues" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "issued_by_id" UUID NOT NULL,
    "menu_id" UUID,
    "issued_at" TIMESTAMPTZ(3) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "stock_issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_issue_items" (
    "id" UUID NOT NULL,
    "stock_issue_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "receipt_item_id" UUID NOT NULL,
    "quantity_grams" DECIMAL(14,3) NOT NULL,

    CONSTRAINT "stock_issue_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "guardian_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "menu_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "school_id" UUID,
    "actor_id" UUID,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" UUID,
    "details" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "schools_code_key" ON "schools"("code");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_school_id_is_active_idx" ON "users"("school_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "users_id_school_id_key" ON "users"("id", "school_id");

-- CreateIndex
CREATE INDEX "user_roles_role_code_idx" ON "user_roles"("role_code");

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_school_id_name_key" ON "academic_years"("school_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_id_school_id_key" ON "academic_years"("id", "school_id");

-- CreateIndex
CREATE INDEX "classrooms_academic_year_id_school_id_idx" ON "classrooms"("academic_year_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "classrooms_school_id_academic_year_id_code_key" ON "classrooms"("school_id", "academic_year_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "classrooms_id_school_id_key" ON "classrooms"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "classrooms_id_school_id_age_group_key" ON "classrooms"("id", "school_id", "age_group");

-- CreateIndex
CREATE INDEX "classroom_teachers_teacher_id_school_id_idx" ON "classroom_teachers"("teacher_id", "school_id");

-- CreateIndex
CREATE INDEX "children_school_id_is_active_idx" ON "children"("school_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "children_school_id_code_key" ON "children"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "children_id_school_id_key" ON "children"("id", "school_id");

-- CreateIndex
CREATE INDEX "enrollments_classroom_id_school_id_idx" ON "enrollments"("classroom_id", "school_id");

-- CreateIndex
CREATE INDEX "enrollments_child_id_school_id_idx" ON "enrollments"("child_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "enrollments_child_id_classroom_id_starts_on_key" ON "enrollments"("child_id", "classroom_id", "starts_on");

-- CreateIndex
CREATE INDEX "guardian_children_child_id_school_id_idx" ON "guardian_children"("child_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "guardian_children_guardian_id_child_id_school_id_key" ON "guardian_children"("guardian_id", "child_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "allergens_code_key" ON "allergens"("code");

-- CreateIndex
CREATE INDEX "child_allergens_allergen_id_idx" ON "child_allergens"("allergen_id");

-- CreateIndex
CREATE UNIQUE INDEX "ingredients_code_key" ON "ingredients"("code");

-- CreateIndex
CREATE INDEX "ingredient_allergens_allergen_id_idx" ON "ingredient_allergens"("allergen_id");

-- CreateIndex
CREATE UNIQUE INDEX "dishes_school_id_code_key" ON "dishes"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "dishes_id_school_id_key" ON "dishes"("id", "school_id");

-- CreateIndex
CREATE INDEX "dish_ingredients_ingredient_id_idx" ON "dish_ingredients"("ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "nutrition_standards_code_key" ON "nutrition_standards"("code");

-- CreateIndex
CREATE UNIQUE INDEX "nutrition_standards_age_group_effective_from_key" ON "nutrition_standards"("age_group", "effective_from");

-- CreateIndex
CREATE INDEX "menus_created_by_id_school_id_idx" ON "menus"("created_by_id", "school_id");

-- CreateIndex
CREATE INDEX "menus_approved_by_id_school_id_idx" ON "menus"("approved_by_id", "school_id");

-- CreateIndex
CREATE INDEX "menus_school_id_status_service_date_idx" ON "menus"("school_id", "status", "service_date");

-- CreateIndex
CREATE UNIQUE INDEX "menus_school_id_service_date_age_group_key" ON "menus"("school_id", "service_date", "age_group");

-- CreateIndex
CREATE UNIQUE INDEX "menus_id_school_id_key" ON "menus"("id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "menus_id_school_id_age_group_key" ON "menus"("id", "school_id", "age_group");

-- CreateIndex
CREATE UNIQUE INDEX "menu_meals_menu_id_meal_type_key" ON "menu_meals"("menu_id", "meal_type");

-- CreateIndex
CREATE UNIQUE INDEX "menu_meals_id_school_id_key" ON "menu_meals"("id", "school_id");

-- CreateIndex
CREATE INDEX "menu_dishes_dish_id_school_id_idx" ON "menu_dishes"("dish_id", "school_id");

-- CreateIndex
CREATE INDEX "menu_classrooms_classroom_id_school_id_age_group_idx" ON "menu_classrooms"("classroom_id", "school_id", "age_group");

-- CreateIndex
CREATE INDEX "attendance_classroom_id_attendance_date_idx" ON "attendance"("classroom_id", "attendance_date");

-- CreateIndex
CREATE INDEX "attendance_child_id_school_id_idx" ON "attendance"("child_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_child_id_attendance_date_key" ON "attendance"("child_id", "attendance_date");

-- CreateIndex
CREATE INDEX "meal_records_menu_meal_id_school_id_idx" ON "meal_records"("menu_meal_id", "school_id");

-- CreateIndex
CREATE INDEX "meal_records_child_id_school_id_idx" ON "meal_records"("child_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_records_child_id_menu_meal_id_key" ON "meal_records"("child_id", "menu_meal_id");

-- CreateIndex
CREATE INDEX "growth_records_measured_by_id_school_id_idx" ON "growth_records"("measured_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "growth_records_child_id_measured_on_key" ON "growth_records"("child_id", "measured_on");

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_school_id_code_key" ON "suppliers"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_id_school_id_key" ON "suppliers"("id", "school_id");

-- CreateIndex
CREATE INDEX "stock_receipts_supplier_id_school_id_idx" ON "stock_receipts"("supplier_id", "school_id");

-- CreateIndex
CREATE INDEX "stock_receipts_received_by_id_school_id_idx" ON "stock_receipts"("received_by_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_receipts_school_id_code_key" ON "stock_receipts"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "stock_receipts_id_school_id_key" ON "stock_receipts"("id", "school_id");

-- CreateIndex
CREATE INDEX "stock_receipt_items_ingredient_id_expires_on_idx" ON "stock_receipt_items"("ingredient_id", "expires_on");

-- CreateIndex
CREATE UNIQUE INDEX "stock_receipt_items_stock_receipt_id_ingredient_id_batch_co_key" ON "stock_receipt_items"("stock_receipt_id", "ingredient_id", "batch_code");

-- CreateIndex
CREATE UNIQUE INDEX "stock_receipt_items_id_school_id_ingredient_id_key" ON "stock_receipt_items"("id", "school_id", "ingredient_id");

-- CreateIndex
CREATE INDEX "stock_issues_issued_by_id_school_id_idx" ON "stock_issues"("issued_by_id", "school_id");

-- CreateIndex
CREATE INDEX "stock_issues_menu_id_school_id_idx" ON "stock_issues"("menu_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_issues_school_id_code_key" ON "stock_issues"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "stock_issues_id_school_id_key" ON "stock_issues"("id", "school_id");

-- CreateIndex
CREATE INDEX "stock_issue_items_receipt_item_id_school_id_ingredient_id_idx" ON "stock_issue_items"("receipt_item_id", "school_id", "ingredient_id");

-- CreateIndex
CREATE INDEX "stock_issue_items_ingredient_id_idx" ON "stock_issue_items"("ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_issue_items_stock_issue_id_receipt_item_id_key" ON "stock_issue_items"("stock_issue_id", "receipt_item_id");

-- CreateIndex
CREATE INDEX "feedback_menu_id_school_id_idx" ON "feedback"("menu_id", "school_id");

-- CreateIndex
CREATE UNIQUE INDEX "feedback_guardian_id_child_id_menu_id_key" ON "feedback"("guardian_id", "child_id", "menu_id");

-- CreateIndex
CREATE INDEX "audit_logs_school_id_created_at_idx" ON "audit_logs"("school_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs"("actor_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_code_fkey" FOREIGN KEY ("role_code") REFERENCES "roles"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_years" ADD CONSTRAINT "academic_years_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classrooms" ADD CONSTRAINT "classrooms_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classrooms" ADD CONSTRAINT "classrooms_academic_year_id_school_id_fkey" FOREIGN KEY ("academic_year_id", "school_id") REFERENCES "academic_years"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classroom_teachers" ADD CONSTRAINT "classroom_teachers_classroom_id_school_id_fkey" FOREIGN KEY ("classroom_id", "school_id") REFERENCES "classrooms"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classroom_teachers" ADD CONSTRAINT "classroom_teachers_teacher_id_school_id_fkey" FOREIGN KEY ("teacher_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "children" ADD CONSTRAINT "children_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_classroom_id_school_id_fkey" FOREIGN KEY ("classroom_id", "school_id") REFERENCES "classrooms"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guardian_children" ADD CONSTRAINT "guardian_children_guardian_id_school_id_fkey" FOREIGN KEY ("guardian_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guardian_children" ADD CONSTRAINT "guardian_children_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_allergens" ADD CONSTRAINT "child_allergens_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "children"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_allergens" ADD CONSTRAINT "child_allergens_allergen_id_fkey" FOREIGN KEY ("allergen_id") REFERENCES "allergens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_allergens" ADD CONSTRAINT "ingredient_allergens_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_allergens" ADD CONSTRAINT "ingredient_allergens_allergen_id_fkey" FOREIGN KEY ("allergen_id") REFERENCES "allergens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dishes" ADD CONSTRAINT "dishes_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_ingredients" ADD CONSTRAINT "dish_ingredients_dish_id_fkey" FOREIGN KEY ("dish_id") REFERENCES "dishes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dish_ingredients" ADD CONSTRAINT "dish_ingredients_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_created_by_id_school_id_fkey" FOREIGN KEY ("created_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_approved_by_id_school_id_fkey" FOREIGN KEY ("approved_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_meals" ADD CONSTRAINT "menu_meals_menu_id_school_id_fkey" FOREIGN KEY ("menu_id", "school_id") REFERENCES "menus"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_dishes" ADD CONSTRAINT "menu_dishes_menu_meal_id_school_id_fkey" FOREIGN KEY ("menu_meal_id", "school_id") REFERENCES "menu_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_dishes" ADD CONSTRAINT "menu_dishes_dish_id_school_id_fkey" FOREIGN KEY ("dish_id", "school_id") REFERENCES "dishes"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_classrooms" ADD CONSTRAINT "menu_classrooms_menu_id_school_id_age_group_fkey" FOREIGN KEY ("menu_id", "school_id", "age_group") REFERENCES "menus"("id", "school_id", "age_group") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_classrooms" ADD CONSTRAINT "menu_classrooms_classroom_id_school_id_age_group_fkey" FOREIGN KEY ("classroom_id", "school_id", "age_group") REFERENCES "classrooms"("id", "school_id", "age_group") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_classroom_id_school_id_fkey" FOREIGN KEY ("classroom_id", "school_id") REFERENCES "classrooms"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_records" ADD CONSTRAINT "meal_records_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_records" ADD CONSTRAINT "meal_records_menu_meal_id_school_id_fkey" FOREIGN KEY ("menu_meal_id", "school_id") REFERENCES "menu_meals"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "growth_records" ADD CONSTRAINT "growth_records_child_id_school_id_fkey" FOREIGN KEY ("child_id", "school_id") REFERENCES "children"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "growth_records" ADD CONSTRAINT "growth_records_measured_by_id_school_id_fkey" FOREIGN KEY ("measured_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_receipts" ADD CONSTRAINT "stock_receipts_supplier_id_school_id_fkey" FOREIGN KEY ("supplier_id", "school_id") REFERENCES "suppliers"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_receipts" ADD CONSTRAINT "stock_receipts_received_by_id_school_id_fkey" FOREIGN KEY ("received_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_receipt_items" ADD CONSTRAINT "stock_receipt_items_stock_receipt_id_school_id_fkey" FOREIGN KEY ("stock_receipt_id", "school_id") REFERENCES "stock_receipts"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_receipt_items" ADD CONSTRAINT "stock_receipt_items_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_issues" ADD CONSTRAINT "stock_issues_issued_by_id_school_id_fkey" FOREIGN KEY ("issued_by_id", "school_id") REFERENCES "users"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_issues" ADD CONSTRAINT "stock_issues_menu_id_school_id_fkey" FOREIGN KEY ("menu_id", "school_id") REFERENCES "menus"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_issue_items" ADD CONSTRAINT "stock_issue_items_stock_issue_id_school_id_fkey" FOREIGN KEY ("stock_issue_id", "school_id") REFERENCES "stock_issues"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_issue_items" ADD CONSTRAINT "stock_issue_items_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_issue_items" ADD CONSTRAINT "stock_issue_items_receipt_item_id_school_id_ingredient_id_fkey" FOREIGN KEY ("receipt_item_id", "school_id", "ingredient_id") REFERENCES "stock_receipt_items"("id", "school_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_guardian_id_child_id_school_id_fkey" FOREIGN KEY ("guardian_id", "child_id", "school_id") REFERENCES "guardian_children"("guardian_id", "child_id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_menu_id_school_id_fkey" FOREIGN KEY ("menu_id", "school_id") REFERENCES "menus"("id", "school_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
