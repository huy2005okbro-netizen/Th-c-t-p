# Thiết kế cơ sở dữ liệu NutriNest — Buổi 3

## Căn cứ và phạm vi

Đã kiểm tra thư mục dự án, mã nguồn và các nhánh remote hiện có. Tại thời điểm thực hiện **không có tệp `Dac_ta_chi_tiet_NutriNest.docx` trong dự án**. Đây là thiết kế nền tảng theo mục tiêu quản lý khẩu phần ăn trẻ mầm non và sáu vai trò người dùng đã xác nhận. Chưa thể khẳng định đối chiếu đầy đủ với tài liệu DOCX chưa có trên máy.

Thiết kế gồm **31 bảng nghiệp vụ, 48 quan hệ khóa ngoại**, bảy enum và hai migration. Bảng kỹ thuật `_prisma_migrations` do Prisma quản lý không tính vào 31 bảng nghiệp vụ. [ERD](ERD.md), [nguồn Mermaid](nutrinest-erd.mmd), [từ điển cột đầy đủ](TU-DIEN-COT.md).

Sáu vai trò:

| Mã | Tên | Phạm vi nghiệp vụ dự kiến |
| --- | --- | --- |
| `SYSTEM_ADMIN` | Quản trị hệ thống | Quản lý hệ thống và danh mục chung |
| `SCHOOL_ADMIN` | Ban giám hiệu | Quản lý trường, duyệt thực đơn, báo cáo |
| `NUTRITIONIST` | Chuyên viên dinh dưỡng | Nguyên liệu, công thức, ngưỡng dinh dưỡng, lập thực đơn |
| `KITCHEN_STAFF` | Nhân viên bếp | Chế biến, nhà cung cấp, nhập và xuất kho |
| `TEACHER` | Giáo viên | Lớp học, điểm danh, tình hình ăn và số đo của trẻ |
| `PARENT` | Phụ huynh | Theo dõi trẻ được liên kết, phản hồi bữa ăn |

Buổi 3 tạo mô hình và dữ liệu vai trò; **chưa triển khai đăng nhập hoặc bộ kiểm soát quyền truy cập API**. Không có API công khai trả thông tin trẻ, phụ huynh, số đo sức khỏe hay mật khẩu.

## Quy ước dữ liệu

- Khóa chính là UUID, trừ danh mục vai trò dùng enum làm khóa và các bảng nối dùng khóa ghép. Dùng `snake_case` trong PostgreSQL, `camelCase` trong Prisma.
- Mỗi tài khoản thuộc tối đa một trường; quản trị hệ thống có thể không thuộc trường. Một tài khoản có nhiều vai trò qua `user_roles`. Nhu cầu tài khoản phục vụ nhiều trường sẽ cần bổ sung mô hình thành viên ở buổi sau.
- Khóa ngoại ghép chứa `school_id` bảo đảm trẻ, lớp, nhân viên, thực đơn, nhà cung cấp và chứng từ có liên quan thuộc cùng trường.
- Danh mục nguyên liệu, dị ứng và ngưỡng dinh dưỡng được dùng chung giữa các trường; công thức món, thực đơn và kho theo từng trường.
- Ngày học, ngày sinh, ngày thực đơn dùng PostgreSQL `DATE`. Thời điểm sự kiện dùng `TIMESTAMPTZ`, trả về UTC qua API; giao diện có thể đổi về giờ địa phương.
- Khối lượng nguyên liệu và kho tính bằng **gram**. Dinh dưỡng nguyên liệu tính trên **100 gram phần ăn được**. `edible_ratio` nằm trong khoảng `(0, 1]`.
- `yield_grams` là khối lượng thành phẩm của một công thức cơ sở; `portion_factor` nhân quy mô công thức khi đưa vào bữa ăn. Dinh dưỡng dự kiến có thể tính bằng tổng `quantity_grams × edible_ratio × chất dinh dưỡng / 100`, rồi nhân hệ số khẩu phần. Chưa triển khai bộ tính khẩu phần trong Buổi 3.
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
| `attendance` | Điểm danh một lần/trẻ/ngày, ghi lớp và trạng thái có mặt/vắng. |
| `meal_records` | Tỷ lệ ăn thực tế 0–100% của từng trẻ trong một bữa. |
| `growth_records` | Cân nặng, chiều cao theo ngày đo và người ghi nhận. |
| `suppliers` | Nhà cung cấp thực phẩm của từng trường. |
| `stock_receipts` | Phiếu nhập: nhà cung cấp, người nhận, thời điểm và mã phiếu. |
| `stock_receipt_items` | Dòng nhập/lô: nguyên liệu, số lượng, đơn giá, hạn dùng. |
| `stock_issues` | Phiếu xuất: người xuất, thời điểm và thực đơn tùy chọn. |
| `stock_issue_items` | Dòng xuất theo lô; khóa ngoại bảo đảm đúng trường và đúng nguyên liệu của lô nhập. |
| `feedback` | Phản hồi phụ huynh theo trẻ và thực đơn; bắt buộc đã có quan hệ phụ huynh–trẻ. |
| `audit_logs` | Nhật ký thao tác, đối tượng và dữ liệu bổ sung; không ghi mật khẩu/token vào `details`. |

