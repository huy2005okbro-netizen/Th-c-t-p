# Thiết kế cơ sở dữ liệu NutriNest — Buổi 3

## Căn cứ và phạm vi

Đã đọc tài liệu người dùng cung cấp **`Dac_ta_chi_tiet_NutriNest.docx` — phiên bản đề xuất 2.0, ngày 23/12/2026** và đối chiếu các mục FR01–FR15, quy tắc dữ liệu ở mục 8 cùng AT01–AT09. SHA-256 của tệp nguồn: `C9B24D0B87949B955F746B2C675E0574046A49758D663A50B25948421889BEEC`.

Tài liệu là đặc tả đích. Mô tả trong tài liệu rằng mã tuần 1 đã có đăng nhập/phân quyền không được coi là kết quả kiểm tra repository: mã hiện có mới cung cấp Web, health, danh mục vai trò và nền dữ liệu. Lần cập nhật này tiếp tục **phần cơ sở dữ liệu Buổi 3**, không đánh dấu các màn hình Web/Mobile hay API nghiệp vụ là đã hoàn thành. [Bảng đối chiếu FR/AT](DOI-CHIEU-DAC-TA.md) phân biệt rõ dữ liệu, ràng buộc và phần ứng dụng còn lại.

Thiết kế hiện gồm **68 bảng nghiệp vụ, 186 quan hệ khóa ngoại**, 24 enum và bảy migration sau Buổi 5. Giữ nguyên 31 bảng gốc, thêm 37 bảng và các cột cần thiết. Migration mới chỉ thêm `users.username` nullable, UNIQUE và CHECK chữ thường; tận dụng chỉ mục email không phân biệt hoa/thường đã có. Bảng kỹ thuật `_prisma_migrations` không tính vào 68 bảng nghiệp vụ. [ERD](ERD.md), [nguồn Mermaid](nutrinest-erd.mmd), [từ điển cột đầy đủ](TU-DIEN-COT.md).

Sáu vai trò:

| Mã | Tên | Phạm vi nghiệp vụ dự kiến |
| --- | --- | --- |
| `SYSTEM_ADMIN` | Quản trị hệ thống | Quản lý hệ thống và danh mục chung |
| `SCHOOL_ADMIN` | Ban giám hiệu | Quản lý trường, duyệt thực đơn, báo cáo |
| `NUTRITIONIST` | Chuyên viên dinh dưỡng | Nguyên liệu, công thức, ngưỡng dinh dưỡng, lập thực đơn |
| `KITCHEN_STAFF` | Nhân viên bếp | Chế biến, nhà cung cấp, nhập và xuất kho |
| `TEACHER` | Giáo viên | Lớp học, điểm danh, tình hình ăn và số đo của trẻ |
| `PARENT` | Phụ huynh | Theo dõi trẻ được liên kết, phản hồi bữa ăn |

Buổi 3 tạo mô hình và dữ liệu vai trò. [Buổi 5](../BUOI-5.md) đã bổ sung đăng nhập/đăng xuất, cookie HttpOnly, phiên băm trong `user_sessions`, guard mặc định và danh sách tài khoản chỉ dành cho ADMIN. API xác thực ánh xạ `SYSTEM_ADMIN → ADMIN`, `SCHOOL_ADMIN → PRINCIPAL`, `KITCHEN_STAFF → KITCHEN`; dữ liệu enum gốc giữ nguyên. Không có API công khai trả thông tin trẻ, phụ huynh, số đo sức khỏe hay mật khẩu; kiểm tra phạm vi lớp/trẻ sẽ bổ sung cùng API nghiệp vụ.

## Quy ước dữ liệu

