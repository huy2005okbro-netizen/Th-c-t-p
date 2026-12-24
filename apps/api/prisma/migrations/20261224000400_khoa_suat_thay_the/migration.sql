BEGIN;

CREATE FUNCTION validate_special_meal_recipe() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.status<>'CONFIRMED' THEN RETURN NEW; END IF;
 IF NOT EXISTS(SELECT 1 FROM user_roles r JOIN users u ON u.id=r.user_id
  WHERE r.user_id=NEW.confirmed_by_id AND r.role_code='NUTRITIONIST' AND u.is_active) THEN
  RAISE EXCEPTION 'Suất thay thế cần người phụ trách dinh dưỡng xác nhận' USING ERRCODE='23514';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM dish_versions d WHERE d.id=NEW.replacement_dish_version_id AND d.status='RELEASED')
  OR NOT EXISTS(SELECT 1 FROM dish_version_ingredients WHERE dish_version_id=NEW.replacement_dish_version_id) THEN
  RAISE EXCEPTION 'Công thức thay thế chưa phát hành hoặc chưa có nguyên liệu' USING ERRCODE='23514';
 END IF;
 IF EXISTS(SELECT 1 FROM dish_version_ingredients d JOIN ingredient_versions i ON i.id=d.ingredient_version_id
  WHERE d.dish_version_id=NEW.replacement_dish_version_id AND
   (d.edible_grams IS NULL OR i.status<>'RELEASED' OR i.energy_kcal IS NULL OR i.protein_grams IS NULL
    OR i.fat_grams IS NULL OR i.carb_grams IS NULL OR i.edible_ratio IS NULL OR i.allergen_knowledge='UNKNOWN'
    OR length(trim(COALESCE(i.nutrition_source,'')))=0)) THEN
  RAISE EXCEPTION 'Công thức thay thế còn thiếu dữ liệu nguồn hoặc định lượng' USING ERRCODE='23514';
 END IF;
 IF EXISTS(SELECT 1 FROM dish_version_ingredients d JOIN ingredient_version_allergens a ON a.ingredient_version_id=d.ingredient_version_id
  JOIN child_allergens c ON c.allergen_id=a.allergen_id WHERE d.dish_version_id=NEW.replacement_dish_version_id AND c.child_id=NEW.child_id) THEN
  RAISE EXCEPTION 'Công thức thay thế còn thành phần nguy cơ đã biết của trẻ' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_special_recipe BEFORE INSERT OR UPDATE ON special_meal_assignments
 FOR EACH ROW EXECUTE FUNCTION validate_special_meal_recipe();
CREATE TRIGGER closed_special_assignment BEFORE UPDATE OR DELETE ON special_meal_assignments
 FOR EACH ROW EXECUTE FUNCTION protect_closed_header('CONFIRMED');

COMMIT;
