# Biểu đồ hoạt động NutriNest

Mở [NutriNest.drawio](NutriNest.drawio) bằng draw.io để chỉnh sửa từng trang. Khi làm báo cáo Word, chọn **Chèn → Ảnh → Thiết bị này** và dùng ảnh PNG gốc bên dưới.

Mỗi cột cho biết người hoặc thành phần thực hiện bước đó. Đọc từ chấm tròn đặc theo chiều mũi tên đến vòng tròn có chấm ở giữa. Hình thoi màu vàng biểu thị quyết định, nhãn trong ngoặc vuông cho biết điều kiện đi theo từng nhánh. Hình thoi nhỏ nối các nhánh trở lại cùng một luồng.

## 01 · Quy trình quản lý bữa ăn

**Theo đặc tả.** Biểu đồ mô tả một ngày phục vụ cho một nhóm tuổi. Ban giám hiệu duyệt thực đơn hoặc trả lại kèm lý do để nhân viên dinh dưỡng sửa và gửi lại. Sau khi thực đơn được công bố, quy trình đi qua báo nghỉ, chốt suất, dự trù, chế biến và ghi nhận mức ăn của trẻ.

Một số bước, gồm công bố thực đơn và chốt suất, vẫn thuộc phạm vi thiết kế. Quản trị viên quản lý hồ sơ ở biểu đồ 03 và không tham gia phê duyệt thực đơn.

![Biểu đồ quản lý bữa ăn theo đặc tả](01-quy-trinh-bua-an.png)

## 02 · Đăng nhập và phân quyền

**Chức năng hiện có.** Sáu vai trò dùng chung quy trình xác thực. Sau đăng nhập, Web hiển thị menu theo vai trò. Máy chủ kiểm tra quyền và phạm vi dữ liệu khi nhận yêu cầu API. Đăng xuất thu hồi phiên.

| Vai trò | Ví dụ về phạm vi truy cập |
| --- | --- |
| Quản trị viên (`ADMIN`) | Quản lý hồ sơ trong trường |
| Ban giám hiệu (`PRINCIPAL`) | Duyệt hoặc trả lại thực đơn chờ duyệt |
| Nhân viên dinh dưỡng (`NUTRITIONIST`) | Xem nguyên liệu, món ăn và thực đơn |
| Nhân viên nhà bếp (`KITCHEN`) | Xem thực đơn đã duyệt và kho |
| Giáo viên (`TEACHER`) | Điểm danh và ghi mức ăn trong lớp được phân công |
| Phụ huynh (`PARENT`) | Xem thông tin của trẻ đã liên kết |

![Biểu đồ đăng nhập, kiểm tra quyền và đăng xuất](02-dang-nhap-phan-quyen.png)

## 03 · Quản lý hồ sơ

**Chức năng hiện có.** Quản trị viên tra cứu hoặc thay đổi hồ sơ lớp, trẻ, phụ huynh, liên kết phụ huynh–trẻ và dị ứng. Các thao tác khả dụng tùy loại hồ sơ. Nếu dữ liệu chưa hợp lệ, người dùng nhận lý do và có thể sửa rồi gửi lại. Xem [quy tắc quản lý hồ sơ](../HO-SO.md).

![Biểu đồ tra cứu và cập nhật hồ sơ](03-quan-ly-ho-so.png)