- Khóa chính là UUID, trừ danh mục vai trò dùng enum làm khóa và các bảng nối dùng khóa ghép. Dùng `snake_case` trong PostgreSQL, `camelCase` trong Prisma.
- Phạm vi sản phẩm theo đặc tả là **một trường, nhiều lớp và nhóm tuổi**. Giữ bảng `schools` và các khóa ghép của mã hiện có để tránh mất dữ liệu; việc này không đồng nghĩa đã triển khai sản phẩm quản lý đa trường. Mỗi tài khoản thuộc tối đa một trường, quản trị hệ thống có thể không thuộc trường; một tài khoản có nhiều vai trò qua `user_roles`.
- Khóa ngoại ghép chứa `school_id` bảo đảm trẻ, lớp, nhân viên, thực đơn, nhà cung cấp và chứng từ có liên quan thuộc cùng trường.
- Danh mục nguyên liệu, dị ứng và ngưỡng dinh dưỡng được dùng chung giữa các trường; công thức món, thực đơn và kho theo từng trường.
- Ngày học, ngày sinh, ngày thực đơn dùng PostgreSQL `DATE`. Thời điểm sự kiện dùng `TIMESTAMPTZ`, trả về UTC qua API; giao diện có thể đổi về giờ địa phương.
- Khối lượng kho tính bằng **gram mua/nhập/xuất**. `dish_version_ingredients.edible_grams` là **gram phần ăn được mỗi suất** theo FR05; dinh dưỡng tính trên **100 gram phần ăn được**. Hệ số phần ăn được lớn hơn 0 và không quá 1, hoặc `NULL` nếu chưa biết.
- Nhu cầu phần ăn được = gram/suất × số suất. Lượng mua = phần ăn được ÷ hệ số phần ăn được. Dưỡng chất = phần ăn được ÷ 100 × dưỡng chất/100 g. **Không nhân hệ số lần nữa vào công thức vốn đã dùng phần ăn được.** Mô hình cũ `dish_ingredients` được giữ để tương thích; migration chuyển sang bản chụp bằng lượng cũ × hệ số đã biết, giữ `NULL` nếu thiếu hệ số.
- Dữ liệu thiếu dùng `NULL`, khác với giá trị 0 đã biết; bỏ các mặc định 0 cho dưỡng chất mới. `allergen_knowledge=UNKNOWN` khác với danh sách đã được khai báo đầy đủ. Giá/nguồn thiếu làm bản tính chưa hoàn chỉnh. Hàm Decimal trong `src/nutrition/portion-math.ts` chỉ cung cấp phép tính định lượng, chưa phải API lập khẩu phần có phân quyền.
- Đơn giá kho là đồng Việt Nam trên **kg**, lưu `DECIMAL`; các phép tính khối lượng và tiền không dựa trên số thực nhị phân của JavaScript.
- Mọi hồ sơ mẫu, số đo, giá tiền, thành phần dinh dưỡng và ngưỡng dinh dưỡng đều là **dữ liệu giả định để kiểm thử**, không phải tiêu chuẩn y tế hay khuyến nghị ăn uống.

## Giải thích các bảng

