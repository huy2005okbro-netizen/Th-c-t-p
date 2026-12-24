# Đối chiếu đặc tả NutriNest 2.0 với cơ sở dữ liệu Buổi 3

Nguồn: `Dac_ta_chi_tiet_NutriNest.docx`, phiên bản đề xuất 2.0 ngày 23/12/2026, người dùng cung cấp ngày 24/12/2026. Đã đọc 350 đoạn văn và đối chiếu toàn bộ FR01–FR15 cùng mục 8 và AT01–AT09. Không sửa hoặc đưa tệp Word gốc trong Downloads lên GitHub.

Đây là bảng đối chiếu **phần dữ liệu Buổi 3**. Có bảng/ràng buộc hoặc kiểm thử SQL không đồng nghĩa API, màn hình và ứng dụng Mobile tương ứng đã hoàn tất. Nội dung trong tài liệu mô tả hiện trạng tuần 1 được kiểm chứng lại bằng repository, không dùng làm xác nhận rằng đăng nhập/phân quyền đã có.

## Đối chiếu FR01–FR15

Cập nhật ứng dụng sau Buổi 3: [Buổi 5](../BUOI-5.md) triển khai phần xác thực FR01; các chức năng CRUD quản trị tài khoản và nghiệp vụ khác vẫn thuộc giai đoạn tiếp theo.

| Mã | Phần dữ liệu đã bổ sung/đối chiếu | Ràng buộc hoặc kiểm thử hiện có | Phần ứng dụng còn lại |
| --- | --- | --- | --- |
| FR01 | `users`, username bổ sung ở Buổi 5, `roles`, `user_roles`, `user_sessions`, `audit_logs` | Buổi 5: email/username, scrypt cũ, cookie HttpOnly, thu hồi phiên, khóa/hết hạn, giới hạn thử sai và quyền từng request; ADMIN xem danh sách tài khoản | Tạo/sửa/khóa tài khoản qua API/Web, bảo vệ quản trị viên cuối cùng trong thao tác cập nhật, audit thao tác quản trị, khôi phục mật khẩu qua kênh xác minh; Mobile |
| FR02 | Lớp, trẻ, người giám hộ, lịch sử phân lớp, `child_diets`, metadata xác nhận dị ứng và liên kết | FK ghép theo trường, giữ lịch sử, chặn xóa đang tham chiếu, ngày hiệu lực | CRUD, xác minh qua kênh của trường, kiểm tra chuyển lớp theo nghiệp vụ và sức chứa |
| FR03 | `meal_attendance`, `attendance_revisions`, `meal_counts`, `meal_count_versions`, `meal_count_items` | Theo từng bữa; chặn trùng trẻ trong bản chốt; số suất khớp trẻ có mặt và suất riêng; chốt rồi không sửa nội dung | API/giao diện điểm danh, xử lý giờ chốt, ghi revision/nhật ký/thông báo trong một giao dịch |
| FR04 | Nguyên liệu, nguồn, đơn vị chuẩn, nhóm, `ingredient_versions`, `ingredient_version_allergens` | Dữ liệu thiếu là NULL; UNKNOWN khác với danh sách dị ứng đã khai báo; nguồn chụp bất biến | Nhập dữ liệu thành phần, xác minh nguồn và giao diện cảnh báo thiếu |
| FR05 | `dish_versions`, `dish_version_ingredients`, ảnh/hướng dẫn/nhóm bữa | Gram phần ăn được/suất; ghim đúng phiên bản nguyên liệu; công thức phát hành không sửa | Thư viện món, phát hành phiên bản qua API, tính toàn bộ thành phần/giá và so sánh bản cũ |
| FR06 | `menu_versions`, `menu_version_meals`, `menu_version_dishes`, `menu_approvals` | Trả lại cần lý do; người duyệt là Ban giám hiệu khác người lập; công bố là trạng thái riêng; không sửa nội dung đã duyệt | Lịch tuần, sao chép tuần, quyền công bố theo cấu hình, luồng công bố/thu hồi và thông báo |
| FR07 | `special_meal_assignments`, mục tiêu DAY/MEAL, `portion_calculations` và các dòng | Hàm Decimal đúng ví dụ 25×60=1500, 23×60÷0,8=1725; NULL không thành 0; nguy cơ dị ứng phải có phương án được xác nhận | API tính đầy đủ cả thực đơn, chọn mục tiêu đã được chuyên môn xác nhận, xử lý tiếp xúc chéo thực tế |
| FR08 | `kitchen_production`, `kitchen_usage`, bản chốt được ghim, xác nhận bếp đã xem | Lượng dùng + trả + hao hụt không vượt dòng xuất đã xác nhận; không tự trừ kho lần hai | Điều hành bếp, tiến độ, giao dịch hoàn thành và thông báo thay đổi sau chốt |
| FR09 | `meal_consumption`, `meal_consumption_revisions`, trạng thái hết/một phần/bỏ/chưa biết, cờ chia sẻ | Chỉ ghi mức ăn khi điểm danh bữa tương ứng có mặt; lịch sử chỉ bổ sung | Giao diện giáo viên/phụ huynh, lọc dữ liệu theo liên kết và chia sẻ đúng quyền |
| FR10 | Giá lô từ chứng từ, dòng dự trù có nguồn/giá nullable, `notifications`, `notification_recipients` | Tồn/chi phí trừ phần trả đã xác nhận; hao hụt đã xuất không cộng hai lần; không chia chi phí cho 0; thông báo mẫu không chứa hồ sơ trẻ | Tổng hợp chi phí, giao thông báo thực tế, kiểm tra quyền khi mở liên kết |
| FR11 | `absence_requests`, trạng thái, bữa/ngày, lý do, người xử lý, cờ sau giờ chốt | UNIQUE có điều kiện cho PENDING/APPROVED; chỉ hủy/xử lý yêu cầu chờ; yêu cầu chờ không tự giảm suất; liên kết đã xác minh | API duyệt/từ chối theo lớp, chính sách giờ chốt, chênh lệch và xác nhận của bếp |
| FR12 | `shopping_lists`, `shopping_list_items`, bản tính nguồn, phiên bản, `inventory_reservations` | Ví dụ 1380−400=980, không mua âm, điều chỉnh cần lý do, phiếu mua không tăng tồn | Dự trù đầy đủ mọi nguyên liệu, FEFO và phân bổ tồn, xuất phiếu theo quyền |
| FR13 | Phiếu nhập/xuất có DRAFT/CONFIRMED, mã chống lặp; `stock_returns`, `stock_adjustments` và các dòng | Chỉ chứng từ xác nhận đổi tồn; chặn hết hạn/vượt tồn/sửa đã chốt/trả vượt nguồn; khóa lô và chống xung đột khi xuất đồng thời | API chứng từ, trả lại kết quả cũ khi retry, phân quyền người xác nhận và báo cáo giá |
| FR14 | `food_inspections`, `food_samples`, biểu mẫu/cấu hình trường nullable | Không xác nhận kiểm thực thiếu thông tin; FAIL cần hướng xử lý/người phụ trách; mẫu không tự hủy theo giờ dự kiến | Trường xác nhận biểu mẫu/thời hạn/trách nhiệm; giao diện và xuất sổ theo quyền |
| FR15 | Nguồn dữ liệu báo cáo có phiên bản, bữa, chứng từ, người/thời điểm; nhật ký xuất có thể ghi trong `audit_logs` | Dữ liệu gốc truy vết được; công thức định lượng và chi phí nền đã kiểm thử | API/bộ lọc, phân trang, báo cáo tổng hợp và xuất Excel/PDF theo quyền |

