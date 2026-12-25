# API đọc cho bảng điều khiển sáu vai trò

Mốc Backend ngày 25/12/2026. Tận dụng Prisma, schema, phiên và guard hiện có; không thay đổi dữ liệu hoặc migration.

- `GET /api/bang-dieu-khien/:vai-tro`: tổng quan, số liệu đếm thật và danh mục chức năng.
- `GET /api/bang-dieu-khien/:vai-tro/:chuc-nang`: bảng dữ liệu phân trang, tối đa 20 dòng/trang; trả nhãn tiếng Việt và `readOnly: true`.
- Vai trò đường dẫn: `quan-tri`, `ban-giam-hieu`, `dinh-duong`, `nha-bep`, `giao-vien`, `phu-huynh`. Mỗi đường dẫn yêu cầu đúng vai trò được gán trong phiên; không tự cấp quyền của vai trò khác cho ADMIN.
- Bộ lọc: `page`, `q`; `childId`/`classroomId` chỉ dùng ở các màn lớp–trẻ phù hợp. Mã ngoài phạm vi trả 404, bộ lọc không hợp lệ trả 400, vai trò không đủ trả 403, không đăng nhập trả 401.
- Giáo viên: chỉ lớp có liên kết phân công; trẻ đang có phân lớp trong phạm vi đó. Báo nghỉ, điểm danh, chốt suất và tình trạng ăn đều truy vấn trong phạm vi được phép.
- Phụ huynh: liên kết người giám hộ và tài khoản phải được xác minh. Chỉ xem tình trạng ăn có cờ chia sẻ, thực đơn đã công bố cho lớp của trẻ và thông báo đúng người nhận. Không trả ghi chú y tế, nội dung nhật ký tự do, token hoặc hash.
- Các vai trò theo trường không có `schoolId` bị từ chối; không dùng bộ lọc rỗng để mở dữ liệu toàn cục. ADMIN hệ thống không thuộc trường được xem dữ liệu quản trị chung.
- Kho tính từ chứng từ đã xác nhận, phần trả và điều chỉnh; trừ giữ chỗ khỏi khả dụng, không trừ hao hụt nằm trong phiếu xuất lần hai. Giá/dưỡng chất thiếu giữ nguyên, không đổi thành 0.
- Màn duyệt, điểm danh, báo nghỉ, chốt suất, kiểm thực… hiện cung cấp dữ liệu đọc; không có thao tác ghi được giả lập. Báo cáo hiện chỉ tổng hợp trạng thái phiên bản thực đơn.

`npm run test:dashboard` đã đạt **12/12 nhóm**: sáu tổng quan, 27 danh mục, 30 cặp truy cập chéo, đổi mã lớp/trẻ, liên kết chưa xác minh/đã xác minh, ẩn dữ liệu chưa chia sẻ, phân trang, bộ lọc sai và tài khoản không thuộc trường. Bài thử tạo fixture riêng rồi dọn đúng fixture; không khóa/sửa tài khoản mẫu hoặc dữ liệu có sẵn.
