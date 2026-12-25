# Sơ đồ quan hệ thực thể NutriNest

Tạo tự động từ Prisma schema: **69 bảng**, **189 quan hệ khóa ngoại**. Hiển thị khóa chính, khóa ngoại và một số cột nhận diện; xem [từ điển cột](TU-DIEN-COT.md) và [giải thích thiết kế](THIET-KE.md) để tra cứu đầy đủ.

[Mở bản SVG minh chứng Buổi 3 để phóng to](nutrinest-erd.svg). Bản Mermaid dưới đây được tạo lại bằng `npm run db:erd`; khi thay đổi schema, dùng bản Mermaid mới làm nguồn đối chiếu.

```mermaid
erDiagram
  roles {
    RoleCode code PK
    String name
  }
  schools {
    String id PK
    String code UK
    String name
  }
  users {
    String id PK,UK
    String school_id FK,UK
  }
  user_roles {
    String user_id PK,FK
    RoleCode role_code PK,FK
  }
  academic_years {
    String id PK,UK
    String school_id FK,UK
    String name UK
  }
  classrooms {
    String id PK,UK
    String school_id FK,UK
    String academic_year_id FK,UK
    String code UK
    String name
    AgeGroup age_group FK,UK
  }
  classroom_teachers {
    String classroom_id PK,FK
    String teacher_id PK,FK
    String school_id FK
  }
  children {
    String id PK,UK
    String school_id FK,UK
    String code UK
  }
  enrollments {
    String id PK
    String school_id FK
    String child_id FK,UK
    String classroom_id FK,UK
  }
  guardian_children {
    String guardian_id PK,FK,UK
    String child_id PK,FK,UK
    String school_id FK,UK
    String verified_by_id FK
  }
  allergens {
    String id PK
    String code UK
    String name
  }
  allergy_revisions {
    String id PK
    String child_id FK
    String allergen_id FK
    String actor_id FK
  }
  child_allergens {
    String child_id PK,FK
    String allergen_id PK,FK
    String confirmed_by_id FK
  }
  ingredients {
    String id PK
    String code UK
    String name
  }
  ingredient_allergens {
    String ingredient_id PK,FK
    String allergen_id PK,FK
  }
  dishes {
    String id PK,UK
    String school_id FK,UK
    String code UK
    String name
  }
  dish_ingredients {
    String dish_id PK,FK
    String ingredient_id PK,FK
  }
  nutrition_standards {
    String id PK
    String code UK
    String name
    AgeGroup age_group FK
    String confirmed_by_id FK
  }
  menus {
    String id PK,UK
    String school_id FK,UK
    AgeGroup age_group FK,UK
    MenuStatus status
    String created_by_id FK
    String approved_by_id FK
  }
  menu_meals {
    String id PK,UK
    String menu_id FK,UK
    String school_id FK,UK
  }
  menu_dishes {
    String menu_meal_id PK,FK
    String dish_id PK,FK
    String school_id FK
  }
  menu_classrooms {
    String menu_id PK,FK
    String classroom_id PK,FK
    String school_id FK
    AgeGroup age_group FK
  }
  attendance {
    String id PK
    String school_id FK
    String child_id FK,UK
    String classroom_id FK
    AttendanceStatus status
  }
  meal_records {
    String id PK
    String school_id FK
    String child_id FK,UK
    String menu_meal_id FK,UK
  }
  growth_records {
    String id PK
    String school_id FK
    String child_id FK,UK
    String measured_by_id FK
  }
  suppliers {
    String id PK,UK
    String school_id FK,UK
    String code UK
    String name
  }
  stock_receipts {
    String id PK,UK
    String school_id FK,UK
    String code UK
    String supplier_id FK
    String received_by_id FK
    DocumentStatus status
    String confirmed_by_id FK
  }
  stock_receipt_items {
    String id PK,UK
    String stock_receipt_id FK,UK
    String school_id FK,UK
    String ingredient_id FK,UK
  }
  stock_issues {
    String id PK,UK
    String school_id FK,UK
    String code UK
    String issued_by_id FK
    String menu_id FK
    DocumentStatus status
    String confirmed_by_id FK
    String meal_count_version_id FK
  }
  stock_issue_items {
    String id PK,UK
    String stock_issue_id FK,UK
    String school_id FK,UK
    String ingredient_id FK,UK
    String receipt_item_id FK,UK
  }
  feedback {
    String id PK
    String school_id FK
    String guardian_id FK,UK
    String child_id FK,UK
    String menu_id FK,UK
  }
  audit_logs {
    String id PK
    String school_id FK
    String actor_id FK
  }
  age_groups {
    AgeGroup code PK
    String name
  }
  school_policies {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String confirmed_by_id FK
  }
  user_sessions {
    String id PK
    String user_id FK
  }
  child_diets {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String child_id FK,UK
    String code UK
    DietStatus status
    String confirmed_by_id FK
  }
  ingredient_versions {
    String id PK,UK
    String created_by_id FK
    String ingredient_id FK,UK
    String name
    RevisionStatus status
  }
  ingredient_version_allergens {
    String id PK
    String ingredient_version_id FK,UK
    String allergen_id FK,UK
  }
  dish_versions {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String dish_id FK,UK
    RevisionStatus status
    String name
  }
  dish_version_ingredients {
    String id PK,UK
    String school_id FK,UK
    String dish_version_id FK,UK
    String ingredient_id FK,UK
    String ingredient_version_id FK
  }
  menu_versions {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String menu_id FK,UK
    MenuStatus status
    String approved_by_id FK
    String published_by_id FK
  }
  menu_version_meals {
    String id PK,UK
    String school_id FK,UK
    String menu_version_id FK,UK
    String legacy_menu_meal_id FK
  }
  menu_version_dishes {
    String id PK,UK
    String school_id FK,UK
    String menu_version_meal_id FK,UK
    String dish_version_id FK,UK
  }
  menu_approvals {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String menu_version_id FK
  }
  special_meal_assignments {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String child_id FK,UK
    String menu_version_meal_id FK,UK
    String replacement_dish_version_id FK
    AssignmentStatus status
    String confirmed_by_id FK
  }
  meal_attendance {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String child_id FK,UK
    String classroom_id FK
    AttendanceStatus status
  }
  attendance_revisions {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String meal_attendance_id FK,UK
    AttendanceStatus status
  }
  absence_requests {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String child_id FK
    String guardian_id FK
    RequestStatus status
    String handled_by_id FK
  }
  meal_counts {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String classroom_id FK,UK
  }
  meal_count_versions {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String meal_count_id FK,UK
    String menu_version_meal_id FK,UK
    DocumentStatus status
    String locked_by_id FK
    String kitchen_acknowledged_by_id FK
  }
  meal_count_items {
    String id PK,UK
    String school_id FK,UK
    String meal_count_version_id FK,UK
    String child_id FK,UK
    String special_meal_assignment_id FK
  }
  portion_calculations {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String meal_count_version_id FK,UK
    String menu_version_meal_id FK
    DocumentStatus status
  }
  portion_calculation_items {
    String id PK,UK
    String school_id FK,UK
    String portion_calculation_id FK,UK
    String ingredient_version_id FK,UK
    String special_meal_assignment_id FK
  }
  meal_consumption {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String child_id FK,UK
    String menu_version_meal_id FK,UK
    String meal_attendance_id FK
    EatingStatus status
  }
  meal_consumption_revisions {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String meal_consumption_id FK,UK
    EatingStatus status
  }
  shopping_lists {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String code UK
    DocumentStatus status
    String confirmed_by_id FK
    String portion_calculation_id FK,UK
    String previous_list_id FK
  }
  shopping_list_items {
    String id PK,UK
    String school_id FK,UK
    String shopping_list_id FK,UK
    String ingredient_version_id FK,UK
    String supplier_id FK
  }
  inventory_reservations {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String receipt_item_id FK,UK
    String ingredient_id FK
    String meal_count_version_id FK,UK
    ReservationStatus status
  }
  stock_returns {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String code UK
    DocumentStatus status
    String confirmed_by_id FK
    String original_issue_id FK
  }
  stock_return_items {
    String id PK,UK
    String school_id FK,UK
    String stock_return_id FK,UK
    String source_issue_item_id FK,UK
    String ingredient_id FK
  }
  stock_adjustments {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String code UK
    DocumentStatus status
    String confirmed_by_id FK
  }
  stock_adjustment_items {
    String id PK,UK
    String school_id FK,UK
    String stock_adjustment_id FK,UK
    String receipt_item_id FK,UK
    String ingredient_id FK
    String source_issue_item_id FK
  }
  kitchen_production {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String meal_count_version_id FK,UK
    PreparationStatus status
    String completed_by_id FK
  }
  kitchen_usage {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String kitchen_production_id FK,UK
    String source_issue_item_id FK,UK
    String ingredient_id FK
  }
  food_inspections {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String code UK
    String menu_version_meal_id FK
    String receipt_item_id FK
    DocumentStatus status
    String checked_by_id FK
    String responsible_id FK
  }
  food_samples {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
    String code UK
    String menu_version_meal_id FK
    String dish_version_id FK
    SampleStatus status
    String disposed_by_id FK
  }
  notifications {
    String id PK,UK
    String school_id FK,UK
    String created_by_id FK
  }
  notification_recipients {
    String id PK,UK
    String school_id FK,UK
    String notification_id FK,UK
    String user_id FK,UK
  }
  idempotency_requests {
    String id PK
    String user_id FK,UK
    OperationStatus status
  }
  schools |o--o{ users : "school"
  users ||--o{ user_roles : "user"
  roles ||--o{ user_roles : "role"
  schools ||--o{ academic_years : "school"
  schools ||--o{ classrooms : "school"
  academic_years ||--o{ classrooms : "academicYear"
  age_groups ||--o{ classrooms : "ageGroupDefinition"
  classrooms ||--o{ classroom_teachers : "classroom"
  users ||--o{ classroom_teachers : "teacher"
  schools ||--o{ children : "school"
  children ||--o{ enrollments : "child"
  classrooms ||--o{ enrollments : "classroom"
  users ||--o{ guardian_children : "guardian"
  children ||--o{ guardian_children : "child"
  users |o--o{ guardian_children : "verifiedBy"
  children ||--o{ allergy_revisions : "child"
  allergens ||--o{ allergy_revisions : "allergen"
  users ||--o{ allergy_revisions : "actor"
  children ||--o{ child_allergens : "child"
  allergens ||--o{ child_allergens : "allergen"
  users |o--o{ child_allergens : "confirmedBy"
  ingredients ||--o{ ingredient_allergens : "ingredient"
  allergens ||--o{ ingredient_allergens : "allergen"
  schools ||--o{ dishes : "school"
  dishes ||--o{ dish_ingredients : "dish"
  ingredients ||--o{ dish_ingredients : "ingredient"
  users |o--o{ nutrition_standards : "confirmedBy"
  age_groups ||--o{ nutrition_standards : "ageGroupDefinition"
  schools ||--o{ menus : "school"
  users ||--o{ menus : "createdBy"
  users |o--o{ menus : "approvedBy"
  age_groups ||--o{ menus : "ageGroupDefinition"
  menus ||--o{ menu_meals : "menu"
  menu_meals ||--o{ menu_dishes : "meal"
  dishes ||--o{ menu_dishes : "dish"
  menus ||--o{ menu_classrooms : "menu"
  classrooms ||--o{ menu_classrooms : "classroom"
  children ||--o{ attendance : "child"
  classrooms ||--o{ attendance : "classroom"
  children ||--o{ meal_records : "child"
  menu_meals ||--o{ meal_records : "meal"
  children ||--o{ growth_records : "child"
  users ||--o{ growth_records : "measuredBy"
  schools ||--o{ suppliers : "school"
  suppliers ||--o{ stock_receipts : "supplier"
  users ||--o{ stock_receipts : "receivedBy"
  users |o--o{ stock_receipts : "confirmedBy"
  stock_receipts ||--o{ stock_receipt_items : "receipt"
  ingredients ||--o{ stock_receipt_items : "ingredient"
  users ||--o{ stock_issues : "issuedBy"
  menus |o--o{ stock_issues : "menu"
  users |o--o{ stock_issues : "confirmedBy"
  meal_count_versions |o--o{ stock_issues : "countVersion"
  stock_issues ||--o{ stock_issue_items : "issue"
  ingredients ||--o{ stock_issue_items : "ingredient"
  stock_receipt_items ||--o{ stock_issue_items : "receiptItem"
  guardian_children ||--o{ feedback : "guardianChild"
  menus ||--o{ feedback : "menu"
  schools |o--o{ audit_logs : "school"
  users |o--o{ audit_logs : "actor"
  schools ||--o{ school_policies : "school"
  users |o--o{ school_policies : "createdBy"
  users |o--o{ school_policies : "confirmedBy"
  users ||--o{ user_sessions : "user"
  schools ||--o{ child_diets : "school"
  users |o--o{ child_diets : "createdBy"
  children ||--o{ child_diets : "child"
  users |o--o{ child_diets : "confirmedBy"
  users |o--o{ ingredient_versions : "createdBy"
  ingredients ||--o{ ingredient_versions : "ingredient"
  ingredient_versions ||--o{ ingredient_version_allergens : "ingredientVersion"
  allergens ||--o{ ingredient_version_allergens : "allergen"
  schools ||--o{ dish_versions : "school"
  users |o--o{ dish_versions : "createdBy"
  dishes ||--o{ dish_versions : "dish"
  schools ||--o{ dish_version_ingredients : "school"
  dish_versions ||--o{ dish_version_ingredients : "dishVersion"
  ingredient_versions ||--o{ dish_version_ingredients : "ingredientVersion"
  schools ||--o{ menu_versions : "school"
  users |o--o{ menu_versions : "createdBy"
  menus ||--o{ menu_versions : "menu"
  users |o--o{ menu_versions : "approvedBy"
  users |o--o{ menu_versions : "publishedBy"
  schools ||--o{ menu_version_meals : "school"
  menu_versions ||--o{ menu_version_meals : "menuVersion"
  menu_meals |o--o{ menu_version_meals : "legacyMenuMeal"
  schools ||--o{ menu_version_dishes : "school"
  menu_version_meals ||--o{ menu_version_dishes : "meal"
  dish_versions ||--o{ menu_version_dishes : "dishVersion"
  schools ||--o{ menu_approvals : "school"
  users |o--o{ menu_approvals : "createdBy"
  menu_versions ||--o{ menu_approvals : "menuVersion"
  schools ||--o{ special_meal_assignments : "school"
  users |o--o{ special_meal_assignments : "createdBy"
  children ||--o{ special_meal_assignments : "child"
  menu_version_meals ||--o{ special_meal_assignments : "meal"
  dish_versions |o--o{ special_meal_assignments : "replacementDish"
  users |o--o{ special_meal_assignments : "confirmedBy"
  schools ||--o{ meal_attendance : "school"
  users |o--o{ meal_attendance : "createdBy"
  children ||--o{ meal_attendance : "child"
  classrooms ||--o{ meal_attendance : "classroom"
  schools ||--o{ attendance_revisions : "school"
  users |o--o{ attendance_revisions : "createdBy"
  meal_attendance ||--o{ attendance_revisions : "attendance"
  schools ||--o{ absence_requests : "school"
  users |o--o{ absence_requests : "createdBy"
  guardian_children ||--o{ absence_requests : "guardianChild"
  users |o--o{ absence_requests : "handledBy"
  schools ||--o{ meal_counts : "school"
  users |o--o{ meal_counts : "createdBy"
  classrooms ||--o{ meal_counts : "classroom"
  schools ||--o{ meal_count_versions : "school"
  users |o--o{ meal_count_versions : "createdBy"
  meal_counts ||--o{ meal_count_versions : "mealCount"
  menu_version_meals ||--o{ meal_count_versions : "meal"
  users |o--o{ meal_count_versions : "lockedBy"
  users |o--o{ meal_count_versions : "kitchenAcknowledgedBy"
  schools ||--o{ meal_count_items : "school"
  meal_count_versions ||--o{ meal_count_items : "countVersion"
  children ||--o{ meal_count_items : "child"
  special_meal_assignments |o--o{ meal_count_items : "specialAssignment"
  schools ||--o{ portion_calculations : "school"
  users |o--o{ portion_calculations : "createdBy"
  meal_count_versions ||--o{ portion_calculations : "countVersion"
  schools ||--o{ portion_calculation_items : "school"
  portion_calculations ||--o{ portion_calculation_items : "calculation"
  ingredient_versions ||--o{ portion_calculation_items : "ingredientVersion"
  special_meal_assignments |o--o{ portion_calculation_items : "specialAssignment"
  schools ||--o{ meal_consumption : "school"
  users |o--o{ meal_consumption : "createdBy"
  children ||--o{ meal_consumption : "child"
  menu_version_meals ||--o{ meal_consumption : "meal"
  meal_attendance ||--o{ meal_consumption : "attendance"
  schools ||--o{ meal_consumption_revisions : "school"
  users |o--o{ meal_consumption_revisions : "createdBy"
  meal_consumption ||--o{ meal_consumption_revisions : "consumption"
  schools ||--o{ shopping_lists : "school"
  users |o--o{ shopping_lists : "createdBy"
  users |o--o{ shopping_lists : "confirmedBy"
  portion_calculations ||--o{ shopping_lists : "calculation"
  shopping_lists |o--o{ shopping_lists : "previousList"
  schools ||--o{ shopping_list_items : "school"
  shopping_lists ||--o{ shopping_list_items : "shoppingList"
  ingredient_versions ||--o{ shopping_list_items : "ingredientVersion"
  suppliers |o--o{ shopping_list_items : "supplier"
  schools ||--o{ inventory_reservations : "school"
  users |o--o{ inventory_reservations : "createdBy"
  stock_receipt_items ||--o{ inventory_reservations : "batch"
  meal_count_versions ||--o{ inventory_reservations : "countVersion"
  schools ||--o{ stock_returns : "school"
  users |o--o{ stock_returns : "createdBy"
  users |o--o{ stock_returns : "confirmedBy"
  stock_issues ||--o{ stock_returns : "originalIssue"
  schools ||--o{ stock_return_items : "school"
  stock_returns ||--o{ stock_return_items : "stockReturn"
  stock_issue_items ||--o{ stock_return_items : "sourceIssueItem"
  schools ||--o{ stock_adjustments : "school"
  users |o--o{ stock_adjustments : "createdBy"
  users |o--o{ stock_adjustments : "confirmedBy"
  schools ||--o{ stock_adjustment_items : "school"
  stock_adjustments ||--o{ stock_adjustment_items : "adjustment"
  stock_receipt_items ||--o{ stock_adjustment_items : "batch"
  stock_issue_items |o--o{ stock_adjustment_items : "sourceIssueItem"
  schools ||--o{ kitchen_production : "school"
  users |o--o{ kitchen_production : "createdBy"
  meal_count_versions ||--o{ kitchen_production : "countVersion"
  users |o--o{ kitchen_production : "completedBy"
  schools ||--o{ kitchen_usage : "school"
  users |o--o{ kitchen_usage : "createdBy"
  kitchen_production ||--o{ kitchen_usage : "production"
  stock_issue_items ||--o{ kitchen_usage : "sourceIssueItem"
  schools ||--o{ food_inspections : "school"
  users |o--o{ food_inspections : "createdBy"
  menu_version_meals |o--o{ food_inspections : "meal"
  stock_receipt_items |o--o{ food_inspections : "batch"
  users |o--o{ food_inspections : "checkedBy"
  users |o--o{ food_inspections : "responsible"
  schools ||--o{ food_samples : "school"
  users |o--o{ food_samples : "createdBy"
  menu_version_meals ||--o{ food_samples : "meal"
  dish_versions ||--o{ food_samples : "dishVersion"
  users |o--o{ food_samples : "disposedBy"
  schools ||--o{ notifications : "school"
  users |o--o{ notifications : "createdBy"
  schools ||--o{ notification_recipients : "school"
  notifications ||--o{ notification_recipients : "notification"
  users ||--o{ notification_recipients : "user"
  users ||--o{ idempotency_requests : "user"
```