| Bảng | Mục đích và quan hệ chính |
| --- | --- |
| `roles` | Sáu vai trò; `code` là khóa chính. |
| `schools` | Trường mầm non; mã trường duy nhất, thông tin liên hệ, trạng thái. |
| `users` | Tài khoản, trường tùy chọn, email duy nhất và mật khẩu đã băm; không lưu mật khẩu thuần. |
| `user_roles` | Quan hệ nhiều–nhiều tài khoản và vai trò; khóa chính `(user_id, role_code)`. |
| `academic_years` | Năm học theo trường, ngày bắt đầu/kết thúc; tên duy nhất trong trường. |
| `classrooms` | Lớp thuộc trường và năm học, nhóm tuổi và sức chứa. |
| `classroom_teachers` | Phân công giáo viên vào lớp; đánh dấu giáo viên phụ trách chính. |
| `children` | Hồ sơ trẻ, ngày sinh, giới tính, ghi chú sức khỏe; mã trẻ duy nhất trong trường. |
| `enrollments` | Lịch sử phân lớp của trẻ, có ngày bắt đầu và kết thúc. |
| `guardian_children` | Quan hệ nhiều–nhiều phụ huynh và trẻ, loại quan hệ, người liên hệ chính. |
| `allergens` | Danh mục chất gây dị ứng dùng chung. |
| `child_allergens` | Dị ứng và mức độ của từng trẻ. |
| `ingredients` | Danh mục nguyên liệu, thành phần dinh dưỡng/100 g và tỷ lệ ăn được. |
| `ingredient_allergens` | Liên kết nguyên liệu với các chất gây dị ứng. |
| `dishes` | Công thức món ăn của trường, khối lượng thành phẩm, hướng dẫn chế biến. |
| `dish_ingredients` | Nguyên liệu và khối lượng của công thức; khóa ghép món–nguyên liệu. |
| `nutrition_standards` | Ngưỡng theo nhóm tuổi và ngày hiệu lực, có trường ghi nguồn. Bản seed được đánh dấu giả định. |
| `menus` | Thực đơn theo trường/ngày/nhóm tuổi; người lập, người duyệt và trạng thái. |
| `menu_meals` | Các bữa sáng, trưa, xế, tối trong thực đơn; mỗi loại bữa tối đa một lần/thực đơn. |
| `menu_dishes` | Món của từng bữa, hệ số khẩu phần; khóa ngoại bảo đảm cùng trường. |
| `menu_classrooms` | Gán thực đơn cho lớp; khóa ngoại ghép bắt buộc cùng trường **và cùng nhóm tuổi**. |
| `attendance` | Điểm danh cả ngày của mô hình cũ, giữ nguyên lịch sử; không tự suy thành điểm danh mọi bữa. |
| `meal_records` | Tỷ lệ ăn 0–100% của mô hình cũ. Luồng mới dùng `meal_consumption` với phiên bản bữa và lịch sử. |
| `growth_records` | Cân nặng, chiều cao theo ngày đo và người ghi nhận. |
| `suppliers` | Nhà cung cấp thực phẩm của từng trường. |
| `stock_receipts` | Phiếu nhập: nhà cung cấp, người nhận, thời điểm và mã phiếu. |
| `stock_receipt_items` | Dòng nhập/lô: nguyên liệu, số lượng, đơn giá, hạn dùng. |
| `stock_issues` | Phiếu xuất: người xuất, thời điểm và thực đơn tùy chọn. |
| `stock_issue_items` | Dòng xuất theo lô; khóa ngoại bảo đảm đúng trường và đúng nguyên liệu của lô nhập. |
| `feedback` | Phản hồi phụ huynh theo trẻ và thực đơn; bắt buộc đã có quan hệ phụ huynh–trẻ. |
| `audit_logs` | Nhật ký thao tác, đối tượng và dữ liệu bổ sung; không ghi mật khẩu/token vào `details`. |

37 bảng bổ sung theo đặc tả:

