# API bảng điều khiển sáu vai trò

Dùng Prisma, phiên và guard hiện có. Không thay đổi schema, migration hoặc mã vai trò. Xem bảng menu trong [README](../README.md).

- `GET /api/bang-dieu-khien/:vai-tro`: tổng quan, số liệu đếm thật và danh mục chức năng.
- `GET /api/bang-dieu-khien/:vai-tro/:chuc-nang`: bảng dữ liệu phân trang, tối đa 20 dòng/trang; trả nhãn tiếng Việt. Những mục hỗ trợ cập nhật có `readOnly: false` và thông tin `action` theo dòng. Máy chủ kiểm tra lại điều kiện khi ghi.
- Vai trò đường dẫn: `quan-tri`, `ban-giam-hieu`, `dinh-duong`, `nha-bep`, `giao-vien`, `phu-huynh`. Mỗi đường dẫn yêu cầu đúng vai trò được gán trong phiên; không tự cấp quyền của vai trò khác cho ADMIN.
- Bộ lọc: `page`, `q`; `childId`/`classroomId` chỉ dùng ở các màn lớp–trẻ phù hợp. Mã ngoài phạm vi trả 404, bộ lọc không hợp lệ trả 400, vai trò không đủ trả 403, không đăng nhập trả 401.
- Giáo viên: chỉ lớp có liên kết phân công; trẻ đang có phân lớp trong phạm vi đó. Báo nghỉ, điểm danh, chốt suất và tình trạng ăn đều truy vấn trong phạm vi được phép.
- Phụ huynh: liên kết người giám hộ và tài khoản phải được xác minh. Chỉ xem tình trạng ăn có cờ chia sẻ, thực đơn đã công bố cho lớp của trẻ và thông báo đúng người nhận. Không trả ghi chú y tế, nội dung nhật ký tự do, token hoặc hash.
- Các vai trò theo trường không có `schoolId` bị từ chối; không dùng bộ lọc rỗng để mở dữ liệu toàn cục. ADMIN hệ thống không thuộc trường được xem dữ liệu quản trị chung.
- Kho tính từ chứng từ đã xác nhận, phần trả và điều chỉnh; trừ giữ chỗ khỏi khả dụng, không trừ hao hụt nằm trong phiếu xuất lần hai. Giá/dưỡng chất thiếu giữ nguyên, không đổi thành 0.
- Quản trị viên tra cứu liên kết ở `quan-tri/lien-ket-phu-huynh-tre`. Nhà bếp xem ngày, nhóm tuổi, phiên bản, bữa và món tại `nha-bep/thuc-don-da-duyet`. Chỉ lấy bản APPROVED hoặc PUBLISHED đã có người duyệt, thời điểm duyệt và không còn cờ rà soát. Phụ huynh chỉ thấy món đã công bố cho lớp có trẻ được xác minh.
- Chức năng tìm kiếm thực đơn dùng tên món. Cột lý do trả lại chỉ dành cho dinh dưỡng và ban giám hiệu. Báo cáo tổng hợp trạng thái phiên bản.

## Nguyên liệu (FR04)

Các đường dẫn dưới đây có tiền tố `/api/bang-dieu-khien/`. Danh mục `ingredients` dùng chung, không có cột trường. Tài khoản phải có trường và đúng vai trò theo đường dẫn.