## Đối chiếu các nhóm bảng ở mục 8.1

Tên bảng trong đặc tả là đề xuất; giữ tên và lịch sử hiện có theo mục 8.1/8.3:

| Tên trong đặc tả | Tên thực tế hoặc cách biểu diễn |
| --- | --- |
| `parent_children` | `guardian_children`; thêm metadata xác minh, giữ PK cũ |
| `child_allergies` | `child_allergens`; thêm người/thời điểm/nguồn xác nhận |
| `age_groups` | Bảng `age_groups` gắn với enum nhóm tuổi đã dùng |
| `nutrition_targets` | `nutrition_standards`, có kỳ DAY/MEAL, bữa, hiệu lực và xác nhận |
| `dish_ingredients` theo phiên bản | `dish_version_ingredients`; `dish_ingredients` cũ giữ để tương thích |
| `menu_meals`, `menu_meal_dishes` theo phiên bản | `menu_version_meals`, `menu_version_dishes`; bảng cũ giữ lịch sử |
| `inventory_batches` | `stock_receipt_items`: mỗi dòng nhập xác định một lô, có mã lô/hạn/giá và khóa ghép; không tạo bảng lô trùng nguồn |
| `meal_consumption` | Bảng mới cùng `meal_consumption_revisions`; giữ `meal_records` cũ |
| Phiên bản chốt suất | `meal_counts`, `meal_count_versions`, `meal_count_items` |
| Trả và điều chỉnh kho | Header/dòng riêng, tham chiếu chứng từ xuất và lô gốc |

## Phạm vi nghiệm thu AT

- **AT01:** đã có dữ liệu vai trò/liên kết/FK theo trường; chưa nghiệm thu ACL qua API vì API nghiệp vụ và đăng nhập chưa được triển khai.
- **AT02:** các phép tính Decimal và tách nhóm suất được kiểm thử; chưa nghiệm thu toàn bộ màn hình/API lập khẩu phần.
- **AT03:** SQL chặn thiếu dữ liệu, nguy cơ dị ứng chưa có thay thế được xác nhận, thiếu lý do trả lại; phụ huynh chưa có API thực đơn để nghiệm thu quyền công bố.
- **AT04:** bản chụp công thức/nguyên liệu và thực đơn bất biến, phiên bản mới giữ nguồn cũ; thông báo công bố/luồng UI còn lại.
- **AT05:** dữ liệu yêu cầu nghỉ, số suất, phiên bản/chênh lệch và nhận thay đổi đã có; API giao dịch chốt/điều chỉnh còn lại.
- **AT06:** công thức dự trù, giữ chỗ, hạn dùng và nguồn bản tính đã có; chọn FEFO và bộ tính đầy đủ mọi dòng còn lại.
- **AT07:** xác nhận kho và các ràng buộc đã thử bằng SQL; hai kịch bản đồng thời chỉ commit trên database kiểm thử riêng. API retry phải trả kết quả đã có dựa trên khóa lưu trong schema, không chỉ trả lỗi unique.
- **AT08:** cấu trúc kiểm thực/lưu mẫu và nguồn chi phí đã có; xuất Excel/PDF, bộ lọc và quyền cần phần ứng dụng.
- **AT09:** Web health hiện có tiếp tục hoạt động; chưa có ứng dụng React Native, nên không kết luận đồng bộ Web–Mobile đã đạt.

## Những nội dung không tự suy ra từ đặc tả

Giờ chốt suất, nhóm tuổi theo tháng, quyền công bố, biểu mẫu và thời hạn lưu mẫu, mục tiêu dinh dưỡng, chính sách lưu giữ dữ liệu đều cần nhà trường xác nhận. Các trường cấu hình giữ NULL/chưa xác nhận khi chưa có quyết định. Dữ liệu demo không phải tiêu chuẩn dinh dưỡng, an toàn thực phẩm hoặc hồ sơ trẻ thật.
