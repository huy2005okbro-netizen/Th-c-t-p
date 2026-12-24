-- Chỉ thêm cột mới; không đổi email, mật khẩu, vai trò hay dữ liệu cũ.
BEGIN;
ALTER TABLE "users" ADD COLUMN "username" VARCHAR(64);
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
-- Chỉ mục email không phân biệt hoa/thường đã có từ migration gốc.
ALTER TABLE "users" ADD CONSTRAINT "users_username_format" CHECK (
  "username" IS NULL OR "username" ~ '^[a-z0-9][a-z0-9._-]{2,63}$'
);
UPDATE "users" SET "username" = split_part("email", '@', 1)
WHERE "email" IN ('quantri@nutrinest.test', 'bangiamhieu@nutrinest.test',
  'dinhduong@nutrinest.test', 'nhanvienbep@nutrinest.test',
  'giaovien@nutrinest.test', 'phuhuynh@nutrinest.test');
COMMIT;