| Bảng | Vai trò trong mô hình |
| --- | --- |
| `age_groups` | Danh mục nhóm tuổi gắn với enum cũ; giới hạn tháng tuổi để trống tới khi xác nhận. |
| `school_policies` | Phiên bản cấu hình giờ chốt, biểu mẫu kiểm thực, thời hạn lưu mẫu; không tự đặt các giá trị này. |
| `user_sessions` | Hash phiên, thời hạn và thu hồi; chưa tạo API đăng nhập. |
| `child_diets` | Chế độ ăn theo ngày hiệu lực, nguồn và người xác nhận. |
| `ingredient_versions` | Dưỡng chất, hệ số, nguồn và thông tin dị ứng của từng bản chụp nguyên liệu. |
| `ingredient_version_allergens` | Chất gây dị ứng của đúng phiên bản nguyên liệu. |
| `dish_versions` | Công thức theo phiên bản, hướng dẫn và khối lượng thành phẩm. |
| `dish_version_ingredients` | Gram phần ăn được/suất và phiên bản nguyên liệu đã ghim. |
| `menu_versions` | Nháp, chờ duyệt, cần chỉnh sửa, đã duyệt, đã công bố và lưu trữ; giữ lịch sử. |
| `menu_version_meals` | Bữa thuộc đúng phiên bản thực đơn, không chỉ thực đơn gốc. |
| `menu_version_dishes` | Món/công thức đã ghim của từng bữa phiên bản. |
| `menu_approvals` | Lịch sử gửi, duyệt, trả lại và công bố; chỉ bổ sung. |
| `special_meal_assignments` | Suất thay thế theo trẻ/bữa, người xác nhận và ghi nhận xử lý tiếp xúc chéo. |
| `meal_attendance` | Trạng thái điểm danh theo trẻ, ngày, lớp và bữa; có trạng thái chưa điểm danh. |
| `attendance_revisions` | Lịch sử người/thời gian/lý do thay đổi điểm danh. |
| `absence_requests` | Báo nghỉ theo bữa, xác nhận/từ chối/hủy, sau giờ chốt và khóa chống trùng đang hiệu lực. |
| `meal_counts` | Định danh bảng chốt theo lớp/ngày/bữa. |
| `meal_count_versions` | Phiên bản số suất, chênh lệch, lý do, người chốt và xác nhận đã xem của bếp. |
| `meal_count_items` | Trẻ thực sự thuộc bản chốt và suất thường/thay thế; không đếm từ tổng trẻ của lớp. |
| `portion_calculations` | Bản tính gắn với phiên bản chốt và thực đơn, có trạng thái dữ liệu hoàn chỉnh. |
| `portion_calculation_items` | Định lượng/dưỡng chất/giá theo nhóm suất và phiên bản nguyên liệu; thiếu dữ liệu giữ NULL. |
| `meal_consumption` | Ăn hết, ăn một phần, bỏ bữa hoặc chưa biết; liên kết điểm danh và bữa phiên bản. |
| `meal_consumption_revisions` | Lịch sử điều chỉnh tình trạng ăn, người và thời gian. |
| `shopping_lists` | Phiếu đi chợ theo bản tính/phiên bản; phiếu mua không làm tăng tồn. |
| `shopping_list_items` | Nhu cầu, tồn khả dụng tại lúc tính, lượng mua, giá/nguồn và lý do điều chỉnh. |
| `inventory_reservations` | Giữ chỗ lô cho bữa khác, giải phóng hoặc ghi nhận đã dùng. |
| `stock_returns` | Chứng từ trả kho liên kết phiếu xuất gốc, có trạng thái và khóa chống trùng. |
| `stock_return_items` | Lượng trả của từng dòng xuất gốc; không vượt lượng còn có thể trả. |
| `stock_adjustments` | Hao hụt hoặc điều chỉnh tăng/giảm có lý do và người xác nhận. |
| `stock_adjustment_items` | Lô, nguyên liệu, dòng xuất gốc nếu hao hụt và lượng điều chỉnh. |
| `kitchen_production` | Bữa cần chuẩn bị theo bản chốt, tiến độ, hoàn thành và ghi nhận thay đổi. |
| `kitchen_usage` | Lượng thực dùng, trả và hao hụt của dòng xuất; không tự tạo bút toán trừ kho lần hai. |
| `food_inspections` | Các bước kiểm thực, biểu mẫu, kết quả, người kiểm tra và xử lý khi không đạt. |
| `food_samples` | Mẫu theo bữa/món, vị trí, thời gian lưu, kế hoạch hủy và người/thời điểm hủy thực tế. |
| `notifications` | Sự kiện, nội dung tối thiểu và đối tượng cần mở lại theo quyền. |
| `notification_recipients` | Người nhận, giao và đã đọc; tách khỏi nội dung sự kiện. |
| `idempotency_requests` | Người/route/khóa yêu cầu, hash nội dung và kết quả; nền cho cơ chế chống xử lý lặp tại API. |

## Ràng buộc và bảo toàn dữ liệu

