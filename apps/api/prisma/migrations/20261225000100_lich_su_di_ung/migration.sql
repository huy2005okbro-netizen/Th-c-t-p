BEGIN;
CREATE TABLE "allergy_revisions" (
  "id" UUID PRIMARY KEY,
  "child_id" UUID NOT NULL REFERENCES "children"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "allergen_id" UUID NOT NULL REFERENCES "allergens"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "actor_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "recorded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "action" VARCHAR(10) NOT NULL CHECK ("action" IN ('UPDATE','DELETE')),
  "severity" "AllergySeverity" NOT NULL,
  "notes" TEXT,
  "source" VARCHAR(500),
  "confirmed_at" TIMESTAMPTZ(3),
  "confirmed_by_id" UUID,
  "reason" VARCHAR(500),
  CHECK ("action" <> 'DELETE' OR length(trim(coalesce("reason",''))) > 0)
);
CREATE INDEX "allergy_revisions_child_id_recorded_at_idx" ON "allergy_revisions"("child_id","recorded_at");
CREATE INDEX "allergy_revisions_allergen_id_idx" ON "allergy_revisions"("allergen_id");
CREATE INDEX "allergy_revisions_actor_id_idx" ON "allergy_revisions"("actor_id");
CREATE TRIGGER historical_append_only BEFORE UPDATE OR DELETE ON "allergy_revisions"
  FOR EACH ROW EXECUTE FUNCTION reject_historical_edit();
COMMIT;
