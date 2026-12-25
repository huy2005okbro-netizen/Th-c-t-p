# Từ điển cột cơ sở dữ liệu NutriNest

Tệp được tạo bằng `npm run db:erd` từ `apps/api/prisma/schema.prisma`. PK: khóa chính; FK: khóa ngoại; UK: thuộc ràng buộc duy nhất. Các nhóm cột của khóa ghép được ghi rõ trong schema và migration.

## roles (Role)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `code` | RoleCode | Không | PK |
| `name` | String / VarChar(100) | Không | — |
| `description` | String / VarChar(500) | Không | — |

## schools (School)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(200) | Không | — |
| `address` | String? / VarChar(500) | Có | — |
| `phone` | String? / VarChar(30) | Có | — |
| `is_active` | Boolean | Không | — |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `updated_at` | DateTime / Timestamptz(3) | Không | — |

## users (User)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String? / Uuid | Có | FK, UK |
| `email` | String / VarChar(254) | Không | UK |
| `username` | String? / VarChar(64) | Có | UK |
| `full_name` | String / VarChar(150) | Không | — |
| `password_hash` | String / VarChar(255) | Không | — |
| `phone` | String? / VarChar(30) | Có | — |
| `is_active` | Boolean | Không | — |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `updated_at` | DateTime / Timestamptz(3) | Không | — |
| `verified_at` | DateTime? / Timestamptz(3) | Có | — |
| `deactivated_at` | DateTime? / Timestamptz(3) | Có | — |

## user_roles (UserRole)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `user_id` | String / Uuid | Không | PK, FK |
| `role_code` | RoleCode | Không | PK, FK |

## academic_years (AcademicYear)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `name` | String / VarChar(30) | Không | UK |
| `starts_on` | DateTime / Date | Không | — |
| `ends_on` | DateTime / Date | Không | — |

## classrooms (Classroom)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `academic_year_id` | String / Uuid | Không | FK, UK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(100) | Không | — |
| `age_group` | AgeGroup | Không | FK, UK |
| `capacity` | Int | Không | — |
| `is_active` | Boolean | Không | — |
| `inactive_from` | DateTime? / Date | Có | — |

## classroom_teachers (ClassroomTeacher)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `classroom_id` | String / Uuid | Không | PK, FK |
| `teacher_id` | String / Uuid | Không | PK, FK |
| `school_id` | String / Uuid | Không | FK |
| `is_lead` | Boolean | Không | — |

## children (Child)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `code` | String / VarChar(30) | Không | UK |
| `full_name` | String / VarChar(150) | Không | — |
| `date_of_birth` | DateTime / Date | Không | — |
| `gender` | Gender | Không | — |
| `medical_notes` | String? / Text | Có | — |
| `is_active` | Boolean | Không | — |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `updated_at` | DateTime / Timestamptz(3) | Không | — |
| `inactive_from` | DateTime? / Date | Có | — |

## enrollments (Enrollment)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `school_id` | String / Uuid | Không | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `classroom_id` | String / Uuid | Không | FK, UK |
| `starts_on` | DateTime / Date | Không | UK |
| `ends_on` | DateTime? / Date | Có | — |

## guardian_children (GuardianChild)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `guardian_id` | String / Uuid | Không | PK, FK, UK |
| `child_id` | String / Uuid | Không | PK, FK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `relationship` | String / VarChar(50) | Không | — |
| `is_primary` | Boolean | Không | — |
| `verified_at` | DateTime? / Timestamptz(3) | Có | — |
| `verified_by_id` | String? / Uuid | Có | FK |

## allergens (Allergen)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(100) | Không | — |

## allergy_revisions (AllergyRevision)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `child_id` | String / Uuid | Không | FK |
| `allergen_id` | String / Uuid | Không | FK |
| `actor_id` | String / Uuid | Không | FK |
| `recorded_at` | DateTime / Timestamptz(3) | Không | — |
| `action` | String / VarChar(10) | Không | — |
| `severity` | AllergySeverity | Không | — |
| `notes` | String? / Text | Có | — |
| `source` | String? / VarChar(500) | Có | — |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | — |
| `reason` | String? / VarChar(500) | Có | — |

