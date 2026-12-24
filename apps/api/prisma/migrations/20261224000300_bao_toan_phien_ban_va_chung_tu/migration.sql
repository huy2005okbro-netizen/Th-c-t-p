BEGIN;

CREATE UNIQUE INDEX absence_requests_active_key ON absence_requests(child_id,service_date,meal_type)
 WHERE status IN ('PENDING','APPROVED');
CREATE UNIQUE INDEX nutrition_standards_day_key ON nutrition_standards(age_group,effective_from) WHERE period='DAY';
CREATE UNIQUE INDEX nutrition_standards_meal_key ON nutrition_standards(age_group,effective_from,meal_type) WHERE period='MEAL';
CREATE UNIQUE INDEX menu_versions_one_published ON menu_versions(menu_id) WHERE status='PUBLISHED';
ALTER TABLE nutrition_standards ADD CONSTRAINT target_period_check CHECK (
 (period='DAY' AND meal_type IS NULL) OR (period='MEAL' AND meal_type IS NOT NULL));
ALTER TABLE nutrition_standards ADD CONSTRAINT target_effective_dates_check CHECK (effective_to IS NULL OR effective_to>=effective_from);
ALTER TABLE age_groups ADD CONSTRAINT age_group_months_check CHECK (min_months IS NULL OR max_months IS NULL OR (min_months>=0 AND max_months>=min_months));
ALTER TABLE ingredient_versions ADD CONSTRAINT ingredient_version_nutrients_check CHECK (
 (energy_kcal IS NULL OR energy_kcal>=0) AND (protein_grams IS NULL OR protein_grams>=0)
 AND (fat_grams IS NULL OR fat_grams>=0) AND (carb_grams IS NULL OR carb_grams>=0)
 AND (fiber_grams IS NULL OR fiber_grams>=0) AND (calcium_mg IS NULL OR calcium_mg>=0)
 AND (iron_mg IS NULL OR iron_mg>=0) AND (edible_ratio IS NULL OR (edible_ratio>0 AND edible_ratio<=1)));
ALTER TABLE dish_versions ADD CONSTRAINT dish_version_yield_check CHECK (yield_grams IS NULL OR yield_grams>0);
ALTER TABLE dish_version_ingredients ADD CONSTRAINT recipe_edible_grams_check CHECK (edible_grams IS NULL OR edible_grams>0);
ALTER TABLE menu_version_dishes ADD CONSTRAINT snapshot_portion_factor_check CHECK (portion_factor>0);
ALTER TABLE menu_version_meals ADD CONSTRAINT snapshot_serving_time_check CHECK (serving_at IS NULL OR serving_at~'^([01][0-9]|2[0-3]):[0-5][0-9]$');
ALTER TABLE child_diets ADD CONSTRAINT child_diet_confirmation_check CHECK (
 status<>'CONFIRMED' OR (confirmed_by_id IS NOT NULL AND confirmed_at IS NOT NULL));
ALTER TABLE child_diets ADD CONSTRAINT child_diet_dates_check CHECK (effective_to IS NULL OR effective_to>=effective_from);
ALTER TABLE special_meal_assignments ADD CONSTRAINT special_meal_human_confirmation_check CHECK (
 status<>'CONFIRMED' OR (replacement_dish_version_id IS NOT NULL AND confirmed_by_id IS NOT NULL
 AND confirmed_at IS NOT NULL AND length(trim(COALESCE(cross_contact_notes,'')))>0));
ALTER TABLE absence_requests ADD CONSTRAINT absence_decision_check CHECK (
 status NOT IN ('APPROVED','REJECTED') OR (handled_by_id IS NOT NULL AND handled_at IS NOT NULL));
ALTER TABLE absence_requests ADD CONSTRAINT absence_rejection_reason_check CHECK (status<>'REJECTED' OR length(trim(COALESCE(decision_reason,'')))>0);
ALTER TABLE absence_requests ADD CONSTRAINT absence_cancel_time_check CHECK (status<>'CANCELLED' OR cancelled_at IS NOT NULL);
ALTER TABLE meal_count_versions ADD CONSTRAINT meal_count_nonnegative_check CHECK (regular_count>=0 AND special_count>=0 AND unmarked_count>=0);
ALTER TABLE meal_count_versions ADD CONSTRAINT meal_count_lock_check CHECK (status<>'CONFIRMED' OR (locked_by_id IS NOT NULL AND locked_at IS NOT NULL));
ALTER TABLE meal_count_versions ADD CONSTRAINT meal_count_change_reason_check CHECK (version_no=1 OR length(trim(COALESCE(change_reason,'')))>0);
ALTER TABLE portion_calculation_items ADD CONSTRAINT portion_item_values_check CHECK (
 servings>=0 AND (edible_grams IS NULL OR edible_grams>=0) AND (purchase_grams IS NULL OR purchase_grams>=0)
 AND (unit_price_per_kg IS NULL OR unit_price_per_kg>=0) AND (estimated_cost IS NULL OR estimated_cost>=0));
