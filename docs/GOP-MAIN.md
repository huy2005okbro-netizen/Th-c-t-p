# Hợp nhất NutriNest vào main

Ngày thực hiện: 24/12/2026. Người dùng yêu cầu chỉ dùng một nhánh chính `main`, tự commit tiếng Việt và push theo từng mốc đã kiểm thử, không chờ hết buổi.

## Nội dung hợp nhất

- Kế thừa nhánh `codex/buoi-1` tại `7d9e500`, trong đó đã gộp đủ Buổi 1 và hai commit Buổi 3 `d4a73e4`, `c523bc9`.
- Gộp thêm `codex/buoi-5` tại `3acb338`: đăng nhập, đăng xuất, phiên PostgreSQL, sáu vai trò và các bài kiểm thử.
- Giữ nguyên commit và lịch sử hai phía; merge có hai cha. Không force push, squash hoặc reset dữ liệu.
- Chỉ README xung đột ở lệnh clone và hướng dẫn nhánh. Đã giữ đầy đủ nội dung Buổi 5, đổi hướng dẫn về `main` và giữ liên kết báo cáo Buổi 3.
- [AGENTS.md](../AGENTS.md) và [README](../README.md) ghi quy tắc làm việc trên `main`, tự commit/push khi hoàn thành một mốc đã kiểm thử. Không tự tạo nhánh theo buổi mới.
- Các báo cáo Buổi 1/3/5 và báo cáo gộp trước được giữ làm lịch sử. Tên nhánh trong các báo cáo đó phản ánh thời điểm thực hiện; quy trình hiện hành dùng `main`.

## Kiểm thử và dữ liệu

Đã sao lưu bằng `pg_dump` trước khi kiểm thử tại `backups/gop-main/`, kiểm tra archive bằng `pg_restore --list`. Thư mục sao lưu bị Git bỏ qua. Schema có 68 bảng, 186 khóa ngoại và bảy migration, khớp phần dữ liệu lẫn đăng nhập.

| Kiểm tra | Kết quả |
| --- | --- |
| Build Web/Backend | Thành công |
| TypeScript Web/Backend/công cụ | Thành công |
| Xác thực sáu vai trò | 20/20 nhóm |
| Database/ràng buộc/seed | 21/21 nhóm |
| Đối chiếu đặc tả | 34/34 nhóm |
| HTTP/API/CORS | 10/10 nhóm |
| Edge desktop/mobile | 14/14 bài, gồm đăng nhập và dashboard |

Đối chiếu sau kiểm thử xác nhận **218 bản ghi gốc của 68 bảng giữ nguyên toàn bộ giá trị**. Chỉ phát sinh thêm bốn bản ghi lịch sử phiên hợp lệ từ các bài đăng nhập trình duyệt. Các fixture tài khoản thử khóa/đổi quyền đã được dọn. Không reset database hoặc đổi mật khẩu mẫu.

[Metadata kiểm thử/checksum](minh-chung/main/ket-qua.json) không chứa mật khẩu hoặc token. Thông tin đăng nhập GitHub do Git Credential Manager quản lý; dự án chỉ cấu hình tên tài khoản để chọn đúng credential đã có. Không đưa credential vào mã nguồn, README, log hay `.env.example`.

## Phát hành và dọn nhánh

Push `main` bằng quyền sẵn có, đặt `main` làm mặc định GitHub, xác minh commit remote khớp local và toàn bộ commit nguồn là tổ tiên của `main`. Chỉ sau khi đủ các điều kiện này mới xóa các nhánh cũ đã gộp; lịch sử vẫn được giữ trên `main`.

Các mốc tiếp theo thực hiện trực tiếp trên `main`: hoàn thiện thay đổi, chạy kiểm tra phù hợp, quét bí mật, commit tiếng Việt và push. Nếu có lỗi xác thực hoặc remote thay đổi đồng thời, giữ commit an toàn trên máy và xử lý trước khi dọn nhánh; không force push.

Đã push commit hợp nhất **`7109d32`**, đặt mặc định GitHub thành **`main`** bằng API và xác minh remote HEAD trỏ đúng commit. Sau khi xác nhận mọi commit nguồn là tổ tiên của `main`, đã xóa `codex/buoi-1`, `codex/buoi-3` trên remote và dọn ba nhánh cũ cục bộ, gồm `codex/buoi-5` chưa từng được push riêng. Repository hiện chỉ còn nhánh `main`; toàn bộ lịch sử được giữ nguyên.

[Minh chứng nhánh mặc định và dọn nhánh](minh-chung/main/github.json) ghi nhận trạng thái tại commit hợp nhất; commit tài liệu xác nhận được tạo và push tiếp theo trên chính `main`.