## child_allergens (ChildAllergen)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `child_id` | String / Uuid | Không | PK, FK |
| `allergen_id` | String / Uuid | Không | PK, FK |
| `severity` | AllergySeverity | Không | — |
| `notes` | String? / Text | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `source` | String? / VarChar(500) | Có | — |

## ingredients (Ingredient)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(150) | Không | — |
| `energy_kcal` | Decimal? / Decimal(10, 2) | Có | — |
| `protein_grams` | Decimal? / Decimal(10, 3) | Có | — |
| `fat_grams` | Decimal? / Decimal(10, 3) | Có | — |
| `carb_grams` | Decimal? / Decimal(10, 3) | Có | — |
| `fiber_grams` | Decimal? / Decimal(10, 3) | Có | — |
| `calcium_mg` | Decimal? / Decimal(10, 3) | Có | — |
| `iron_mg` | Decimal? / Decimal(10, 3) | Có | — |
| `edible_ratio` | Decimal? / Decimal(5, 4) | Có | — |
| `is_active` | Boolean | Không | — |
| `category` | String? / VarChar(100) | Có | — |
| `standard_unit` | String / VarChar(20) | Không | — |
| `nutrition_source` | String? / VarChar(500) | Có | — |
| `nutrition_updated_at` | DateTime? / Timestamptz(3) | Có | — |
| `allergen_knowledge` | KnowledgeStatus | Không | — |

## ingredient_allergens (IngredientAllergen)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `ingredient_id` | String / Uuid | Không | PK, FK |
| `allergen_id` | String / Uuid | Không | PK, FK |

## dishes (Dish)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(150) | Không | — |
| `yield_grams` | Decimal / Decimal(12, 3) | Không | — |
| `instructions` | String? / Text | Có | — |
| `is_active` | Boolean | Không | — |
| `photo_url` | String? / VarChar(1000) | Có | — |
| `suitable_meals` | MealType[] | Không | — |

## dish_ingredients (DishIngredient)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `dish_id` | String / Uuid | Không | PK, FK |
| `ingredient_id` | String / Uuid | Không | PK, FK |
| `quantity_grams` | Decimal / Decimal(12, 3) | Không | — |

## nutrition_standards (NutritionStandard)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `code` | String / VarChar(40) | Không | UK |
| `name` | String / VarChar(150) | Không | — |
| `age_group` | AgeGroup | Không | FK |
| `effective_from` | DateTime / Date | Không | — |
| `energy_min_kcal` | Decimal? / Decimal(10, 2) | Có | — |
| `energy_max_kcal` | Decimal? / Decimal(10, 2) | Có | — |
| `protein_min_grams` | Decimal? / Decimal(10, 3) | Có | — |
| `fat_min_grams` | Decimal? / Decimal(10, 3) | Có | — |
| `carb_min_grams` | Decimal? / Decimal(10, 3) | Có | — |
| `source` | String / VarChar(500) | Không | — |
| `period` | TargetPeriod | Không | — |
| `meal_type` | MealType? | Có | — |
| `effective_to` | DateTime? / Date | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |

## menus (Menu)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `service_date` | DateTime / Date | Không | UK |
| `age_group` | AgeGroup | Không | FK, UK |
| `status` | MenuStatus | Không | — |
| `created_by_id` | String / Uuid | Không | FK |
| `approved_by_id` | String? / Uuid | Có | FK |
| `approved_at` | DateTime? / Timestamptz(3) | Có | — |
| `notes` | String? / Text | Có | — |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `updated_at` | DateTime / Timestamptz(3) | Không | — |

## menu_meals (MenuMeal)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `menu_id` | String / Uuid | Không | FK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `meal_type` | MealType | Không | UK |
| `serving_at` | String? / VarChar(5) | Có | — |

## menu_dishes (MenuDish)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `menu_meal_id` | String / Uuid | Không | PK, FK |
| `dish_id` | String / Uuid | Không | PK, FK |
| `school_id` | String / Uuid | Không | FK |
| `portion_factor` | Decimal / Decimal(8, 3) | Không | — |