## Ràng buộc và bảo toàn dữ liệu

- Các bảng nghiệp vụ có khóa chính, khóa ngoại và chỉ mục phục vụ quan hệ; phần lớn dùng `ON DELETE RESTRICT` để không xóa dây chuyền hồ sơ. Ngoại lệ `audit_logs.actor_id` dùng `SET NULL` nếu tài khoản đủ điều kiện bị xóa.
- Email duy nhất, có thêm chỉ mục `lower(email)` để ngăn trùng do khác hoa/thường. Mã tự nhiên như trường, nguyên liệu, năm học, phiếu kho được đặt UNIQUE phù hợp với phạm vi.
- CHECK cho ngày kết thúc không trước ngày bắt đầu; sức chứa, lượng nguyên liệu, khối lượng thành phẩm, chiều cao và cân nặng dương; chất dinh dưỡng và đơn giá không âm; tỷ lệ ăn 0–100%; đánh giá 1–5.
- Một trẻ tối đa một phân lớp chưa kết thúc, một người giám hộ chính; một lớp tối đa một giáo viên chính, nhờ chỉ mục UNIQUE có điều kiện.
- Thực đơn `APPROVED` phải có người duyệt và thời điểm duyệt; người duyệt khác người lập. Phân quyền ai được duyệt sẽ do lớp xác thực/ủy quyền ở buổi sau thực hiện.
- Trigger khóa dòng lô nhập và kiểm tra tổng lượng xuất. Không được xuất quá lượng nhập, hoặc giảm lượng nhập xuống dưới lượng đã xuất. Lượng tồn được suy ra từ tổng nhập trừ tổng xuất, không lưu một số dư dễ sai lệch riêng.
- Các CHECK, chỉ mục điều kiện và trigger nằm trong migration `20261223000200_rang_buoc_nghiep_vu`. Khi thay schema cần giữ các ràng buộc SQL này; không thay migration đã áp dụng trên máy khác.
- Không dùng `prisma migrate reset`, không drop database, không truncate hay xóa dữ liệu để chạy seed. `migrate deploy` chỉ áp dụng migration chưa chạy. Nếu database có bảng nhưng chưa được quản lý migration, cần kiểm tra và lập baseline trước; không ép reset.
- Seed chạy một giao dịch, dùng các mã mẫu ổn định và `upsert` với `update: {}`. Chạy lại không thay dữ liệu đã có; nếu gặp xung đột dữ liệu, giao dịch thất bại và hoàn tác.

Các quy tắc cần lớp nghiệp vụ bổ sung: kiểm tra quyền sáu vai trò, hiệu lực phân lớp theo ngày, sức chứa theo số trẻ đang học, các khoảng phân lớp lịch sử không giao nhau, tự cảnh báo dị ứng và hạn dùng, tính khẩu phần và đối chiếu tiêu chuẩn dinh dưỡng. Buổi 3 chưa triển khai các luồng nghiệp vụ này.

## Kết nối NestJS

`DatabaseModule` cung cấp `PrismaService` dùng `@prisma/adapter-pg`. Kết nối được khởi tạo khi ứng dụng chạy, giới hạn pool năm kết nối, có thời gian chờ và đóng khi tắt ứng dụng.

Prisma CLI/Client/adapter được giữ cùng phiên bản 7.10.1. `overrides` tại package gốc và lockfile ghim `effect` 3.22.6, `mysql2` 3.27.0 để thay các phụ thuộc CLI có cảnh báo bảo mật. Runtime ứng dụng dùng PostgreSQL; `mysql2` chỉ là phụ thuộc gián tiếp của công cụ Prisma. Đã cài lại bằng `npm ci`; dùng lockfile trong Git để tái lập đúng dependency tree.

- `GET /api/health`: giữ thông tin health Buổi 1, bổ sung `database.status = up` sau truy vấn `SELECT 1` thật.
- `GET /api/health/database`: chỉ kiểm tra kết nối PostgreSQL. Trả HTTP 503 với thông báo chung nếu truy vấn thất bại; không trả URL, người dùng hoặc mật khẩu database.
- `GET /api/roles`: đọc sáu vai trò qua Prisma, trả mã, tên tiếng Việt và mô tả. Không trả dữ liệu tài khoản.

Tất cả cấu hình nhạy cảm ở `apps/api/.env` bị Git bỏ qua. `DATABASE_URL` mẫu trong Git chỉ chứa `CHANGE_ME`. Khi nhập mật khẩu vào URL, phải mã hóa ký tự đặc biệt; ví dụ ký tự `@` thành `%40`. Seed tự tạo mật khẩu tài khoản mẫu ngẫu nhiên vào `SEED_DEMO_PASSWORD` trong `.env`; mỗi tài khoản lưu hash scrypt với salt riêng. Nếu đặt mật khẩu mẫu mới sau khi seed, các tài khoản đã tồn tại không bị đổi mật khẩu.

Tài liệu kỹ thuật tham khảo: [Prisma PostgreSQL](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql), [Prisma Config](https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference), [Prisma seed](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding).