ALTER TABLE shopping_list_items ADD CONSTRAINT shopping_amounts_check CHECK (
 required_grams>=0 AND available_grams>=0 AND purchase_grams>=0 AND (estimated_unit_price_per_kg IS NULL OR estimated_unit_price_per_kg>=0));
ALTER TABLE shopping_list_items ADD CONSTRAINT shopping_change_reason_check CHECK (
 purchase_grams=GREATEST(0,required_grams-available_grams) OR length(trim(COALESCE(adjustment_reason,'')))>0);
ALTER TABLE stock_return_items ADD CONSTRAINT return_quantity_positive CHECK (quantity_grams>0);
ALTER TABLE stock_adjustment_items ADD CONSTRAINT adjustment_quantity_positive CHECK (quantity_grams>0);
ALTER TABLE inventory_reservations ADD CONSTRAINT reservation_quantity_positive CHECK (quantity_grams>0);
ALTER TABLE stock_adjustments ADD CONSTRAINT stock_adjustment_reason_check CHECK (length(trim(COALESCE(reason,'')))>0);
ALTER TABLE kitchen_usage ADD CONSTRAINT kitchen_usage_values_check CHECK (used_grams>=0 AND returned_grams>=0 AND waste_grams>=0);
ALTER TABLE food_samples ADD CONSTRAINT sample_values_check CHECK (quantity_grams>0 AND length(trim(location))>0);
ALTER TABLE food_samples ADD CONSTRAINT sample_disposal_check CHECK (
 (status='STORED' AND disposed_at IS NULL AND disposed_by_id IS NULL)
 OR (status='DISPOSED' AND disposed_at IS NOT NULL AND disposed_by_id IS NOT NULL AND disposed_at>=stored_at));
ALTER TABLE food_inspections ADD CONSTRAINT inspection_target_check CHECK (menu_version_meal_id IS NOT NULL OR receipt_item_id IS NOT NULL);
ALTER TABLE food_inspections ADD CONSTRAINT inspection_confirmation_check CHECK (
 status<>'CONFIRMED' OR (result<>'INCOMPLETE' AND checked_by_id IS NOT NULL AND checked_at IS NOT NULL
 AND (result<>'FAIL' OR (responsible_id IS NOT NULL AND length(trim(COALESCE(corrective_action,'')))>0))));
ALTER TABLE user_sessions ADD CONSTRAINT session_expiry_check CHECK (expires_at>created_at);
ALTER TABLE school_policies ADD CONSTRAINT sample_retention_positive CHECK (sample_retention_hours IS NULL OR sample_retention_hours>0);
ALTER TABLE guardian_children ADD CONSTRAINT guardian_verification_pair CHECK ((verified_at IS NULL)=(verified_by_id IS NULL));
ALTER TABLE child_allergens ADD CONSTRAINT allergy_verification_pair CHECK ((confirmed_at IS NULL)=(confirmed_by_id IS NULL));
ALTER TABLE nutrition_standards ADD CONSTRAINT target_verification_pair CHECK ((confirmed_at IS NULL)=(confirmed_by_id IS NULL));
DO $$ DECLARE t text; BEGIN
 FOR t IN SELECT c.table_name FROM information_schema.columns c WHERE c.table_schema='public' AND c.column_name='created_by_id'
  AND EXISTS(SELECT 1 FROM information_schema.columns l WHERE l.table_schema=c.table_schema AND l.table_name=c.table_name AND l.column_name='legacy_imported') LOOP
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I CHECK(legacy_imported OR created_by_id IS NOT NULL)',t,t||'_creator_required');
 END LOOP;
END $$;

-- Các phiên bản dùng số nguyên dương; người tạo có thể thiếu riêng với bản chụp lịch sử.
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['school_policies','ingredient_versions','dish_versions','menu_versions','attendance_revisions',
 'meal_count_versions','portion_calculations','shopping_lists','meal_consumption_revisions'] LOOP
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I CHECK(version_no>0)',t,t||'_version_positive');
 END LOOP;
END $$;

CREATE FUNCTION require_next_revision() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.revision<>OLD.revision+1 THEN
  RAISE EXCEPTION 'Phiên bản dữ liệu đã thay đổi; cần tải lại trước khi ghi' USING ERRCODE='40001';
 END IF;
 RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['school_policies','child_diets','ingredient_versions','dish_versions','menu_versions',
 'meal_attendance','absence_requests','meal_count_versions','portion_calculations','meal_consumption','shopping_lists',
 'stock_receipts','stock_issues','stock_returns','stock_adjustments','kitchen_production','food_inspections','food_samples'] LOOP
  EXECUTE format('CREATE TRIGGER a_require_revision BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION require_next_revision()',t);
 END LOOP;
END $$;