## menu_classrooms (MenuClassroom)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `menu_id` | String / Uuid | Không | PK, FK |
| `classroom_id` | String / Uuid | Không | PK, FK |
| `school_id` | String / Uuid | Không | FK |
| `age_group` | AgeGroup | Không | FK |

## attendance (Attendance)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `school_id` | String / Uuid | Không | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `classroom_id` | String / Uuid | Không | FK |
| `attendance_date` | DateTime / Date | Không | UK |
| `status` | AttendanceStatus | Không | — |
| `notes` | String? / Text | Có | — |

## meal_records (MealRecord)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `school_id` | String / Uuid | Không | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `menu_meal_id` | String / Uuid | Không | FK, UK |
| `consumed_percent` | Decimal / Decimal(5, 2) | Không | — |
| `notes` | String? / Text | Có | — |

## growth_records (GrowthRecord)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `school_id` | String / Uuid | Không | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `measured_by_id` | String / Uuid | Không | FK |
| `measured_on` | DateTime / Date | Không | UK |
| `weight_kg` | Decimal / Decimal(6, 2) | Không | — |
| `height_cm` | Decimal / Decimal(6, 2) | Không | — |
| `notes` | String? / Text | Có | — |

## suppliers (Supplier)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(150) | Không | — |
| `contact_name` | String? / VarChar(100) | Có | — |
| `phone` | String? / VarChar(30) | Có | — |
| `address` | String? / VarChar(500) | Có | — |
| `is_active` | Boolean | Không | — |

## stock_receipts (StockReceipt)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `code` | String / VarChar(40) | Không | UK |
| `supplier_id` | String / Uuid | Không | FK |
| `received_by_id` | String / Uuid | Không | FK |
| `received_at` | DateTime / Timestamptz(3) | Không | — |
| `notes` | String? / Text | Có | — |
| `status` | DocumentStatus | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `idempotency_key` | String? / VarChar(150) | Có | UK |

## stock_receipt_items (StockReceiptItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `stock_receipt_id` | String / Uuid | Không | FK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `ingredient_id` | String / Uuid | Không | FK, UK |
| `batch_code` | String / VarChar(50) | Không | UK |
| `quantity_grams` | Decimal / Decimal(14, 3) | Không | — |
| `unit_price_per_kg` | Decimal / Decimal(14, 2) | Không | — |
| `expires_on` | DateTime / Date | Không | — |
| `lock_version` | Int | Không | — |

## stock_issues (StockIssue)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `code` | String / VarChar(40) | Không | UK |
| `issued_by_id` | String / Uuid | Không | FK |
| `menu_id` | String? / Uuid | Có | FK |
| `issued_at` | DateTime / Timestamptz(3) | Không | — |
| `notes` | String? / Text | Có | — |
| `status` | DocumentStatus | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `idempotency_key` | String? / VarChar(150) | Có | UK |
| `meal_count_version_id` | String? / Uuid | Có | FK |

## stock_issue_items (StockIssueItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `stock_issue_id` | String / Uuid | Không | FK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `ingredient_id` | String / Uuid | Không | FK, UK |
| `receipt_item_id` | String / Uuid | Không | FK, UK |
| `quantity_grams` | Decimal / Decimal(14, 3) | Không | — |

## feedback (Feedback)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `school_id` | String / Uuid | Không | FK |
| `guardian_id` | String / Uuid | Không | FK, UK |
| `child_id` | String / Uuid | Không | FK, UK |
| `menu_id` | String / Uuid | Không | FK, UK |
| `rating` | Int | Không | — |
| `comment` | String? / Text | Có | — |
| `created_at` | DateTime / Timestamptz(3) | Không | — |

## audit_logs (AuditLog)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `school_id` | String? / Uuid | Có | FK |
| `actor_id` | String? / Uuid | Có | FK |
| `action` | String / VarChar(100) | Không | — |
| `entity_type` | String / VarChar(100) | Không | — |
| `entity_id` | String? / Uuid | Có | — |
| `details` | Json? | Có | — |
| `created_at` | DateTime / Timestamptz(3) | Không | — |

