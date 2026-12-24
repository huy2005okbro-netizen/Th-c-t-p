-- Các CHECK và chỉ mục điều kiện được lưu trong migration vì Prisma schema chưa biểu diễn đầy đủ.
ALTER TABLE "academic_years" ADD CONSTRAINT "academic_year_dates_check" CHECK ("ends_on" >= "starts_on");
ALTER TABLE "classrooms" ADD CONSTRAINT "classroom_capacity_check" CHECK ("capacity" > 0);
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollment_dates_check" CHECK ("ends_on" IS NULL OR "ends_on" >= "starts_on");
CREATE UNIQUE INDEX "one_open_enrollment_per_child" ON "enrollments" ("child_id") WHERE "ends_on" IS NULL;
CREATE UNIQUE INDEX "one_primary_guardian_per_child" ON "guardian_children" ("child_id") WHERE "is_primary";
CREATE UNIQUE INDEX "one_lead_teacher_per_classroom" ON "classroom_teachers" ("classroom_id") WHERE "is_lead";
CREATE UNIQUE INDEX "users_email_lower_key" ON "users" (lower("email"));
ALTER TABLE "users" ADD CONSTRAINT "user_email_not_blank" CHECK (length(trim("email")) > 0);
ALTER TABLE "users" ADD CONSTRAINT "user_password_hash_not_blank" CHECK (length(trim("password_hash")) > 0);
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredient_nutrients_nonnegative" CHECK (
  "energy_kcal" >= 0 AND "protein_grams" >= 0 AND "fat_grams" >= 0 AND "carb_grams" >= 0
  AND "fiber_grams" >= 0 AND "calcium_mg" >= 0 AND "iron_mg" >= 0
);
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredient_edible_ratio_check" CHECK ("edible_ratio" > 0 AND "edible_ratio" <= 1);
ALTER TABLE "dishes" ADD CONSTRAINT "dish_yield_check" CHECK ("yield_grams" > 0);
ALTER TABLE "dish_ingredients" ADD CONSTRAINT "dish_ingredient_quantity_check" CHECK ("quantity_grams" > 0);
ALTER TABLE "nutrition_standards" ADD CONSTRAINT "nutrition_standard_values_check" CHECK (
  "energy_min_kcal" >= 0 AND "energy_max_kcal" >= "energy_min_kcal"
  AND "protein_min_grams" >= 0 AND "fat_min_grams" >= 0 AND "carb_min_grams" >= 0
);
ALTER TABLE "menus" ADD CONSTRAINT "approved_menu_audit_check" CHECK (
  "status" <> 'APPROVED' OR ("approved_by_id" IS NOT NULL AND "approved_at" IS NOT NULL AND "approved_by_id" <> "created_by_id")
);
ALTER TABLE "menu_meals" ADD CONSTRAINT "menu_serving_time_check" CHECK (
  "serving_at" IS NULL OR "serving_at" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
);
ALTER TABLE "menu_dishes" ADD CONSTRAINT "menu_portion_factor_check" CHECK ("portion_factor" > 0);
ALTER TABLE "meal_records" ADD CONSTRAINT "meal_consumed_percent_check" CHECK ("consumed_percent" BETWEEN 0 AND 100);
ALTER TABLE "growth_records" ADD CONSTRAINT "growth_positive_values_check" CHECK ("weight_kg" > 0 AND "height_cm" > 0);
ALTER TABLE "stock_receipt_items" ADD CONSTRAINT "stock_receipt_values_check" CHECK ("quantity_grams" > 0 AND "unit_price_per_kg" >= 0);
ALTER TABLE "stock_issue_items" ADD CONSTRAINT "stock_issue_quantity_check" CHECK ("quantity_grams" > 0);
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_rating_check" CHECK ("rating" BETWEEN 1 AND 5);

-- Khóa dòng lô nhập để hai giao dịch xuất đồng thời không thể cùng dùng hết một lô.
CREATE FUNCTION "check_stock_issue_balance"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  available numeric;
  already_issued numeric;
BEGIN
  SELECT quantity_grams INTO available FROM stock_receipt_items WHERE id = NEW.receipt_item_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NEW; END IF;
  SELECT COALESCE(SUM(quantity_grams), 0) INTO already_issued
    FROM stock_issue_items WHERE receipt_item_id = NEW.receipt_item_id AND id <> NEW.id;
  IF already_issued + NEW.quantity_grams > available THEN
    RAISE EXCEPTION 'Số lượng xuất vượt số lượng của lô nhập' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "stock_issue_balance_guard" BEFORE INSERT OR UPDATE ON "stock_issue_items"
FOR EACH ROW EXECUTE FUNCTION "check_stock_issue_balance"();

CREATE FUNCTION "check_stock_receipt_balance"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE already_issued numeric;
BEGIN
  SELECT COALESCE(SUM(quantity_grams), 0) INTO already_issued FROM stock_issue_items WHERE receipt_item_id = NEW.id;
  IF NEW.quantity_grams < already_issued THEN
    RAISE EXCEPTION 'Không thể giảm lô nhập xuống dưới số lượng đã xuất' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "stock_receipt_balance_guard" BEFORE UPDATE OF "quantity_grams" ON "stock_receipt_items"
FOR EACH ROW EXECUTE FUNCTION "check_stock_receipt_balance"();