CREATE FUNCTION reject_historical_edit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 RAISE EXCEPTION 'Lịch sử chỉ được bổ sung, không sửa hoặc xóa trực tiếp' USING ERRCODE='23514';
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['menu_approvals','attendance_revisions','meal_consumption_revisions'] LOOP
  EXECUTE format('CREATE TRIGGER historical_append_only BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION reject_historical_edit()',t);
 END LOOP;
END $$;

CREATE FUNCTION protect_closed_header() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF OLD.status::text=ANY(string_to_array(TG_ARGV[0],',')) THEN
  IF TG_TABLE_NAME='meal_count_versions' AND TG_OP='UPDATE' AND
   (to_jsonb(NEW)-'revision'-'kitchen_acknowledged_at'-'kitchen_acknowledged_by_id')=
   (to_jsonb(OLD)-'revision'-'kitchen_acknowledged_at'-'kitchen_acknowledged_by_id') THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Bản đã xác nhận không được sửa; tạo phiên bản hoặc chứng từ điều chỉnh' USING ERRCODE='23514';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER closed_ingredient_version BEFORE UPDATE OR DELETE ON ingredient_versions FOR EACH ROW EXECUTE FUNCTION protect_closed_header('RELEASED');
CREATE TRIGGER closed_dish_version BEFORE UPDATE OR DELETE ON dish_versions FOR EACH ROW EXECUTE FUNCTION protect_closed_header('RELEASED');
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['stock_receipts','stock_issues','stock_returns','stock_adjustments','shopping_lists','portion_calculations','meal_count_versions','food_inspections'] LOOP
  EXECUTE format('CREATE TRIGGER closed_header BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION protect_closed_header(''CONFIRMED'')',t);
 END LOOP;
END $$;

