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
| `full_name` | String / VarChar(150) | Không | — |
| `password_hash` | String / VarChar(255) | Không | — |
| `phone` | String? / VarChar(30) | Có | — |
| `is_active` | Boolean | Không | — |
| `created_at` | DateTime / Timestamptz(3) | Không | — |
| `updated_at` | DateTime / Timestamptz(3) | Không | — |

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
| `age_group` | AgeGroup | Không | UK |
| `capacity` | Int | Không | — |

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

## allergens (Allergen)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(100) | Không | — |

## child_allergens (ChildAllergen)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `child_id` | String / Uuid | Không | PK, FK |
| `allergen_id` | String / Uuid | Không | PK, FK |
| `severity` | AllergySeverity | Không | — |
| `notes` | String? / Text | Có | — |

## ingredients (Ingredient)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `code` | String / VarChar(30) | Không | UK |
| `name` | String / VarChar(150) | Không | — |
| `energy_kcal` | Decimal / Decimal(10, 2) | Không | — |
| `protein_grams` | Decimal / Decimal(10, 3) | Không | — |
| `fat_grams` | Decimal / Decimal(10, 3) | Không | — |
| `carb_grams` | Decimal / Decimal(10, 3) | Không | — |
| `fiber_grams` | Decimal / Decimal(10, 3) | Không | — |
| `calcium_mg` | Decimal / Decimal(10, 3) | Không | — |
| `iron_mg` | Decimal / Decimal(10, 3) | Không | — |
| `edible_ratio` | Decimal / Decimal(5, 4) | Không | — |
| `is_active` | Boolean | Không | — |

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
| `age_group` | AgeGroup | Không | UK |
| `effective_from` | DateTime / Date | Không | UK |
| `energy_min_kcal` | Decimal / Decimal(10, 2) | Không | — |
| `energy_max_kcal` | Decimal / Decimal(10, 2) | Không | — |
| `protein_min_grams` | Decimal / Decimal(10, 3) | Không | — |
| `fat_min_grams` | Decimal / Decimal(10, 3) | Không | — |
| `carb_min_grams` | Decimal / Decimal(10, 3) | Không | — |
| `source` | String / VarChar(500) | Không | — |

## menus (Menu)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK, UK |
| `school_id` | String / Uuid | Không | FK, UK |
| `service_date` | DateTime / Date | Không | UK |
| `age_group` | AgeGroup | Không | UK |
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

## stock_issue_items (StockIssueItem)

| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |
| --- | --- | --- | --- |
| `id` | String / Uuid | Không | PK |
| `stock_issue_id` | String / Uuid | Không | FK, UK |
| `school_id` | String / Uuid | Không | FK |
| `ingredient_id` | String / Uuid | Không | FK |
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
