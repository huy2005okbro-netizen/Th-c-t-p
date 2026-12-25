# Quản lý hồ sơ NutriNest

Các trang hồ sơ yêu cầu tài khoản ADMIN. Cả Next.js và NestJS đều kiểm tra phiên và vai trò. API xác định trường từ tài khoản quản trị hoặc cho quản trị hệ thống chọn trường đang hoạt động. Phân công giáo viên, năm học, lớp, trẻ và tài khoản phụ huynh trong cùng một thao tác phải thuộc cùng trường.

## Thao tác trên Web

1. Mở **Lớp học → Thêm lớp học**. Nhập mã, tên, năm học, nhóm tuổi, sức chứa và chọn giáo viên. Không thể ngừng lớp đang có trẻ hoặc giảm sức chứa xuống dưới số trẻ đã nhận.
2. Trong **Liên kết phụ huynh–trẻ → Phụ huynh**, tạo tài khoản bằng email và mật khẩu từ 10 ký tự. Mật khẩu dùng scrypt. Chỉ đánh dấu đã xác minh khi thực sự đối chiếu danh tính. Quản trị viên xác minh thủ công. Chưa có luồng gửi email xác minh. Tài khoản có thêm vai trò khác chỉ được xem tại đây.
3. Mở **Hồ sơ trẻ → Thêm trẻ**. Chọn lớp, ngày vào lớp và có thể gắn một phụ huynh đã xác minh. Có thể liên kết sau. Dùng **Sửa** để chuyển lớp theo ngày hiệu lực. Ngày kết thúc lớp cũ là hôm trước ngày chuyển. Nếu sửa đúng ngày bắt đầu và chưa có điểm danh từ ngày đó, hệ thống điều chỉnh phân lớp cùng ngày. Không chuyển lùi vào quá khứ.
4. Chọn **Chi tiết** để xem lịch sử lớp, người giám hộ, lưu ý ăn riêng, chế độ ăn đã có và lịch sử dị ứng. Các nút quản lý đưa tới đúng hồ sơ trẻ. Có thể thêm nhiều người giám hộ và chọn một liên hệ chính.
5. Trong **Dị ứng**, chọn trẻ, tác nhân trong danh mục, mức độ và nguồn. Chỉ lưu sau khi đối chiếu với người phụ trách. Chưa ghi nhận không có nghĩa là trẻ không dị ứng. Khi sửa hoặc gỡ, phiên bản cũ được lưu trong `allergy_revisions`. Gỡ cần lý do. Không đưa ghi chú hồ sơ vào nhật ký thao tác chung.

**Ngừng** có hiệu lực trong ngày hiện tại theo giờ Việt Nam. Lớp và trẻ giữ lịch sử phân công, phân lớp. Ngừng phụ huynh, bỏ xác minh danh tính hoặc đổi email sẽ thu hồi phiên và quyền truy cập trẻ. Khôi phục tài khoản không tự cấp lại liên kết. Việc thu hồi liên kết xóa trạng thái xác minh và liên hệ chính, giữ quan hệ gốc để bảo toàn các tham chiếu.

## API

- `GET /api/ho-so/:loai` trả danh sách và các lựa chọn của biểu mẫu. Mỗi trang 20 dòng. Tham số gồm `schoolId`, `page`, `q`, `status=active|inactive` đối với lớp, trẻ và phụ huynh, `classroomId` cho danh sách trẻ và `childId` cho trẻ, liên kết hoặc dị ứng.
- `POST /api/ho-so/:loai/:lenh` dùng cơ chế phiên, Origin và JSON hiện có. Mọi trường nhập là chuỗi. Trường chọn kiểu đánh dấu có giá trị `1` khi chọn. Gửi `schoolId` cùng mã hồ sơ khi sửa, ngừng hoặc khôi phục. Không gửi mã người thao tác hoặc vai trò tự đặt.
- Các lệnh gồm `them`, `sua`, `ngung`, `khoi-phuc`. Liên kết đã thu hồi được xác minh lại bằng `sua`. Dị ứng đã gỡ được ghi nhận lại bằng `them` sau khi xác nhận.

| Loại | Dữ liệu biểu mẫu |
| --- | --- |
| `lop-hoc` | `id` khi sửa, `code`, `name`, `academicYearId`, `ageGroup`, `capacity`, `teacherIds` phân tách bằng dấu phẩy |
| `tre-em` | `id` khi sửa, `code`, `fullName`, `dateOfBirth`, `gender`, `medicalNotes`, `classroomId`, `startsOn` khi nhận hoặc chuyển lớp. Có thể gửi `guardianId`, `relationship` và `verified` khi tạo |
| `phu-huynh` | `id` khi sửa, `fullName`, `email`, `phone`, `verified`, chỉ nhập mật khẩu khi tạo |
| `lien-ket` | `childId`, `guardianId`, `relationship`, `primary`, `verified` |
| `di-ung` | `childId`, `allergenId`, `severity`, `notes`, `source`, `confirmed`. Lệnh gỡ cần hai mã và `reason` |

Mỗi lần lưu dùng một giao dịch PostgreSQL mức Serializable. Khi lớp đầy, mã trùng hoặc có xung đột, giao dịch được hoàn tác. Lỗi nhập liệu trả 400, thiếu phiên 401, thiếu quyền 403, không tìm thấy bản ghi trong phạm vi 404, xung đột 409.

## Kiểm thử tách biệt

Các bài thử tạo dữ liệu và lịch sử có chủ đích. Chạy trên bản sao mới chứa dữ liệu mẫu năm học 2026–2027, khi ngày thử nằm trong năm học này. Không trỏ dịch vụ kiểm thử tới database làm việc.

1. Chuẩn bị bản sao tên `nutrinest_spec_verify_<số>` theo [hướng dẫn cấu hình riêng](API-BANG-DIEU-KHIEN.md#kiem-thu-ghi) với đủ tám migration. Build ứng dụng bằng `npm run build`.
2. Trong cửa sổ API thử, đặt thêm `$env:CORS_ORIGINS='http://localhost:3000,http://localhost:3100'`, rồi chạy `npm run start -w @nutrinest/api` trên cổng 3101.
3. Trong cửa sổ Web riêng, đặt `$env:API_INTERNAL_URL='http://localhost:3101'` rồi chạy `npm exec -w @nutrinest/web -- next start -p 3100 -H localhost` từ thư mục gốc.
4. Trong cửa sổ đã cấu hình DATABASE_URL của bản sao và API_URL cổng 3101, chạy lần lượt `npm run test:profiles` và `npm run test:profiles:web`. Cả hai kiểm tra phiên đăng nhập trên bản sao trước khi ghi hồ sơ.

Kết quả ngày 25/12/2026 gồm 9 nhóm API và 5 nhóm thao tác Edge trên bản sao. Các bài thử bao gồm kiểm tra quyền của năm vai trò khác, lỗi ngày sinh, trùng mã, trường sai, xác minh, thu hồi quyền, đảo giao dịch tạo trẻ, lịch sử chuyển lớp, lịch sử dị ứng và biểu mẫu điện thoại.
