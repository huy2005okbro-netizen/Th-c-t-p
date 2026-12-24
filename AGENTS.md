# Quy tắc làm việc với NutriNest

- Nhánh chính đang dùng và nhánh mặc định GitHub là `codex/buoi-1`. Tiếp tục công việc, commit và push lên nhánh này; không tự tạo nhánh theo buổi như `codex/buoi-4`, `codex/buoi-5` hoặc nhánh mới tương tự.
- Tạo commit tiếng Việt ở từng mốc hoàn chỉnh đã kiểm thử; không cần đợi kết thúc buổi. Kiểm tra thay đổi và quét bí mật trước commit/push.
- Giữ nguyên dữ liệu và lịch sử Git. Không force push, reset để bỏ commit, reset database hoặc ghi đè công việc chưa gộp.
- Khi gộp nhánh, xác nhận toàn bộ commit nguồn đã nằm trong nhánh chính. Chỉ xóa nhánh nguồn sau khi kiểm thử và push thành công, đồng thời xác minh remote chứa commit đã gộp.
- Giữ các nhánh có công việc chưa gộp. Công việc đăng nhập Buổi 5 hiện được lưu ở `codex/buoi-5`; yêu cầu gộp Buổi 3 không tự bao gồm commit Buổi 5.
- Không đưa `.env`, mật khẩu, token, dump database hoặc baseline dữ liệu vào Git. Dùng các tệp `.env.example` cho hướng dẫn.
- Đọc hướng dẫn bổ sung trong `apps/web/AGENTS.md` trước khi sửa mã Web.