- `GET dinh-duong/nguyen-lieu` nhận `page`, `q` theo tên, `category` theo nhóm và `status` bằng `active` hoặc `inactive`. Trả thêm các nhóm, đơn vị, chất gây dị ứng và dữ liệu biểu mẫu của từng dòng.
- Thêm `?id=<UUID>&grams=20` để lấy một nguyên liệu và tính theo gram. `fields` giữ số liệu trên 100 g. `nutrition.perGram` và `nutrition.amount` chứa giá trị trên 1 g và lượng đã nhập dưới dạng chuỗi thập phân hoặc `null`. Chấp nhận từ 0 g, tối đa 13 chữ số phần nguyên và 3 chữ số thập phân theo độ chính xác của `edibleGrams`. Không áp dụng lại hệ số sơ chế. Truy vấn không tạo phiên bản.
- `GET dinh-duong/mon-an` cộng năng lượng, protein, lipid và glucid theo từng dòng `DishVersionIngredient` và bản `IngredientVersion` được tham chiếu. Không cộng thiếu thành phần. Công thức trống hoặc thiếu định lượng không có tổng. Nếu thiếu một dưỡng chất thì các chỉ số khác vẫn được tính độc lập. Không so sánh với mục tiêu dinh dưỡng chưa xác nhận.
- `GET nha-bep/nguyen-lieu` chỉ trả nguyên liệu đang sử dụng và thông tin chuẩn bị. Không trả biểu mẫu, nguồn hoặc số liệu dinh dưỡng.
- `POST dinh-duong/nguyen-lieu/them` tạo mới. `POST dinh-duong/nguyen-lieu/:id` cập nhật toàn bộ biểu mẫu và yêu cầu `versionNo` mới nhất. Cả hai yêu cầu phiên NUTRITIONIST, JSON, Origin hợp lệ và `X-NutriNest-Request: 1`.
- Các trường bắt buộc gồm `name`, `category`, `standardUnit` thuộc danh sách `units`. Tên chuẩn hóa Unicode NFC, thu gọn khoảng trắng và so sánh không phân biệt hoa thường. API khóa theo tên trong giao dịch để ngăn tạo trùng đồng thời. Mã do máy chủ tạo.
- Biểu mẫu gồm `isActive` (boolean), `allergenIds` (mảng UUID), `nutritionSource`, `edibleRatio` và các trường trên 100 g phần ăn được gồm `energyKcal`, `proteinGrams`, `fatGrams`, `carbGrams`, `fiberGrams`, `calciumMg`, `ironMg`. Dữ liệu số thiếu lưu NULL. Hệ số nếu nhập thuộc (0, 1]. Số chữ số thập phân tối đa lần lượt là 2 cho năng lượng, 4 cho hệ số và 3 cho các dưỡng chất khác.
- Lỗi trường trả 400 hoặc 409 với mã `INGREDIENT_<tên trường>`. Xung đột phiên bản trả 409. Khi lưu, API cập nhật danh mục, đồng bộ dị ứng, tạo bản chụp dinh dưỡng và dị ứng, phát hành bản chụp và ghi nhật ký trong cùng giao dịch. Nhóm, đơn vị và trạng thái sử dụng nằm trên danh mục gốc. Dữ liệu chưa đủ vẫn phải qua điều kiện kiểm tra trước khi duyệt thực đơn.

Hai bài thử ghi chỉ chạy trên bản sao PostgreSQL cục bộ tên `nutrinest_spec_verify_<chữ số>`. Đặt `DATABASE_URL` của môi trường thử trỏ vào bản sao, `API_URL` và `API_INTERNAL_URL` là `http://localhost:3101`. Chạy API ở cổng 3101 cho phép nguồn Web cổng 3000 và 3100, Web thử ở cổng 3100. Từ `apps/api`, chạy `node scripts/test-ingredients.mjs` và `node scripts/test-ingredient-web.mjs`. Cả hai xác nhận phiên nằm trên bản sao trước khi ghi.

## Quyền cập nhật theo bữa

Các trang quản lý lớp, trẻ, phụ huynh, liên kết và dị ứng sử dụng [API hồ sơ](HO-SO.md) dành riêng cho ADMIN.

Ba đường dẫn sau dùng `POST` dưới `/api/bang-dieu-khien/`. Yêu cầu có cookie phiên, `Origin` đã cấu hình, `X-NutriNest-Request: 1` và JSON gồm `revision` lấy từ dòng đang xem, `value` và `reason` tối đa 500 ký tự. Chỉ duyệt mới được bỏ trống lý do. Không nhận mã người thao tác, trường, lớp hoặc trẻ do trình duyệt tự khai báo.