## age_groups (AgeGroupDefinition)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `code` | AgeGroup | Không | PK |
| `name` | String / VarChar(100) | Không | — |
| `min_months` | Int? | Có | — |
| `max_months` | Int? | Có | — |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |

## school_policies (SchoolPolicy)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `version_no` | Int | Không | UK |
| `meal_cutoffs` | Json? | Có | — |
| `sample_retention_hours` | Int? | Có | — |
| `inspection_template` | Json? | Có | — |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `source` | String? / VarChar(500) | Có | — |

## user_sessions (UserSession)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `user_id` | String / Uuid | Không | FK |
| `token_hash` | String / VarChar(128) | Không | UK |
| `expires_at` | DateTime / Timestamptz(3) | Không | — |
| `revoked_at` | DateTime? / Timestamptz(3) | Có | — |
| `device_label` | String? / VarChar(150) | Có | — |

## child_diets (ChildDiet)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `code` | String / VarChar(60) | Không | UK |
| `description` | String / VarChar(500) | Không | — |
| `status` | DietStatus | Không | — |
| `effective_from` | DateTime / Date | Không | UK |
| `effective_to` | DateTime? / Date | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `source` | String? / VarChar(500) | Có | — |

## ingredient_versions (IngredientVersion)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `ingredient_id` | String / Uuid | Không | FK, UK |
| `version_no` | Int | Không | UK |
| `name` | String / VarChar(150) | Không | — |
| `status` | RevisionStatus | Không | — |
| `energy_kcal` | Decimal? / Decimal(16, 3) | Có | — |
| `protein_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `fat_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `carb_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `fiber_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `calcium_mg` | Decimal? / Decimal(16, 3) | Có | — |
| `iron_mg` | Decimal? / Decimal(16, 3) | Có | — |
| `edible_ratio` | Decimal? / Decimal(8, 6) | Có | — |
| `nutrition_source` | String? / VarChar(500) | Có | — |
| `assessed_at` | DateTime? / Timestamptz(3) | Có | — |
| `allergen_knowledge` | KnowledgeStatus | Không | — |

## ingredient_version_allergens (IngredientVersionAllergen)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `ingredient_version_id` | String / Uuid | Không | FK, UK |
| `allergen_id` | String / Uuid | Không | FK, UK |

## dish_versions (DishVersion)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `dish_id` | String / Uuid | Không | FK, UK |
| `version_no` | Int | Không | UK |
| `status` | RevisionStatus | Không | — |
| `name` | String / VarChar(150) | Không | — |
| `yield_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `instructions` | String? / VarChar(4000) | Có | — |
| `photo_url` | String? / VarChar(1000) | Có | — |
| `suitable_meals` | MealType[] | Không | — |

## dish_version_ingredients (DishVersionIngredient)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `dish_version_id` | String / Uuid | Không | FK, UK |
| `ingredient_id` | String / Uuid | Không | FK, UK |
| `ingredient_version_id` | String / Uuid | Không | FK |
| `edible_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `preparation_notes` | String? / VarChar(500) | Có | — |

## menu_versions (MenuVersion)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `menu_id` | String / Uuid | Không | FK, UK |
| `version_no` | Int | Không | UK |
| `status` | MenuStatus | Không | — |
| `needs_review` | Boolean | Không | — |
| `approved_by_id` | String? / Uuid | Có | FK |
| `approved_at` | DateTime? / Timestamptz(3) | Có | — |
| `published_by_id` | String? / Uuid | Có | FK |
| `published_at` | DateTime? / Timestamptz(3) | Có | — |
| `return_reason` | String? / VarChar(500) | Có | — |
| `change_reason` | String? / VarChar(500) | Có | — |

## menu_version_meals (MenuVersionMeal)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `menu_version_id` | String / Uuid | Không | FK, UK |
| `meal_type` | MealType | Không | UK |
| `serving_at` | String? / VarChar(5) | Có | — |
| `legacy_menu_meal_id` | String? / Uuid | Có | FK |

## menu_version_dishes (MenuVersionDish)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `menu_version_meal_id` | String / Uuid | Không | FK, UK |
| `dish_version_id` | String / Uuid | Không | FK, UK |
| `portion_factor` | Decimal / Decimal(16, 3) | Không | — |