- Các bảng nghiệp vụ có khóa chính, khóa ngoại và chỉ mục phục vụ quan hệ; phần lớn dùng `ON DELETE RESTRICT` để không xóa dây chuyền hồ sơ. Ngoại lệ `audit_logs.actor_id` dùng `SET NULL` nếu tài khoản đủ điều kiện bị xóa.
- Email duy nhất, có thêm chỉ mục `lower(email)` để ngăn trùng do khác hoa/thường. Mã tự nhiên như trường, nguyên liệu, năm học, phiếu kho được đặt UNIQUE phù hợp với phạm vi.
- CHECK cho ngày kết thúc không trước ngày bắt đầu; sức chứa, lượng nguyên liệu, khối lượng thành phẩm, chiều cao và cân nặng dương; chất dinh dưỡng và đơn giá không âm; tỷ lệ ăn 0–100%; đánh giá 1–5.
- Một trẻ tối đa một phân lớp chưa kết thúc, một người giám hộ chính; một lớp tối đa một giáo viên chính, nhờ chỉ mục UNIQUE có điều kiện.
- Thực đơn `APPROVED` phải có người duyệt và thời điểm duyệt; người duyệt khác người lập. Phân quyền ai được duyệt sẽ do lớp xác thực/ủy quyền ở buổi sau thực hiện.
- Trigger khóa dòng lô nhập và kiểm tra tổng lượng xuất. Không được xuất quá lượng nhập, hoặc giảm lượng nhập xuống dưới lượng đã xuất. Lượng tồn được suy ra từ tổng nhập trừ tổng xuất, không lưu một số dư dễ sai lệch riêng.
- Giữ nguyên hai migration ngày 23/12. Bốn migration ngày 24/12 bổ sung enum, bảng/backfill và các ràng buộc theo đặc tả, bao gồm khóa suất thay thế đã xác nhận. Enum mới được commit riêng trước khi dùng làm mặc định. Không sửa checksum migration đã áp dụng.
- Không dùng `prisma migrate reset`, không drop database, không truncate hay xóa dữ liệu để chạy seed. `migrate deploy` chỉ áp dụng migration chưa chạy. Nếu database có bảng nhưng chưa được quản lý migration, cần kiểm tra và lập baseline trước; không ép reset.
- Seed chạy một giao dịch, dùng mã mẫu ổn định và tìm trước khi tạo, không chèn lại vào nội dung đã chốt. Lần nâng cấp chỉ bổ sung metadata mới cho fixture; không thay giá trị cột cũ. Chạy lại không thay dữ liệu đã tồn tại; nếu gặp xung đột, giao dịch thất bại và hoàn tác.

Luồng mới thêm các kiểm soát ở database:

- Bản công thức/nguồn đã phát hành và nội dung thực đơn đã duyệt không được sửa trực tiếp. Công bố là trạng thái riêng; mỗi thực đơn có tối đa một bản đang công bố. Bản kế thừa cần rà soát không tự được công bố.
- Khi gửi/duyệt, từ chối công thức thiếu định lượng, dưỡng chất bắt buộc, nguồn hoặc thông tin dị ứng. Thành phần nguy cơ đã biết phải có suất thay thế được người phụ trách dinh dưỡng xác nhận đúng trẻ/bữa, kèm ghi nhận tiếp xúc chéo; công thức thay thế cũng phải đủ dữ liệu và không có thành phần nguy cơ đã biết của trẻ. Suất thay thế đã xác nhận giữ bất biến để không làm đổi nguồn của bản chốt. Phần mềm không tự kết luận an toàn thực phẩm.
- Người duyệt thực đơn phải có vai trò Ban giám hiệu và khác người lập. Quyền công bố cụ thể vẫn cần nhà trường xác nhận và triển khai tại lớp API.
- Chốt suất tham chiếu đúng ngày, bữa và nhóm tuổi; số lượng phải khớp danh sách trẻ có mặt theo bữa và phương án thay thế. Thay đổi sau chốt tạo bản mới có lý do/chênh lệch; không tự đảo phiếu xuất.
- Yêu cầu nghỉ chờ không tự giảm suất; khóa UNIQUE có điều kiện ngăn trùng yêu cầu đang hiệu lực. Yêu cầu chỉ xử lý/hủy khi còn chờ, liên kết phụ huynh và tài khoản phải được xác minh.
- Phiếu kho nháp không đổi tồn. Xác nhận mới cập nhật số liệu tồn suy ra từ chứng từ. Dòng đã xác nhận không sửa trực tiếp. Lô hết hạn hoặc tồn không đủ/đã giữ chỗ bị từ chối.
- Lượng trả không vượt phiếu gốc sau khi trừ trả/hao hụt đã xác nhận. Hao hụt đã nằm trong lượng xuất không bị trừ kho/chi phí thêm lần nữa. Điều chỉnh tăng/giảm là chứng từ riêng.
- Khóa dòng và tăng `stock_receipt_items.lock_version` ngăn hai giao dịch cùng dùng một tồn, kể cả khi cần retry ở REPEATABLE READ. Các header gắn trigger `require_next_revision` từ chối ghi revision cũ bằng SQLSTATE 40001; lớp API vẫn phải dùng kiểm tra phiên bản và giao dịch phù hợp.
- Kiểm thực không đạt không thể xác nhận nếu thiếu hướng xử lý/người phụ trách. Mẫu chỉ chuyển sang đã hủy khi có người và thời điểm thực hiện; không chạy tác vụ tự hủy theo thời gian dự kiến.