| Đường dẫn | Vai trò | Giá trị được phép |
| --- | --- | --- |
| `ban-giam-hieu/duyet-thuc-don/:id` | PRINCIPAL | `APPROVE`, `RETURN` |
| `giao-vien/diem-danh/:id` | TEACHER | `PRESENT`, `ABSENT`, `EXCUSED` |
| `giao-vien/tinh-trang-an/:id` | TEACHER | `FINISHED`, `PARTIAL`, `SKIPPED` |

- Duyệt hoặc trả lại một `MenuVersion` cùng trường ở trạng thái `PENDING_APPROVAL`. Lưu quyết định vào `menu_approvals`. Người lập không tự duyệt. Bản có suất riêng chờ xử lý hoặc cờ rà soát không được duyệt. Trigger PostgreSQL kiểm tra lại định lượng, dữ liệu nguyên liệu và nguy cơ dị ứng khi duyệt. Kết quả là `APPROVED` hoặc `NEEDS_CHANGES`. Công bố là bước riêng chưa có API.
- Giáo viên chỉ sửa bản ghi theo bữa của lớp đang phụ trách khi trẻ thuộc lớp đó ở ngày phục vụ và hiện tại. Từ chối sửa điểm danh đã có kết quả ăn hoặc đã chốt suất. Chỉ sửa mức ăn khi trẻ có mặt, giữ nguyên quyền chia sẻ. Lưu lịch sử vào `attendance_revisions` hoặc `meal_consumption_revisions`.
- Cập nhật trạng thái, tăng phiên bản, ghi lịch sử và nhật ký trong một giao dịch. HTTP 200 khi lưu thành công, 400 nếu sai dữ liệu, 401 nếu thiếu phiên, 403 nếu thiếu quyền, 404 khi không tìm thấy bản ghi trong phạm vi, 409 khi có xung đột hoặc trạng thái không cho phép.

<a id="kiem-thu-ghi"></a>

## Kiểm thử ghi

`npm run test:dashboard` kiểm tra 13 nhóm trên API đang chạy, gồm 30 danh mục, 30 cặp truy cập chéo tổng quan và 150 trường hợp truy cập danh mục sai quyền. Các bản ghi tạm thuộc bài thử này được dọn sau khi chạy.

`npm run test:actions` ghi lịch sử bất biến trên bản sao riêng. Luôn dùng bản sao mới từ dữ liệu mẫu đã có phiên bản món `DEMO-CHAO` số 2. Không chạy trên dữ liệu trường đang sử dụng.

1. Chuẩn bị bản sao PostgreSQL cục bộ tên `nutrinest_spec_verify_<số>` bằng cách phục hồi bản sao lưu sang database mới. Giữ nguyên `apps/api/.env`.
2. Build API bằng `npm run build -w @nutrinest/api`. Tại thư mục gốc, chạy đoạn PowerShell sau ở cả hai cửa sổ. Thay tên ví dụ bằng tên bản sao đã tạo.

```powershell
$env:DATABASE_URL = node -e "const u=new URL(require('dotenv').parse(require('fs').readFileSync('apps/api/.env')).DATABASE_URL); u.pathname='/nutrinest_spec_verify_123'; process.stdout.write(u.href)"
$env:API_URL = 'http://localhost:3101'
$env:PORT = '3101'
```

3. Chạy `npm run start -w @nutrinest/api` ở cửa sổ thứ nhất. Sau khi API thử sẵn sàng, chạy `npm run test:actions` ở cửa sổ thứ hai. Đóng hai cửa sổ sau khi kiểm tra để bỏ biến môi trường thử.
4. Tám nhóm thử gồm quyền trên cả ba API, trả lại kèm lý do, chặn tự duyệt, cảnh báo chờ xử lý, duyệt đồng thời, thay đổi điểm danh, sửa mức ăn và từ chối sửa ngoài lớp. Không lưu mật khẩu, cookie hoặc bản sao database trong Git.