## menu_approvals (MenuApproval)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `menu_version_id` | String / Uuid | Không | FK |
| `action` | ApprovalAction | Không | — |
| `reason` | String? / VarChar(500) | Có | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |

## special_meal_assignments (SpecialMealAssignment)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `menu_version_meal_id` | String / Uuid | Không | FK, UK |
| `replacement_dish_version_id` | String? / Uuid | Có | FK |
| `status` | AssignmentStatus | Không | — |
| `reason` | String / VarChar(500) | Không | — |
| `cross_contact_notes` | String? / VarChar(500) | Có | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |

## meal_attendance (MealAttendance)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `classroom_id` | String / Uuid | Không | FK |
| `service_date` | DateTime / Date | Không | UK |
| `meal_type` | MealType | Không | UK |
| `status` | AttendanceStatus | Không | — |
| `recorded_at` | DateTime? / Timestamptz(3) | Có | — |
| `change_reason` | String? / VarChar(500) | Có | — |

## attendance_revisions (AttendanceRevision)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `meal_attendance_id` | String / Uuid | Không | FK, UK |
| `version_no` | Int | Không | UK |
| `previous_status` | AttendanceStatus? | Có | — |
| `status` | AttendanceStatus | Không | — |
| `reason` | String? / VarChar(500) | Có | — |

## absence_requests (AbsenceRequest)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `child_id` | String / Uuid | Không | FK |
| `guardian_id` | String / Uuid | Không | FK |
| `service_date` | DateTime / Date | Không | — |
| `meal_type` | MealType | Không | — |
| `status` | RequestStatus | Không | — |
| `reason` | String? / VarChar(500) | Có | — |
| `after_cutoff` | Boolean | Không | — |
| `handled_by_id` | String? / Uuid | Có | FK |
| `handled_at` | DateTime? / Timestamptz(3) | Có | — |
| `decision_reason` | String? / VarChar(500) | Có | — |
| `cancelled_at` | DateTime? / Timestamptz(3) | Có | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |

## meal_counts (MealCount)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `classroom_id` | String / Uuid | Không | FK, UK |
| `service_date` | DateTime / Date | Không | UK |
| `meal_type` | MealType | Không | UK |

## meal_count_versions (MealCountVersion)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `meal_count_id` | String / Uuid | Không | FK, UK |
| `menu_version_meal_id` | String / Uuid | Không | FK, UK |
| `version_no` | Int | Không | UK |
| `status` | DocumentStatus | Không | — |
| `regular_count` | Int | Không | — |
| `special_count` | Int | Không | — |
| `unmarked_count` | Int | Không | — |
| `regular_delta` | Int | Không | — |
| `special_delta` | Int | Không | — |
| `change_reason` | String? / VarChar(500) | Có | — |
| `locked_by_id` | String? / Uuid | Có | FK |
| `locked_at` | DateTime? / Timestamptz(3) | Có | — |
| `kitchen_acknowledged_by_id` | String? / Uuid | Có | FK |
| `kitchen_acknowledged_at` | DateTime? / Timestamptz(3) | Có | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |

## meal_count_items (MealCountItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `meal_count_version_id` | String / Uuid | Không | FK, UK |
| `child_id` | String / Uuid | Không | FK, UK |
| `special_meal_assignment_id` | String? / Uuid | Có | FK |

## portion_calculations (PortionCalculation)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `meal_count_version_id` | String / Uuid | Không | FK, UK |
| `menu_version_meal_id` | String / Uuid | Không | FK |
| `version_no` | Int | Không | UK |
| `status` | DocumentStatus | Không | — |
| `change_reason` | String? / VarChar(500) | Có | — |
| `is_complete` | Boolean | Không | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |

## portion_calculation_items (PortionCalculationItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `portion_calculation_id` | String / Uuid | Không | FK, UK |
| `ingredient_version_id` | String / Uuid | Không | FK, UK |
| `group_key` | String / VarChar(100) | Không | UK |
| `special_meal_assignment_id` | String? / Uuid | Có | FK |
| `servings` | Int | Không | — |
| `edible_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `purchase_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `energy_kcal` | Decimal? / Decimal(16, 3) | Có | — |
| `protein_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `fat_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `carb_grams` | Decimal? / Decimal(16, 3) | Có | — |
| `unit_price_per_kg` | Decimal? / Decimal(16, 3) | Có | — |
| `estimated_cost` | Decimal? / Decimal(16, 3) | Có | — |
| `price_source` | String? / VarChar(500) | Có | — |
| `missing_data` | Json? | Có | — |

## meal_consumption (MealConsumption)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `child_id` | String / Uuid | Không | FK, UK |
| `menu_version_meal_id` | String / Uuid | Không | FK, UK |
| `meal_attendance_id` | String / Uuid | Không | FK |
| `status` | EatingStatus | Không | — |
| `notes` | String? / VarChar(500) | Có | — |
| `shared_with_parent` | Boolean | Không | — |
| `recorded_at` | DateTime? / Timestamptz(3) | Có | — |

## meal_consumption_revisions (MealConsumptionRevision)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `meal_consumption_id` | String / Uuid | Không | FK, UK |
| `version_no` | Int | Không | UK |
| `status` | EatingStatus | Không | — |
| `notes` | String? / VarChar(500) | Có | — |
| `change_reason` | String? / VarChar(500) | Có | — |

## shopping_lists (ShoppingList)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `code` | String / VarChar(60) | Không | UK |
| `status` | DocumentStatus | Không | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `reason` | String? / VarChar(500) | Có | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |
| `portion_calculation_id` | String / Uuid | Không | FK, UK |
| `version_no` | Int | Không | UK |
| `previous_list_id` | String? / Uuid | Có | FK |

## shopping_list_items (ShoppingListItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `shopping_list_id` | String / Uuid | Không | FK, UK |
| `ingredient_version_id` | String / Uuid | Không | FK, UK |
| `supplier_id` | String? / Uuid | Có | FK |
| `required_grams` | Decimal / Decimal(16, 3) | Không | — |
| `available_grams` | Decimal / Decimal(16, 3) | Không | — |
| `purchase_grams` | Decimal / Decimal(16, 3) | Không | — |
| `estimated_unit_price_per_kg` | Decimal? / Decimal(16, 3) | Có | — |
| `price_source` | String? / VarChar(500) | Có | — |
| `adjustment_reason` | String? / VarChar(500) | Có | — |

## inventory_reservations (InventoryReservation)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `receipt_item_id` | String / Uuid | Không | FK, UK |
| `ingredient_id` | String / Uuid | Không | FK |
| `meal_count_version_id` | String / Uuid | Không | FK, UK |
| `quantity_grams` | Decimal / Decimal(16, 3) | Không | — |
| `status` | ReservationStatus | Không | — |
| `released_at` | DateTime? / Timestamptz(3) | Có | — |

## stock_returns (StockReturn)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `code` | String / VarChar(60) | Không | UK |
| `status` | DocumentStatus | Không | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `reason` | String? / VarChar(500) | Có | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |
| `original_issue_id` | String / Uuid | Không | FK |
| `returned_at` | DateTime / Timestamptz(3) | Không | — |

## stock_return_items (StockReturnItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `stock_return_id` | String / Uuid | Không | FK, UK |
| `source_issue_item_id` | String / Uuid | Không | FK, UK |
| `ingredient_id` | String / Uuid | Không | FK |
| `quantity_grams` | Decimal / Decimal(16, 3) | Không | — |

## stock_adjustments (StockAdjustment)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `code` | String / VarChar(60) | Không | UK |
| `status` | DocumentStatus | Không | — |
| `confirmed_by_id` | String? / Uuid | Có | FK |
| `confirmed_at` | DateTime? / Timestamptz(3) | Có | — |
| `reason` | String? / VarChar(500) | Có | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |
| `kind` | AdjustmentKind | Không | — |
| `occurred_at` | DateTime / Timestamptz(3) | Không | — |

