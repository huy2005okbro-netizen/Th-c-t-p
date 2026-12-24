# Buổi 5 — đăng nhập, đăng xuất và xác thực tài khoản

Thực hiện ngày 24/12/2026 tại `D:\NutriNest`, nhánh `codex/buoi-5`, kế thừa toàn bộ lịch sử Buổi 3. Đã đọc README, kiểm tra Web Next.js, Backend NestJS, Prisma/PostgreSQL và Git trước khi sửa. Không có `docs/Dac_ta_chi_tiet_NutriNest.docx` trong repository; dùng tài liệu phiên bản 2.0 đã cung cấp tại Downloads và phần trích xuất cục bộ để đối chiếu FR01, mục 2.7 và quy tắc phiên. Không đưa Word gốc lên Git.

## Kết quả triển khai

- Màn hình `/dang-nhap` dùng email hoặc username, có hiện/ẩn mật khẩu, trạng thái đang xác thực, thông báo tiếng Việt và bố cục mobile.
- Biểu mẫu chờ JavaScript sẵn sàng mới cho gửi; có `method=post` dự phòng, không để trình duyệt đưa mật khẩu vào query string khi chưa hydrate.
- `/tong-quan` và `/tai-khoan` yêu cầu phiên hợp lệ. `/quan-tri` dành cho ADMIN, hiển thị danh sách tối đa 50 tài khoản chỉ đọc. Năm vai trò khác bị chặn cả ở Web và NestJS.
- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`; API trả tài khoản/vai trò/hạn phiên, không trả hash hay token trong JSON. `GET /api/accounts` chỉ cho ADMIN.
- Giữ định dạng `scrypt$salt$digest` và tham số scrypt của seed cũ; kiểm tra bất đồng bộ, so sánh `timingSafeEqual`, chạy hash giả khi không có tài khoản. Không reset mật khẩu.
- Phiên ngẫu nhiên 32 byte; chỉ lưu SHA-256 trong bảng `user_sessions` đã có. Cookie host-only, HttpOnly, SameSite=Lax, Secure khi production HTTPS. Phiên cố định mặc định 8 giờ, có thể cấu hình 1–24 giờ.
- Đăng xuất thu hồi phiên tại PostgreSQL rồi xóa cookie. Đăng nhập lại trên cùng trình duyệt thay phiên cũ. Token cũ/hết hạn/đã thu hồi bị từ chối.
- Guard toàn cục yêu cầu đăng nhập theo mặc định; `@Public()` dành cho các route công khai, `@Roles(...)` kiểm tra vai trò. Quyền và trạng thái tài khoản được đọc lại mỗi request. Khi phát hiện tài khoản khóa/ngừng hoạt động/mất vai trò, thu hồi các phiên còn hiệu lực.
- Web chuyển tiếp ba thao tác xác thực cố định qua Next.js Route Handler cùng origin. Yêu cầu POST kiểm tra origin, header riêng và JSON ở cả hai lớp; giới hạn payload 8 KB. Không có proxy tùy ý hoặc bearer token trong localStorage.
- Sai mật khẩu và tài khoản không tồn tại dùng cùng thông báo 401. Đúng mật khẩu nhưng tài khoản khóa trả 423. Thiếu dữ liệu 400, thiếu quyền 403, thử quá nhiều 429. Bộ lọc lỗi không ghi request/error gốc và không trả lỗi parser/ORM chứa dữ liệu nhập.
- Kiểm tra phiên nền theo phút/focus; đã sửa tình huống request nền nhận 401 đúng lúc đăng xuất, tránh ghi đè thông báo đăng xuất thành hết phiên. Có ca kiểm thử tái hiện riêng.

## Database và bảo toàn

Đã sao lưu `pg_dump` và kiểm tra `pg_restore --list` trước khi thay đổi. Mốc cục bộ là `backups/nutrinest-2026-12-24T14-54-37-702Z.baseline.json`, gồm **68 bảng/204 bản ghi**. Bản sao lưu và baseline bị Git bỏ qua.

Migration mới `20261224000500_dang_nhap` thêm `users.username` nullable, UNIQUE và CHECK định dạng chữ thường 3–64 ký tự. Chỉ bổ sung username cho sáu email mẫu đã biết; không đổi email, hash, vai trò hoặc cột cũ. Chỉ mục email không phân biệt hoa/thường đã có, được dùng lại. Có tổng bảy migration áp dụng thành công; giữ nguyên checksum sáu migration trước.

Lần thử migration phát hiện chỉ mục email đã tồn tại nên giao dịch đã rollback hoàn toàn. Đã bỏ phần tạo chỉ mục trùng, đánh dấu lần thử rollback bằng `prisma migrate resolve`, áp dụng lại và kiểm tra checksum/trạng thái thành công; không reset database.

`test:spec` đã đối chiếu nguyên vẹn **204/204 bản ghi và giá trị cột cũ** với baseline trước Buổi 5. Lịch sử phiên mới phát sinh khi đăng nhập/đăng xuất là dữ liệu mới, không thay dữ liệu nghiệp vụ cũ. Tài khoản khóa và đổi quyền trong bài thử được tạo riêng, dọn đúng fixture sau khi chạy; không khóa hoặc đổi quyền tài khoản mẫu.

## Vai trò và tài khoản kiểm tra

| Vai trò API xác thực | Mã dữ liệu được giữ nguyên | Email / username |
| --- | --- | --- |
| ADMIN | SYSTEM_ADMIN | `quantri@nutrinest.test` / `quantri` |
| PRINCIPAL | SCHOOL_ADMIN | `bangiamhieu@nutrinest.test` / `bangiamhieu` |
| NUTRITIONIST | NUTRITIONIST | `dinhduong@nutrinest.test` / `dinhduong` |
| KITCHEN | KITCHEN_STAFF | `nhanvienbep@nutrinest.test` / `nhanvienbep` |
| TEACHER | TEACHER | `giaovien@nutrinest.test` / `giaovien` |
| PARENT | PARENT | `phuhuynh@nutrinest.test` / `phuhuynh` |

Không ghi mật khẩu trong tài liệu. Mật khẩu mẫu hiện có nằm tại `SEED_DEMO_PASSWORD` trong `apps/api/.env` trên máy; không dùng mật khẩu PostgreSQL để đăng nhập Web. Các tài khoản, trường và hồ sơ mẫu là dữ liệu kiểm thử.

## Kết quả kiểm thử thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Build Web và Backend | Thành công; chạy lại từ bản build bằng `npm start` trên 3000/3001 |
| TypeScript Web, Backend và công cụ | Thành công |
| `npm run test:auth` | **20/20** nhóm; dùng PostgreSQL và hash mẫu hiện có |
| `npm run test:browser` | **14/14** bài trên Edge; 7 xác thực và 7 dashboard cũ, desktop/mobile |
| `npm run test:smoke` | **10/10** nhóm HTTP/API/CORS, health thực hiện truy vấn DB thật |
| `npm run test:database` | **21/21** nhóm; checksum migration và seed chạy lại không đổi dữ liệu |
| `npm run test:spec` | **34/34** nhóm; đối chiếu 204 bản ghi trước Buổi 5 |
| Kiểm tra cuối sau thử đăng nhập | 204/204 bản ghi giữ nguyên mọi giá trị cột cũ; 0 tài khoản fixture còn lại |
| `npm run db:status` | 7 migration, schema up to date; không có migration lỗi chưa xử lý |
| ERD | Mermaid/Edge phân tích và render thành công; từ điển cột có username |
| npm audit | 0 lỗ hổng |
| Log của hai dịch vụ | Không chứa mật khẩu DB, mật khẩu mẫu, cookie phiên hoặc hash scrypt |

Ca thành công gọi API và PostgreSQL thật. Các bài lỗi mạng/timeout/JSON health và tranh chấp phiên dùng điều khiển mạng có chủ đích, được phân biệt trong mã kiểm thử. Trace, video và ảnh lỗi tự động của bài đăng nhập đều tắt; chỉ lưu ảnh đã chọn khi không có mật khẩu/token trên màn hình.

Minh chứng: [metadata/checksum/kết quả](minh-chung/buoi-5/ket-qua.json), [đăng nhập desktop](minh-chung/buoi-5/dang-nhap.png), [đăng nhập mobile](minh-chung/buoi-5/dang-nhap-mobile.png), [quản trị tài khoản mẫu](minh-chung/buoi-5/quan-tri.png). Mật khẩu mẫu chỉ nằm trong `.env` cục bộ, không có trong minh chứng.

## Tệp và thư mục thay đổi

- `apps/api/src/auth/`: controller/service đăng nhập, kiểu tài khoản/vai trò, kiểm tra scrypt, guard/decorator, lọc lỗi và danh sách tài khoản.
- `apps/api/src/{app.module,main,config}.ts`, controller health/roles: tích hợp module, khai báo public, CORS POST và cấu hình phiên.
- `apps/api/prisma/schema.prisma`, migration mới, `seed.ts`: username và tương thích cài mới; không đổi hash cũ.
- `apps/web/src/app/{dang-nhap,tong-quan,tai-khoan,quan-tri,khong-co-quyen}/`: các trang mới; `app/api/auth/[action]/route.ts`: chuyển tiếp xác thực.
- `apps/web/src/lib/auth-{types,server}.ts`, `components/{login-form,session-panel}.tsx`: kiểu dữ liệu, kiểm tra phiên phía server và tương tác tài khoản.
- `apps/web/src/app/{layout.tsx,globals.css}`, `components/health-dashboard.tsx`: giao diện và liên kết đăng nhập; giữ chức năng health/dashboard cũ.
- `apps/api/scripts/test-auth.ts`, `tests/auth.spec.ts`, `scripts/smoke.mjs`, hai `package.json`: kiểm thử và lệnh `npm run test:auth`.
- Hai `.env.example`, README, tài liệu đối chiếu/thiết kế và ERD/từ điển cột. `.gitignore` hiện có đã bỏ qua `.env`, sao lưu, log và kết quả kiểm thử; không cần nới quy tắc.

## Cách chạy và chụp minh chứng

```powershell
Set-Location D:\NutriNest
npm run dev
```

Mở `http://localhost:3000/dang-nhap`, nhập một tài khoản ở bảng trên và mật khẩu lấy trực tiếp trong `.env` cục bộ. Chụp màn hình đăng nhập khi mật khẩu trống, `/tong-quan`, `/tai-khoan`, `/quan-tri` với ADMIN và trang không có quyền với PARENT. Không chụp request đăng nhập, Cookie/Set-Cookie hoặc `.env`.

Sau khi build có thể dùng `npm start`; không chạy cùng bản dev vì dùng chung cổng 3000/3001. Bản build chạy HTTP trên máy với Backend `NODE_ENV=development`; production thực tế yêu cầu HTTPS và Secure cookie.

## Phạm vi tiếp theo

Buổi 5 hoàn thành xác thực và nền phân quyền, chưa hoàn thành toàn bộ FR01 hoặc ứng dụng theo đặc tả. Chưa có API tạo/sửa/khóa/đổi mật khẩu tài khoản, khôi phục mật khẩu, audit thao tác quản trị hoặc React Native. Khi thêm API lớp/trẻ phải kiểm tra liên kết và phạm vi dữ liệu theo đặc tả, ngoài guard vai trò.

Bộ đếm thử sai hiện nằm trong một tiến trình (10 lượt/định danh và 120 lượt/peer mỗi 10 phút), khởi động lại sẽ làm mới; nhiều instance cần kho chung. Qua Next.js các lượt dùng chung peer của Web. Không tự tin header IP do client gửi. Không có dịch vụ email hoặc khôi phục mật khẩu giả lập.
