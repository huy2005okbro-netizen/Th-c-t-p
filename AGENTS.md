# Quy tắc làm việc với NutriNest

- Nhánh chính duy nhất là `main`. Tiếp tục mọi công việc, commit và push lên `main`; không tự tạo nhánh theo buổi như `codex/buoi-4`, `codex/buoi-5` hoặc nhánh mới tương tự. `main` là nhánh cần dùng làm mặc định trên GitHub.
- Tự tạo commit tiếng Việt và push ở từng mốc hoàn chỉnh đã kiểm thử; không cần đợi kết thúc buổi hoặc hỏi lại cho các mốc đã được giao. Kiểm tra thay đổi và quét bí mật trước commit/push. Khi push bị chặn do xác thực, giữ commit cục bộ, báo rõ và tiếp tục push sau khi kết nối được khôi phục.
- Giữ nguyên dữ liệu và lịch sử Git. Không force push, reset để bỏ commit, reset database hoặc ghi đè công việc chưa gộp.
- Khi gộp nhánh, xác nhận toàn bộ commit nguồn đã nằm trong nhánh chính. Chỉ xóa nhánh nguồn sau khi kiểm thử và push thành công, đồng thời xác minh remote chứa commit đã gộp.
- Giữ các nhánh có công việc chưa gộp hoặc chưa được xác minh trên remote. Phạm vi hợp nhất vào `main` bao gồm cả công việc đăng nhập Buổi 5; giữ nguyên toàn bộ commit nguồn và các báo cáo lịch sử.
- Không đưa `.env`, mật khẩu, token, dump database hoặc baseline dữ liệu vào Git. Dùng các tệp `.env.example` cho hướng dẫn.
- Đọc hướng dẫn bổ sung trong `apps/web/AGENTS.md` trước khi sửa mã Web.
