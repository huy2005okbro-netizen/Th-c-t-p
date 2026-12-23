# Sơ đồ quan hệ thực thể NutriNest

Tạo tự động từ Prisma schema: **31 bảng**, **48 quan hệ khóa ngoại**. Hiển thị khóa chính, khóa ngoại và một số cột nhận diện; xem [từ điển cột](TU-DIEN-COT.md) và [giải thích thiết kế](THIET-KE.md) để tra cứu đầy đủ.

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
  }
  allergens {
    String id PK
    String code UK
    String name
  }
  child_allergens {
    String child_id PK,FK
    String allergen_id PK,FK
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
  }
  menus {
    String id PK,UK
    String school_id FK,UK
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
  }
  stock_issue_items {
    String id PK
    String stock_issue_id FK,UK
    String school_id FK
    String ingredient_id FK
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
  schools |o--o{ users : "school"
  users ||--o{ user_roles : "user"
  roles ||--o{ user_roles : "role"
  schools ||--o{ academic_years : "school"
  schools ||--o{ classrooms : "school"
  academic_years ||--o{ classrooms : "academicYear"
  classrooms ||--o{ classroom_teachers : "classroom"
  users ||--o{ classroom_teachers : "teacher"
  schools ||--o{ children : "school"
  children ||--o{ enrollments : "child"
  classrooms ||--o{ enrollments : "classroom"
  users ||--o{ guardian_children : "guardian"
  children ||--o{ guardian_children : "child"
  children ||--o{ child_allergens : "child"
  allergens ||--o{ child_allergens : "allergen"
  ingredients ||--o{ ingredient_allergens : "ingredient"
  allergens ||--o{ ingredient_allergens : "allergen"
  schools ||--o{ dishes : "school"
  dishes ||--o{ dish_ingredients : "dish"
  ingredients ||--o{ dish_ingredients : "ingredient"
  schools ||--o{ menus : "school"
  users ||--o{ menus : "createdBy"
  users |o--o{ menus : "approvedBy"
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
  stock_receipts ||--o{ stock_receipt_items : "receipt"
  ingredients ||--o{ stock_receipt_items : "ingredient"
  users ||--o{ stock_issues : "issuedBy"
  menus |o--o{ stock_issues : "menu"
  stock_issues ||--o{ stock_issue_items : "issue"
  ingredients ||--o{ stock_issue_items : "ingredient"
  stock_receipt_items ||--o{ stock_issue_items : "receiptItem"
  guardian_children ||--o{ feedback : "guardianChild"
  menus ||--o{ feedback : "menu"
  schools |o--o{ audit_logs : "school"
  users |o--o{ audit_logs : "actor"
```