## stock_adjustment_items (StockAdjustmentItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `stock_adjustment_id` | String / Uuid | Không | FK, UK |
| `receipt_item_id` | String / Uuid | Không | FK, UK |
| `ingredient_id` | String / Uuid | Không | FK |
| `source_issue_item_id` | String? / Uuid | Có | FK |
| `quantity_grams` | Decimal / Decimal(16, 3) | Không | — |

## kitchen_production (KitchenProduction)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `meal_count_version_id` | String / Uuid | Không | FK, UK |
| `status` | PreparationStatus | Không | — |
| `started_at` | DateTime? / Timestamptz(3) | Có | — |
| `completed_at` | DateTime? / Timestamptz(3) | Có | — |
| `completed_by_id` | String? / Uuid | Có | FK |
| `change_notes` | String? / VarChar(500) | Có | — |
| `idempotency_key` | String? / VarChar(150) | Có | UK |

## kitchen_usage (KitchenUsage)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `kitchen_production_id` | String / Uuid | Không | FK, UK |
| `source_issue_item_id` | String / Uuid | Không | FK, UK |
| `ingredient_id` | String / Uuid | Không | FK |
| `used_grams` | Decimal / Decimal(16, 3) | Không | — |
| `returned_grams` | Decimal / Decimal(16, 3) | Không | — |
| `waste_grams` | Decimal / Decimal(16, 3) | Không | — |
| `notes` | String? / VarChar(500) | Có | — |

## food_inspections (FoodInspection)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `code` | String / VarChar(60) | Không | UK |
| `menu_version_meal_id` | String? / Uuid | Có | FK |
| `receipt_item_id` | String? / Uuid | Có | FK |
| `stage` | InspectionStage | Không | — |
| `result` | InspectionResult | Không | — |
| `status` | DocumentStatus | Không | — |
| `form_data` | Json? | Có | — |
| `checked_at` | DateTime? / Timestamptz(3) | Có | — |
| `checked_by_id` | String? / Uuid | Có | FK |
| `corrective_action` | String? / VarChar(500) | Có | — |
| `responsible_id` | String? / Uuid | Có | FK |
| `notes` | String? / VarChar(500) | Có | — |

## food_samples (FoodSample)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `code` | String / VarChar(60) | Không | UK |
| `menu_version_meal_id` | String / Uuid | Không | FK |
| `dish_version_id` | String / Uuid | Không | FK |
| `quantity_grams` | Decimal / Decimal(16, 3) | Không | — |
| `location` | String / VarChar(200) | Không | — |
| `stored_at` | DateTime / Timestamptz(3) | Không | — |
| `planned_disposal_at` | DateTime? / Timestamptz(3) | Có | — |
| `status` | SampleStatus | Không | — |
| `disposed_at` | DateTime? / Timestamptz(3) | Có | — |
| `disposed_by_id` | String? / Uuid | Có | FK |
| `notes` | String? / VarChar(500) | Có | — |

## notifications (Notification)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `created_by_id` | String? / Uuid | Có | FK |
| `kind` | NotificationKind | Không | — |
| `title` | String / VarChar(200) | Không | — |
| `message` | String / VarChar(1000) | Không | — |
| `entity_type` | String? / VarChar(100) | Có | — |
| `entity_id` | String? / Uuid | Có | — |
| `event_key` | String / VarChar(200) | Không | UK |

## notification_recipients (NotificationRecipient)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `notification_id` | String / Uuid | Không | FK, UK |
| `user_id` | String / Uuid | Không | FK, UK |
| `delivered_at` | DateTime? / Timestamptz(3) | Có | — |
| `read_at` | DateTime? / Timestamptz(3) | Có | — |

## idempotency_requests (IdempotencyRequest)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `revision` | Int | Không | — |
| `legacy_imported` | Boolean | Không | — |
| `user_id` | String / Uuid | Không | FK, UK |
| `route` | String / VarChar(200) | Không | UK |
| `request_key` | String / VarChar(150) | Không | UK |
| `request_hash` | String / VarChar(128) | Không | — |
| `status` | OperationStatus | Không | — |
| `result_id` | String? / Uuid | Có | — |
| `expires_at` | DateTime / Timestamptz(3) | Không | — |