Các phần còn cần lớp API/giao diện: xác thực và kiểm tra phạm vi từng yêu cầu, xử lý giờ chốt theo chính sách đã xác nhận, giao dịch ghi nhật ký/thông báo, phản hồi kết quả cũ khi retry, bộ tính đầy đủ mọi nguyên liệu, lựa chọn lô FEFO, báo cáo/xuất theo quyền, Mobile và quyết định chuyên môn của trường. Các bảng và ràng buộc Buổi 3 không thay thế việc triển khai/kiểm thử các luồng này.

## Kết nối NestJS

`DatabaseModule` cung cấp `PrismaService` dùng `@prisma/adapter-pg`. Kết nối được khởi tạo khi ứng dụng chạy, giới hạn pool năm kết nối, có thời gian chờ và đóng khi tắt ứng dụng.

Prisma CLI/Client/adapter được giữ cùng phiên bản 7.10.1. `overrides` tại package gốc và lockfile ghim `effect` 3.22.6, `mysql2` 3.27.0 để thay các phụ thuộc CLI có cảnh báo bảo mật. Runtime ứng dụng dùng PostgreSQL; `mysql2` chỉ là phụ thuộc gián tiếp của công cụ Prisma. Đã cài lại bằng `npm ci`; dùng lockfile trong Git để tái lập đúng dependency tree.

- `GET /api/health`: giữ thông tin health Buổi 1, bổ sung `database.status = up` sau truy vấn `SELECT 1` thật.
- `GET /api/health/database`: chỉ kiểm tra kết nối PostgreSQL. Trả HTTP 503 với thông báo chung nếu truy vấn thất bại; không trả URL, người dùng hoặc mật khẩu database.
- `GET /api/roles`: đọc sáu vai trò qua Prisma, trả mã, tên tiếng Việt và mô tả. Không trả dữ liệu tài khoản.

Tất cả cấu hình nhạy cảm ở `apps/api/.env` bị Git bỏ qua. `DATABASE_URL` mẫu trong Git chỉ chứa `CHANGE_ME`. Khi nhập mật khẩu vào URL, phải mã hóa ký tự đặc biệt; ví dụ ký tự `@` thành `%40`. Seed tự tạo mật khẩu tài khoản mẫu ngẫu nhiên vào `SEED_DEMO_PASSWORD` trong `.env`; mỗi tài khoản lưu hash scrypt với salt riêng. Nếu đặt mật khẩu mẫu mới sau khi seed, các tài khoản đã tồn tại không bị đổi mật khẩu.

Tài liệu kỹ thuật tham khảo: [Prisma PostgreSQL](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql), [Prisma Config](https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference), [Prisma seed](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding).