CREATE FUNCTION protect_closed_line() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent_id uuid; parent_status text; allowed text[]; old_parent uuid;
BEGIN
 allowed:=string_to_array(TG_ARGV[2],',');
 IF TG_TABLE_NAME='stock_receipt_items' AND TG_OP='UPDATE' AND
  (to_jsonb(NEW)-'lock_version')=(to_jsonb(OLD)-'lock_version')
  AND (to_jsonb(NEW)->>'lock_version')::integer=(to_jsonb(OLD)->>'lock_version')::integer+1 THEN RETURN NEW; END IF;
 IF TG_OP<>'INSERT' THEN
  old_parent:=(to_jsonb(OLD)->>TG_ARGV[0])::uuid;
  EXECUTE format('SELECT status::text FROM %I WHERE id=$1 FOR UPDATE',TG_ARGV[1]) INTO parent_status USING old_parent;
  IF parent_status IS NOT NULL AND NOT(parent_status=ANY(allowed)) THEN
   RAISE EXCEPTION 'Không sửa dòng thuộc phiên bản hoặc chứng từ đã chốt' USING ERRCODE='23514';
  END IF;
 END IF;
 IF TG_OP<>'DELETE' THEN
  parent_id:=(to_jsonb(NEW)->>TG_ARGV[0])::uuid;
  EXECUTE format('SELECT status::text FROM %I WHERE id=$1 FOR UPDATE',TG_ARGV[1]) INTO parent_status USING parent_id;
  IF parent_status IS NOT NULL AND NOT(parent_status=ANY(allowed)) THEN
   RAISE EXCEPTION 'Không thêm dòng vào phiên bản hoặc chứng từ đã chốt' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON ingredient_version_allergens FOR EACH ROW EXECUTE FUNCTION protect_closed_line('ingredient_version_id','ingredient_versions','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON dish_version_ingredients FOR EACH ROW EXECUTE FUNCTION protect_closed_line('dish_version_id','dish_versions','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON menu_version_meals FOR EACH ROW EXECUTE FUNCTION protect_closed_line('menu_version_id','menu_versions','DRAFT,NEEDS_CHANGES');
CREATE FUNCTION protect_menu_dish_line() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE meal_id uuid; v_status text;
BEGIN
 IF TG_OP<>'INSERT' THEN
  SELECT v.status::text INTO v_status FROM menu_version_meals m JOIN menu_versions v ON v.id=m.menu_version_id WHERE m.id=OLD.menu_version_meal_id FOR UPDATE OF v;
  IF v_status NOT IN ('DRAFT','NEEDS_CHANGES') THEN RAISE EXCEPTION 'Không sửa món của bản thực đơn đã gửi hoặc chốt' USING ERRCODE='23514'; END IF;
 END IF;
 IF TG_OP<>'DELETE' THEN
  SELECT v.status::text INTO v_status FROM menu_version_meals m JOIN menu_versions v ON v.id=m.menu_version_id WHERE m.id=NEW.menu_version_meal_id FOR UPDATE OF v;
  IF v_status NOT IN ('DRAFT','NEEDS_CHANGES') THEN RAISE EXCEPTION 'Không thêm món vào thực đơn đã gửi hoặc chốt' USING ERRCODE='23514'; END IF;
  RETURN NEW;
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON menu_version_dishes FOR EACH ROW EXECUTE FUNCTION protect_menu_dish_line();
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON meal_count_items FOR EACH ROW EXECUTE FUNCTION protect_closed_line('meal_count_version_id','meal_count_versions','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON portion_calculation_items FOR EACH ROW EXECUTE FUNCTION protect_closed_line('portion_calculation_id','portion_calculations','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON shopping_list_items FOR EACH ROW EXECUTE FUNCTION protect_closed_line('shopping_list_id','shopping_lists','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON stock_receipt_items FOR EACH ROW EXECUTE FUNCTION protect_closed_line('stock_receipt_id','stock_receipts','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON stock_issue_items FOR EACH ROW EXECUTE FUNCTION protect_closed_line('stock_issue_id','stock_issues','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON stock_return_items FOR EACH ROW EXECUTE FUNCTION protect_closed_line('stock_return_id','stock_returns','DRAFT');
CREATE TRIGGER closed_line BEFORE INSERT OR UPDATE OR DELETE ON stock_adjustment_items FOR EACH ROW EXECUTE FUNCTION protect_closed_line('stock_adjustment_id','stock_adjustments','DRAFT');

CREATE FUNCTION validate_menu_version() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE invalid_count integer;
BEGIN
 IF TG_OP='UPDATE' AND OLD.status IN ('APPROVED','PUBLISHED','ARCHIVED') THEN
  IF NEW.menu_id<>OLD.menu_id OR NEW.version_no<>OLD.version_no OR NEW.school_id<>OLD.school_id
   OR NEW.approved_by_id IS DISTINCT FROM OLD.approved_by_id OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
   OR NEW.created_by_id IS DISTINCT FROM OLD.created_by_id OR NEW.created_at<>OLD.created_at
   OR NEW.status NOT IN ('PUBLISHED','ARCHIVED') THEN
   RAISE EXCEPTION 'Không sửa bản đã duyệt; cần phiên bản thực đơn mới' USING ERRCODE='23514';
  END IF;
 END IF;
 IF NEW.status='NEEDS_CHANGES' AND length(trim(COALESCE(NEW.return_reason,'')))=0 THEN RAISE EXCEPTION 'Bản trả lại cần lý do' USING ERRCODE='23514'; END IF;
 IF NEW.status IN ('PENDING_APPROVAL','APPROVED','PUBLISHED') THEN
  IF NEW.needs_review THEN RAISE EXCEPTION 'Còn nội dung hoặc nguy cơ cần xác nhận' USING ERRCODE='23514'; END IF;
  IF NOT EXISTS(SELECT 1 FROM menu_version_meals WHERE menu_version_id=NEW.id) THEN RAISE EXCEPTION 'Chưa có bữa trong thực đơn' USING ERRCODE='23514'; END IF;
  IF EXISTS(SELECT 1 FROM menu_version_meals m WHERE m.menu_version_id=NEW.id AND NOT EXISTS(SELECT 1 FROM menu_version_dishes d WHERE d.menu_version_meal_id=m.id)) THEN RAISE EXCEPTION 'Bữa chưa có món' USING ERRCODE='23514'; END IF;
  SELECT count(*) INTO invalid_count FROM menu_version_meals m JOIN menu_version_dishes d ON d.menu_version_meal_id=m.id
   JOIN dish_versions v ON v.id=d.dish_version_id WHERE m.menu_version_id=NEW.id AND
   (v.status<>'RELEASED' OR NOT EXISTS(SELECT 1 FROM dish_version_ingredients di WHERE di.dish_version_id=v.id));
  IF invalid_count>0 THEN RAISE EXCEPTION 'Công thức chưa được chốt hoặc chưa có nguyên liệu' USING ERRCODE='23514'; END IF;
  IF EXISTS(SELECT 1 FROM menu_version_meals m JOIN menu_version_dishes d ON d.menu_version_meal_id=m.id
   JOIN dish_version_ingredients di ON di.dish_version_id=d.dish_version_id JOIN ingredient_versions i ON i.id=di.ingredient_version_id
   WHERE m.menu_version_id=NEW.id AND (di.edible_grams IS NULL OR i.status<>'RELEASED' OR i.energy_kcal IS NULL
    OR i.protein_grams IS NULL OR i.fat_grams IS NULL OR i.carb_grams IS NULL OR i.edible_ratio IS NULL
    OR i.allergen_knowledge='UNKNOWN' OR length(trim(COALESCE(i.nutrition_source,'')))=0)) THEN
    RAISE EXCEPTION 'Thiếu định lượng, dưỡng chất, nguồn hoặc thông tin dị ứng' USING ERRCODE='23514'; END IF;
  IF EXISTS(
   SELECT 1 FROM menu_version_meals vm JOIN menus root_menu ON root_menu.id=NEW.menu_id
   JOIN menu_version_dishes md ON md.menu_version_meal_id=vm.id
   JOIN dish_version_ingredients di ON di.dish_version_id=md.dish_version_id
   JOIN ingredient_version_allergens ia ON ia.ingredient_version_id=di.ingredient_version_id
   JOIN child_allergens ca ON ca.allergen_id=ia.allergen_id
   JOIN children child ON child.id=ca.child_id AND child.school_id=NEW.school_id
   WHERE vm.menu_version_id=NEW.id AND child.is_active
    AND (child.inactive_from IS NULL OR child.inactive_from>root_menu.service_date)
    AND EXISTS(SELECT 1 FROM enrollments e JOIN classrooms c ON c.id=e.classroom_id WHERE e.child_id=child.id
     AND c.age_group=root_menu.age_group AND e.starts_on<=root_menu.service_date AND (e.ends_on IS NULL OR e.ends_on>=root_menu.service_date))
    AND NOT EXISTS(SELECT 1 FROM special_meal_assignments s JOIN dish_versions replacement ON replacement.id=s.replacement_dish_version_id
     WHERE s.child_id=child.id AND s.menu_version_meal_id=vm.id AND s.status='CONFIRMED' AND replacement.status='RELEASED'
      AND NOT EXISTS(SELECT 1 FROM dish_version_ingredients ri JOIN ingredient_versions iv ON iv.id=ri.ingredient_version_id
       WHERE ri.dish_version_id=replacement.id AND (ri.edible_grams IS NULL OR iv.allergen_knowledge='UNKNOWN'))
      AND NOT EXISTS(SELECT 1 FROM dish_version_ingredients ri JOIN ingredient_version_allergens ra ON ra.ingredient_version_id=ri.ingredient_version_id
       JOIN child_allergens risk ON risk.allergen_id=ra.allergen_id WHERE ri.dish_version_id=replacement.id AND risk.child_id=child.id))
  ) THEN RAISE EXCEPTION 'Còn trẻ có thành phần nguy cơ chưa được xác nhận suất thay thế' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.status IN ('APPROVED','PUBLISHED') THEN
  IF NEW.approved_by_id IS NULL OR NEW.approved_at IS NULL OR NEW.approved_by_id=NEW.created_by_id OR
   NOT EXISTS(SELECT 1 FROM user_roles r JOIN users u ON u.id=r.user_id WHERE r.user_id=NEW.approved_by_id AND r.role_code='SCHOOL_ADMIN' AND u.is_active) THEN
   RAISE EXCEPTION 'Cần Ban giám hiệu khác người lập xác nhận duyệt' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.status='PUBLISHED' AND (NEW.published_by_id IS NULL OR NEW.published_at IS NULL) THEN RAISE EXCEPTION 'Cần người và thời điểm công bố' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_snapshot BEFORE INSERT OR UPDATE ON menu_versions FOR EACH ROW EXECUTE FUNCTION validate_menu_version();
CREATE TRIGGER closed_menu_delete BEFORE DELETE ON menu_versions FOR EACH ROW EXECUTE FUNCTION protect_closed_header('APPROVED,PUBLISHED,ARCHIVED');

CREATE FUNCTION validate_meal_count() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE regular_rows integer; special_rows integer; service_day date; meal_kind "MealType"; classroom uuid; expected_school uuid;
BEGIN
 IF NEW.status='CONFIRMED' THEN
  SELECT count(*) FILTER(WHERE special_meal_assignment_id IS NULL),count(*) FILTER(WHERE special_meal_assignment_id IS NOT NULL)
   INTO regular_rows,special_rows FROM meal_count_items WHERE meal_count_version_id=NEW.id;
  IF regular_rows<>NEW.regular_count OR special_rows<>NEW.special_count OR NEW.unmarked_count<>0 THEN
   RAISE EXCEPTION 'Số suất phải khớp danh sách trẻ đã điểm danh theo bữa' USING ERRCODE='23514'; END IF;
  SELECT service_date,meal_type,classroom_id,school_id INTO service_day,meal_kind,classroom,expected_school FROM meal_counts WHERE id=NEW.meal_count_id;
  IF NOT EXISTS(SELECT 1 FROM menu_version_meals vm JOIN menu_versions v ON v.id=vm.menu_version_id JOIN menus m ON m.id=v.menu_id
   JOIN classrooms c ON c.id=classroom WHERE vm.id=NEW.menu_version_meal_id AND vm.meal_type=meal_kind AND m.service_date=service_day
   AND m.age_group=c.age_group AND m.school_id=expected_school AND v.status IN ('APPROVED','PUBLISHED')) THEN
    RAISE EXCEPTION 'Bản thực đơn không khớp ngày, bữa, nhóm tuổi hoặc chưa được duyệt' USING ERRCODE='23514'; END IF;
  IF EXISTS(SELECT 1 FROM meal_count_items i WHERE i.meal_count_version_id=NEW.id AND
   NOT EXISTS(SELECT 1 FROM meal_attendance a WHERE a.child_id=i.child_id AND a.service_date=service_day AND a.meal_type=meal_kind
    AND a.classroom_id=classroom AND a.status='PRESENT')) THEN RAISE EXCEPTION 'Không chốt suất cho trẻ chưa có mặt theo bữa' USING ERRCODE='23514'; END IF;
  IF EXISTS(SELECT 1 FROM meal_count_items i JOIN special_meal_assignments s ON s.id=i.special_meal_assignment_id
   WHERE i.meal_count_version_id=NEW.id AND (s.child_id<>i.child_id OR s.menu_version_meal_id<>NEW.menu_version_meal_id OR s.status<>'CONFIRMED')) THEN
   RAISE EXCEPTION 'Suất thay thế chưa được xác nhận đúng trẻ và bữa' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_count BEFORE INSERT OR UPDATE ON meal_count_versions FOR EACH ROW EXECUTE FUNCTION validate_meal_count();

CREATE FUNCTION validate_consumption() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE attendance_row meal_attendance%ROWTYPE; meal_day date; meal_kind "MealType";
BEGIN
 SELECT * INTO attendance_row FROM meal_attendance WHERE id=NEW.meal_attendance_id;
 SELECT m.service_date,vm.meal_type INTO meal_day,meal_kind FROM menu_version_meals vm JOIN menu_versions v ON v.id=vm.menu_version_id JOIN menus m ON m.id=v.menu_id WHERE vm.id=NEW.menu_version_meal_id;
 IF attendance_row.child_id IS DISTINCT FROM NEW.child_id OR attendance_row.service_date IS DISTINCT FROM meal_day OR attendance_row.meal_type IS DISTINCT FROM meal_kind THEN
  RAISE EXCEPTION 'Ghi nhận ăn phải đúng trẻ, ngày và bữa đã điểm danh' USING ERRCODE='23514'; END IF;
 IF NEW.status<>'UNKNOWN' AND attendance_row.status<>'PRESENT' THEN RAISE EXCEPTION 'Không ghi mức ăn khi trẻ không có mặt' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_consumption BEFORE INSERT OR UPDATE ON meal_consumption FOR EACH ROW EXECUTE FUNCTION validate_consumption();

CREATE FUNCTION validate_absence_request() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM guardian_children g JOIN users u ON u.id=g.guardian_id
  WHERE g.guardian_id=NEW.guardian_id AND g.child_id=NEW.child_id AND g.school_id=NEW.school_id
   AND g.verified_at IS NOT NULL AND u.verified_at IS NOT NULL AND u.is_active) THEN
  RAISE EXCEPTION 'Phụ huynh và liên kết với trẻ chưa được xác minh' USING ERRCODE='23514';
 END IF;
 IF TG_OP='UPDATE' AND OLD.status<>'PENDING' THEN RAISE EXCEPTION 'Chỉ xử lý hoặc hủy yêu cầu còn chờ' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER absence_verification BEFORE INSERT OR UPDATE ON absence_requests FOR EACH ROW EXECUTE FUNCTION validate_absence_request();

-- Tồn vật lý từ chứng từ đã xác nhận; hao hụt đã thuộc phiếu xuất không bị trừ thêm.
CREATE FUNCTION inventory_balance(batch_id uuid, excluded_issue uuid DEFAULT NULL, excluded_return uuid DEFAULT NULL, excluded_adjustment uuid DEFAULT NULL)
RETURNS numeric LANGUAGE sql STABLE AS $$
 SELECT COALESCE((SELECT b.quantity_grams FROM stock_receipt_items b JOIN stock_receipts h ON h.id=b.stock_receipt_id WHERE b.id=batch_id AND h.status='CONFIRMED'),0)
 - COALESCE((SELECT sum(i.quantity_grams) FROM stock_issue_items i JOIN stock_issues h ON h.id=i.stock_issue_id WHERE i.receipt_item_id=batch_id AND h.status='CONFIRMED' AND h.id IS DISTINCT FROM excluded_issue),0)
 + COALESCE((SELECT sum(r.quantity_grams) FROM stock_return_items r JOIN stock_returns h ON h.id=r.stock_return_id JOIN stock_issue_items i ON i.id=r.source_issue_item_id WHERE i.receipt_item_id=batch_id AND h.status='CONFIRMED' AND h.id IS DISTINCT FROM excluded_return),0)
 + COALESCE((SELECT sum(CASE WHEN h.kind='CORRECTION_IN' THEN a.quantity_grams ELSE -a.quantity_grams END) FROM stock_adjustment_items a JOIN stock_adjustments h ON h.id=a.stock_adjustment_id WHERE a.receipt_item_id=batch_id AND h.status='CONFIRMED' AND h.kind<>'WASTE' AND h.id IS DISTINCT FROM excluded_adjustment),0)
$$;

-- Thay guard cũ bằng khóa và kiểm tra khi xác nhận chứng từ; dòng nháp chưa làm đổi tồn.
CREATE OR REPLACE FUNCTION check_stock_issue_balance() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION check_stock_receipt_balance() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;

CREATE FUNCTION confirm_stock_document() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE item record; batch stock_receipt_items%ROWTYPE; source_line stock_issue_items%ROWTYPE;
 available numeric; reserved numeric; returned numeric; lost numeric; parent_status text;
BEGIN
 IF NEW.status<>'CONFIRMED' OR (TG_OP='UPDATE' AND OLD.status='CONFIRMED') THEN RETURN NEW; END IF;
 IF NEW.confirmed_by_id IS NULL OR NEW.confirmed_at IS NULL THEN RAISE EXCEPTION 'Cần người và thời điểm xác nhận' USING ERRCODE='23514'; END IF;
 IF TG_TABLE_NAME='stock_receipts' THEN
  IF NOT EXISTS(SELECT 1 FROM stock_receipt_items WHERE stock_receipt_id=NEW.id) OR
   EXISTS(SELECT 1 FROM stock_receipt_items WHERE stock_receipt_id=NEW.id AND expires_on<NEW.received_at::date) THEN
   RAISE EXCEPTION 'Phiếu nhập trống hoặc lô hết hạn khi nhận' USING ERRCODE='23514'; END IF;
 ELSIF TG_TABLE_NAME='stock_issues' THEN
  IF NOT EXISTS(SELECT 1 FROM stock_issue_items WHERE stock_issue_id=NEW.id) THEN RAISE EXCEPTION 'Phiếu xuất chưa có dòng' USING ERRCODE='23514'; END IF;
  FOR item IN SELECT * FROM stock_issue_items WHERE stock_issue_id=NEW.id ORDER BY receipt_item_id LOOP
   UPDATE stock_receipt_items SET lock_version=lock_version+1 WHERE id=item.receipt_item_id RETURNING * INTO batch;
   SELECT status::text INTO parent_status FROM stock_receipts WHERE id=batch.stock_receipt_id;
   IF parent_status<>'CONFIRMED' OR batch.expires_on<NEW.issued_at::date THEN RAISE EXCEPTION 'Không xuất lô chưa xác nhận hoặc hết hạn' USING ERRCODE='23514'; END IF;
   available:=inventory_balance(batch.id,NEW.id);
   SELECT COALESCE(sum(quantity_grams),0) INTO reserved FROM inventory_reservations
    WHERE receipt_item_id=batch.id AND status='ACTIVE' AND meal_count_version_id IS DISTINCT FROM NEW.meal_count_version_id;
   IF item.quantity_grams>available-reserved THEN RAISE EXCEPTION 'Xuất vượt tồn khả dụng' USING ERRCODE='23514'; END IF;
  END LOOP;
 ELSIF TG_TABLE_NAME='stock_returns' THEN
  IF NOT EXISTS(SELECT 1 FROM stock_return_items WHERE stock_return_id=NEW.id) THEN RAISE EXCEPTION 'Phiếu trả chưa có dòng' USING ERRCODE='23514'; END IF;
  FOR item IN SELECT * FROM stock_return_items WHERE stock_return_id=NEW.id ORDER BY source_issue_item_id LOOP
   SELECT * INTO source_line FROM stock_issue_items WHERE id=item.source_issue_item_id;
   UPDATE stock_receipt_items SET lock_version=lock_version+1 WHERE id=source_line.receipt_item_id;
   IF source_line.stock_issue_id<>NEW.original_issue_id OR NOT EXISTS(SELECT 1 FROM stock_issues WHERE id=source_line.stock_issue_id AND status='CONFIRMED') THEN RAISE EXCEPTION 'Phiếu trả không khớp chứng từ xuất gốc' USING ERRCODE='23514'; END IF;
   SELECT COALESCE(sum(r.quantity_grams),0) INTO returned FROM stock_return_items r JOIN stock_returns h ON h.id=r.stock_return_id WHERE r.source_issue_item_id=source_line.id AND h.status='CONFIRMED' AND h.id<>NEW.id;
   SELECT COALESCE(sum(a.quantity_grams),0) INTO lost FROM stock_adjustment_items a JOIN stock_adjustments h ON h.id=a.stock_adjustment_id WHERE a.source_issue_item_id=source_line.id AND h.status='CONFIRMED' AND h.kind='WASTE';
   IF item.quantity_grams>source_line.quantity_grams-returned-lost THEN RAISE EXCEPTION 'Trả vượt lượng còn có thể trả của phiếu gốc' USING ERRCODE='23514'; END IF;
  END LOOP;
 ELSIF TG_TABLE_NAME='stock_adjustments' THEN
  IF NOT EXISTS(SELECT 1 FROM stock_adjustment_items WHERE stock_adjustment_id=NEW.id) THEN RAISE EXCEPTION 'Phiếu điều chỉnh chưa có dòng' USING ERRCODE='23514'; END IF;
  FOR item IN SELECT * FROM stock_adjustment_items WHERE stock_adjustment_id=NEW.id ORDER BY receipt_item_id LOOP
   UPDATE stock_receipt_items SET lock_version=lock_version+1 WHERE id=item.receipt_item_id;
   IF NOT EXISTS(SELECT 1 FROM stock_receipt_items b JOIN stock_receipts h ON h.id=b.stock_receipt_id WHERE b.id=item.receipt_item_id AND h.status='CONFIRMED') THEN
    RAISE EXCEPTION 'Chỉ điều chỉnh lô của phiếu nhập đã xác nhận' USING ERRCODE='23514'; END IF;
   IF NEW.kind='WASTE' THEN
    SELECT * INTO source_line FROM stock_issue_items WHERE id=item.source_issue_item_id;
    IF NOT FOUND OR source_line.receipt_item_id<>item.receipt_item_id OR NOT EXISTS(SELECT 1 FROM stock_issues WHERE id=source_line.stock_issue_id AND status='CONFIRMED') THEN
     RAISE EXCEPTION 'Hao hụt cần dòng xuất đã xác nhận đúng lô' USING ERRCODE='23514'; END IF;
    SELECT COALESCE(sum(r.quantity_grams),0) INTO returned FROM stock_return_items r JOIN stock_returns h ON h.id=r.stock_return_id WHERE r.source_issue_item_id=source_line.id AND h.status='CONFIRMED';
    SELECT COALESCE(sum(a.quantity_grams),0) INTO lost FROM stock_adjustment_items a JOIN stock_adjustments h ON h.id=a.stock_adjustment_id WHERE a.source_issue_item_id=source_line.id AND h.status='CONFIRMED' AND h.kind='WASTE' AND h.id<>NEW.id;
    IF item.quantity_grams>source_line.quantity_grams-returned-lost THEN RAISE EXCEPTION 'Hao hụt vượt lượng đã xuất còn lại' USING ERRCODE='23514'; END IF;
   ELSIF NEW.kind='CORRECTION_OUT' AND item.quantity_grams>inventory_balance(item.receipt_item_id,NULL,NULL,NEW.id) THEN RAISE EXCEPTION 'Điều chỉnh làm âm tồn' USING ERRCODE='23514'; END IF;
  END LOOP;
 END IF;
 RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['stock_receipts','stock_issues','stock_returns','stock_adjustments'] LOOP
  EXECUTE format('CREATE TRIGGER confirm_document BEFORE INSERT OR UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION confirm_stock_document()',t);
 END LOOP;
END $$;

CREATE FUNCTION validate_reservation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE batch stock_receipt_items%ROWTYPE; used numeric; service_day date;
BEGIN
 IF NEW.status='ACTIVE' THEN
  UPDATE stock_receipt_items SET lock_version=lock_version+1 WHERE id=NEW.receipt_item_id RETURNING * INTO batch;
  SELECT m.service_date INTO service_day FROM meal_count_versions v JOIN meal_counts m ON m.id=v.meal_count_id WHERE v.id=NEW.meal_count_version_id;
  SELECT COALESCE(sum(quantity_grams),0) INTO used FROM inventory_reservations WHERE receipt_item_id=NEW.receipt_item_id AND status='ACTIVE' AND id<>NEW.id;
  IF NOT EXISTS(SELECT 1 FROM stock_receipts WHERE id=batch.stock_receipt_id AND status='CONFIRMED') OR batch.expires_on<service_day OR NEW.quantity_grams>inventory_balance(batch.id)-used THEN
   RAISE EXCEPTION 'Không giữ chỗ lô chưa xác nhận, hết hạn hoặc quá tồn' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER reserve_inventory BEFORE INSERT OR UPDATE ON inventory_reservations FOR EACH ROW EXECUTE FUNCTION validate_reservation();

CREATE FUNCTION validate_kitchen_usage() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE source_quantity numeric; source_count uuid; production_count uuid;
BEGIN
 SELECT i.quantity_grams,h.meal_count_version_id INTO source_quantity,source_count FROM stock_issue_items i JOIN stock_issues h ON h.id=i.stock_issue_id WHERE i.id=NEW.source_issue_item_id AND h.status='CONFIRMED';
 SELECT meal_count_version_id INTO production_count FROM kitchen_production WHERE id=NEW.kitchen_production_id;
 IF source_quantity IS NULL OR (source_count IS NOT NULL AND source_count<>production_count) OR NEW.used_grams+NEW.returned_grams+NEW.waste_grams>source_quantity THEN
  RAISE EXCEPTION 'Lượng dùng, trả và hao hụt phải khớp chứng từ gốc và bữa' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER kitchen_usage_guard BEFORE INSERT OR UPDATE ON kitchen_usage FOR EACH ROW EXECUTE FUNCTION validate_kitchen_usage();

COMMIT;
