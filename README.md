# NutriNest 🌱

Hệ thống quản lý khẩu phần ăn trẻ mầm non. **Buổi 1** xây dựng nền tảng Web ↔ Backend; **Buổi 3** bổ sung PostgreSQL, Prisma và ERD; **Buổi 5** hoàn thiện đăng nhập, đăng xuất, phiên PostgreSQL và phân quyền tài khoản. Phần dữ liệu và xác thực được đối chiếu với `Dac_ta_chi_tiet_NutriNest.docx` phiên bản 2.0 đã cung cấp.

Web tiếng Việt, giao diện xanh lá và kem, hỗ trợ máy tính và điện thoại. Bảng điều khiển dùng một bố cục chung và menu riêng theo sáu vai trò, đọc và cập nhật dữ liệu PostgreSQL theo quyền. Trang kiểm tra kết nối công khai tại `/` vẫn được giữ, tự kiểm tra mỗi 30 giây, có nút thử lại và thời gian chờ 5 giây. Khi API lỗi, giao diện hiển thị lỗi và không dùng dữ liệu giả.

[Xem ba biểu đồ hoạt động UML](docs/bieu-do-hoat-dong/README.md) về quản lý bữa ăn, đăng nhập và phân quyền, quản lý hồ sơ. Có ảnh PNG để chèn vào báo cáo và bản draw.io để chỉnh sửa.

## Công nghệ và phạm vi

- Web: Next.js 16, React 19, TypeScript, Tailwind CSS 4 — **http://localhost:3000**.
- Backend: NestJS 11, TypeScript — **http://localhost:3001**.
- Database: PostgreSQL 17, Prisma ORM 7 — **localhost:5432**, database **nutrinest**.
- API: **GET http://localhost:3001/api/health**.
- npm workspaces: cài thư viện một lần tại thư mục gốc; phiên bản chính xác được lưu trong `package-lock.json`.
- Backend biên dịch bằng `tsc`; `tsc-watch` tự biên dịch và khởi động lại khi sửa mã. Không cần cài Nest CLI toàn cục.
- Schema hiện có **69 bảng nghiệp vụ, 189 khóa ngoại, 24 enum**, tám migration và dữ liệu mẫu. Migration Buổi 5 chỉ thêm `users.username` cùng ràng buộc; giữ nguyên mật khẩu băm, email và vai trò cũ.
- Có đăng nhập bằng email/username, đăng xuất thu hồi phiên, hồ sơ cá nhân và danh sách tài khoản chỉ đọc dành cho ADMIN. Guard mặc định bảo vệ API mới; route công khai phải khai báo `@Public()`, route hạn chế vai trò khai báo `@Roles(...)`.
- Có **sáu tổng quan và 30 danh mục**. Web kiểm tra vai trò phía máy chủ. NestJS kiểm tra phiên, vai trò, trường và quan hệ với lớp hoặc trẻ trên từng yêu cầu nghiệp vụ.
- Ban giám hiệu có thể duyệt hoặc trả lại bản chờ duyệt. Giáo viên có thể sửa điểm danh và mức ăn đã lưu trong phạm vi lớp phụ trách. Bản ghi có lịch sử và kiểm tra phiên bản khi cập nhật.
- ADMIN quản lý lớp, hồ sơ trẻ, tài khoản phụ huynh, liên kết và dị ứng theo trẻ. Xem [hướng dẫn hồ sơ và kiểm thử](docs/HO-SO.md).
- Các màn còn lại phục vụ tra cứu. Chưa có thao tác quản lý tài khoản nhân viên, lập/gửi/công bố thực đơn, tạo điểm danh hoặc mức ăn mới, xử lý nghỉ, chốt suất, tính lại khẩu phần, xác nhận kho hay kiểm thực. Báo cáo hiện tổng hợp trạng thái phiên bản thực đơn.
- Tài liệu hiện hành: [báo cáo đối chiếu Buổi 3](docs/BUOI-3-DOI-CHIEU.md), [FR01–FR15 và AT01–AT09](docs/database/DOI-CHIEU-DAC-TA.md), [ERD](docs/database/ERD.md), [ERD dạng SVG](docs/database/nutrinest-erd.svg), [giải thích thiết kế](docs/database/THIET-KE.md), [từ điển cột](docs/database/TU-DIEN-COT.md). [Báo cáo lần đầu](docs/BUOI-3.md) được giữ làm mốc lịch sử.

## Chạy trên Windows (PowerShell)

Cài **Node.js 22.12 trở lên** kèm npm 10+, Git và PostgreSQL. Môi trường kiểm thử thực tế dùng Node.js 24.13.0, npm 11.6.2, PostgreSQL 17.12. Nếu PowerShell chặn `npm.ps1`, thay `npm` bằng `npm.cmd` trong các lệnh bên dưới.

### 1. Lấy mã nguồn

```powershell
git clone --branch main https://github.com/huy2005okbro-netizen/Th-c-t-p.git NutriNest
cd NutriNest
```

Nếu đã có dự án tại `D:\NutriNest`, mở PowerShell và chạy `Set-Location D:\NutriNest`; không cần clone đè lên thư mục hiện có.

Nhánh làm việc chung là `main`, hợp nhất cả nền tảng, database và đăng nhập. Lệnh clone áp dụng khi `main` đã được đẩy lên GitHub; không clone đè thư mục dự án hiện có.

### 2. Cài thư viện và tạo biến môi trường

```powershell
npm ci
if (!(Test-Path apps/api/.env)) {
  Copy-Item apps/api/.env.example apps/api/.env
}
if (!(Test-Path apps/web/.env.local)) {
  Copy-Item apps/web/.env.example apps/web/.env.local
}
```

Backend — `apps/api/.env`:

```dotenv
PORT=3001
NODE_ENV=development
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
DATABASE_URL="postgresql://postgres:CHANGE_ME@localhost:5432/nutrinest?schema=public"
```

Web — `apps/web/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Không thêm `/api` vào cuối `NEXT_PUBLIC_API_URL`. Web tự ghép `/api/health`. Biến `NEXT_PUBLIC_*` là thông tin công khai được đưa vào mã trình duyệt; không đặt mật khẩu hoặc token trong đó. Sau khi đổi URL, khởi động lại Web; với bản production cần build lại.

Backend kiểm tra định dạng PORT, URL database, origin và cấu hình phiên khi khởi động. CORS chỉ cho phép các origin trong danh sách, không bật credentials. Luồng xác thực đi qua Route Handler cùng origin của Next.js, chuyển tiếp cookie HttpOnly tới NestJS; health vẫn gọi trực tiếp API như trước. Khi thay địa chỉ Web, cập nhật `CORS_ORIGINS` tương ứng; không thêm dấu `/` cuối origin. CORS không thay thế xác thực/kiểm tra quyền.

### 3. Chuẩn bị PostgreSQL và dữ liệu

Kiểm tra dịch vụ và cổng trên PowerShell; sửa đường dẫn nếu cài PostgreSQL ở phiên bản hoặc thư mục khác:

```powershell
Get-Service -Name '*postgres*'
Get-NetTCPConnection -LocalPort 5432 -State Listen
& 'C:\Program Files\PostgreSQL\17\bin\pg_isready.exe' -h localhost -p 5432
```

Mở **`apps/api/.env` trực tiếp trên máy**, thay `CHANGE_ME` bằng mật khẩu PostgreSQL đã mã hóa cho URL. Ví dụ ký tự `@` thành `%40`, `#` thành `%23`, `%` thành `%25`. Không ghi mật khẩu thật vào README, câu lệnh Git hoặc tệp `.env.example`. Nếu kết nối đã có trong `.env`, giữ nguyên cấu hình phù hợp của bạn.

```powershell
npm run db:setup
npm run db:status
npm run test:database
npm run test:spec
npm run check:secrets
```

`db:setup` kiểm tra database đích, tạo nếu chưa có, áp dụng migration bằng `migrate deploy`, sinh Prisma Client và seed. Database mặc định là `nutrinest` (chữ thường); không dùng database hệ thống `postgres` để chứa bảng ứng dụng. Tài khoản dùng khi tạo database cần quyền `CREATEDB`; môi trường phát triển hiện dùng tài khoản PostgreSQL do người dùng cung cấp. Khi triển khai, cấp database trước và dùng tài khoản ứng dụng có quyền phù hợp.

Nếu database đã tồn tại, dữ liệu được giữ nguyên. Nếu có bảng chưa được quản lý bằng migration và Prisma báo lỗi baseline, kiểm tra lược đồ trước khi tiếp tục; không reset hoặc xóa bảng để bỏ qua lỗi. Seed từ chối môi trường `production`, dùng giao dịch, chỉ thêm dữ liệu/metadata mới của fixture và không sửa giá trị các cột cũ. Chạy lại không đổi dữ liệu đã có.

Nếu đang có bản Buổi 3 với 31 bảng, thực hiện nâng cấp tại thư mục gốc:

```powershell
npm run db:backup
npm run db:migrate
npm run db:generate
npm run db:seed
npm run test:database
npm run test:spec
```

`db:backup` tự tìm bộ công cụ PostgreSQL trên Windows, tạo file dump và baseline để đối chiếu tại `backups/`. Có thể đặt `PG_BIN` trong `.env` nếu cài ở vị trí khác. Thư mục sao lưu chứa dữ liệu riêng tư và đã bị Git bỏ qua. Khi nâng cấp trên máy hiện tại, 95 bản ghi của 31 bảng cũ được giữ nguyên giá trị; dữ liệu mới và lịch sử tạo tổng 204 bản ghi. Cài mới có 199 bản ghi mẫu vì không có lịch sử kế thừa.

Không tự đặt giờ chốt, giới hạn tháng tuổi, mục tiêu dinh dưỡng, biểu mẫu hoặc thời hạn lưu mẫu khi trường chưa xác nhận. Cấu hình chưa biết để NULL/chưa xác nhận. Mô hình mới dùng gram **phần ăn được** mỗi suất; lượng mua chia cho hệ số sơ chế. Dữ liệu dinh dưỡng/giá thiếu không thay bằng 0.

Sáu tài khoản mẫu đều có email thuộc miền kiểm thử `nutrinest.test`:

| Vai trò API xác thực | Email mẫu | Tên đăng nhập |
| --- | --- | --- |
| `ADMIN` — Quản trị hệ thống | `quantri@nutrinest.test` | `quantri` |
| `PRINCIPAL` — Ban giám hiệu | `bangiamhieu@nutrinest.test` | `bangiamhieu` |
| `NUTRITIONIST` — Chuyên viên dinh dưỡng | `dinhduong@nutrinest.test` | `dinhduong` |
| `KITCHEN` — Nhân viên bếp | `nhanvienbep@nutrinest.test` | `nhanvienbep` |
| `TEACHER` — Giáo viên | `giaovien@nutrinest.test` | `giaovien` |
| `PARENT` — Phụ huynh | `phuhuynh@nutrinest.test` | `phuhuynh` |

Seed tự tạo mật khẩu mẫu ngẫu nhiên và lưu **chỉ trong `SEED_DEMO_PASSWORD` của `apps/api/.env`**; database lưu hash scrypt với salt riêng. Mở file này trực tiếp trên máy để lấy mật khẩu, không in ra terminal hoặc chụp vào báo cáo. Đổi biến sau đó không đổi mật khẩu của tài khoản đã tồn tại. Buổi 5 dùng lại hash cũ, không reset mật khẩu. Tài khoản cũ chưa có username vẫn đăng nhập bằng email.

Mọi hồ sơ trẻ, dinh dưỡng, số đo và giá tiền trong seed đều là dữ liệu giả định để kiểm thử; không phải thông tin cá nhân thật hoặc khuyến nghị dinh dưỡng.

### 4. Khởi động

```powershell
npm run dev
```

Một lệnh mở cả hai dịch vụ. Vào **[Web NutriNest](http://localhost:3000)**; đợi thẻ kết nối hiện **“Kết nối thành công”**. Nhấn `Ctrl+C` tại terminal để dừng cả hai.

Hoặc mở hai terminal tại thư mục gốc:

```powershell
# Terminal 1
npm run dev -w @nutrinest/api
```

```powershell
# Terminal 2
npm run dev -w @nutrinest/web
```

### 5. Build và chạy bản production

```powershell
npm run build
npm run typecheck
npm start
```

Dừng bản dev trước khi chạy bản production vì cả hai dùng cổng 3000 và 3001. `npm start` chạy mã đã build. Muốn Backend báo môi trường production, đặt `NODE_ENV=production` trong `apps/api/.env` trước khi khởi động.

## Đăng nhập và đăng xuất — Buổi 5

Nếu nâng cấp từ Buổi 3, chạy `npm run db:backup`, `npm run db:migrate` và `npm run db:generate` trước khi khởi động. Không chạy reset database. Migration thêm username cho sáu tài khoản mẫu; các giá trị cột cũ giữ nguyên.

1. Chạy `npm run dev` tại `D:\NutriNest`.
2. Mở **[http://localhost:3000/dang-nhap](http://localhost:3000/dang-nhap)**. Có thể dùng email hoặc username trong bảng tài khoản mẫu. Định danh bỏ khoảng trắng đầu/cuối và không phân biệt hoa/thường; mật khẩu giữ nguyên mọi ký tự.
3. Lấy mật khẩu mẫu từ `SEED_DEMO_PASSWORD` trong file `.env` cục bộ. Không dùng mật khẩu PostgreSQL để đăng nhập Web.
4. Sau đăng nhập, `/bang-dieu-khien` chuyển tới tổng quan của vai trò được cấp. Hồ sơ tại `/bang-dieu-khien/tai-khoan`; danh sách tài khoản tại `/bang-dieu-khien/quan-tri/tai-khoan`, chỉ dành cho ADMIN. Tài khoản nhiều vai trò có mục chuyển không gian theo đúng các vai trò đã được cấp.
5. Nhấn **Đăng xuất**. NestJS thu hồi phiên trong PostgreSQL rồi xóa cookie. Cookie cũ không thể dùng lại, kể cả khi gọi API trực tiếp. Trang riêng khi chưa đăng nhập chuyển về `/dang-nhap`.

Các liên kết cũ `/tong-quan`, `/tai-khoan`, `/quan-tri` vẫn được kiểm tra đăng nhập/quyền và chuyển hướng tới đường dẫn mới; không còn bố cục dashboard trùng lặp.

Mỗi menu bắt đầu bằng **Tổng quan**. Thanh trên cùng hiển thị tên người dùng, vai trò hiện tại và nút đăng xuất. Các chức năng còn lại theo đúng thứ tự sau.

| Vai trò | Đường dẫn dưới `/bang-dieu-khien/` | Menu riêng |
| --- | --- | --- |
| ADMIN | `quan-tri` | Tài khoản và vai trò, Lớp học, Hồ sơ trẻ, Liên kết phụ huynh–trẻ, Nhật ký thao tác |
| PRINCIPAL | `ban-giam-hieu` | Duyệt thực đơn, Cảnh báo, Báo cáo |
| NUTRITIONIST | `dinh-duong` | Nguyên liệu, Món ăn và công thức, Thực đơn, Tính khẩu phần, Dự trù, Chi phí |
| KITCHEN | `nha-bep` | Thực đơn đã duyệt, Chuẩn bị bữa ăn, Nguyên liệu, Kho, Nhà cung cấp, Kiểm thực và lưu mẫu |
| TEACHER | `giao-vien` | Lớp được phân công, Điểm danh, Báo nghỉ, Chốt suất, Tình trạng ăn |
| PARENT | `phu-huynh` | Trẻ đã liên kết, Thực đơn, Báo nghỉ, Tình trạng ăn, Thông báo |

Khi nhập URL ngoài vai trò được cấp, Web chuyển tới `/khong-co-quyen`. API trả 401 nếu thiếu phiên, 403 nếu sai quyền và 404 nếu mã lớp, trẻ hoặc bản ghi nằm ngoài phạm vi. ADMIN không thừa hưởng quyền của năm vai trò còn lại.

- Đăng nhập bằng `bangiamhieu`, mở **Duyệt thực đơn → Xét duyệt** trên bản chờ duyệt. Trả lại bắt buộc ghi lý do. Không được tự duyệt bản do mình lập. Sau khi duyệt, bếp xem được phiên bản hợp lệ. Phụ huynh chỉ thấy bản đã công bố cho lớp của trẻ đã liên kết và xác minh.
- Đăng nhập bằng `giaovien`, mở **Điểm danh** hoặc **Tình trạng ăn → Chỉnh sửa** trên bản ghi đủ điều kiện. Chọn trạng thái mới và nhập lý do. Điểm danh đã chốt suất hoặc có kết quả ăn không được sửa trực tiếp. Hồ sơ gốc thuộc phạm vi quản trị.
- Nếu không có phiên bản chờ duyệt, trang hiển thị danh sách trống. Dữ liệu mẫu kiểm tra ngày 25/12/2026 có một phiên bản hợp lệ cho bếp, chưa có bản chờ duyệt hay đã công bố. Không thay đổi dữ liệu mẫu để làm xuất hiện nút duyệt.

### Danh mục nguyên liệu (FR04)

1. Mở [Đăng nhập](http://localhost:3000/dang-nhap) bằng tài khoản `dinhduong`. Chọn [Nguyên liệu](http://localhost:3000/bang-dieu-khien/dinh-duong/nguyen-lieu). Tìm theo tên, chọn nhóm hoặc trạng thái rồi nhấn **Tìm kiếm**.
2. Nhấn **Thêm nguyên liệu** hoặc **Sửa**. Nhập tên, chọn hoặc nhập nhóm và chọn đơn vị chuẩn. Mã được sinh tự động. Đánh dấu các chất gây dị ứng đã biết. Hệ số phần ăn được có thể để trống hoặc nhập số lớn hơn 0 đến 1, ví dụ `0,85`.
3. Nhập dưỡng chất theo 100 g phần ăn được và nguồn nếu có. Chọn **Lưu nguyên liệu**. Mở rộng ô dinh dưỡng để xem chi tiết và ngày cập nhật. Ô bỏ trống hiện **Chưa có dữ liệu**, giá trị 0 vẫn hiện 0.
4. Dùng `nhanvienbep` mở [Nguyên liệu của nhà bếp](http://localhost:3000/bang-dieu-khien/nha-bep/nguyen-lieu) để tra cứu nguyên liệu đang sử dụng, đơn vị, hệ số và thông tin dị ứng. Tài khoản bếp chỉ có quyền xem.

Danh mục dùng chung theo schema hiện tại. Mỗi lần lưu tạo phiên bản mới, giữ nguyên liên kết công thức cũ. Không cần migration hay chạy lại seed cho FR04.

### Tính dinh dưỡng theo gram

Ở trang **Nguyên liệu**, chọn **Chi tiết** bên cạnh nguyên liệu cần tính. Dùng **Sửa nguyên liệu** để nhập giá trị trên 100 g phần ăn được và nguồn. Hệ thống ghi ngày cập nhật khi các giá trị hoặc nguồn thay đổi. Với bản ghi cũ chưa có nhóm, hãy bổ sung nhóm khi sửa.

Nhập số gram phần ăn được sau sơ chế, rồi chọn **Tính**. Bảng so sánh 100 g, 1 g và lượng đã nhập. Có thể dùng dấu phẩy hoặc dấu chấm thập phân. Phép tính này chỉ đọc dữ liệu.

| Khối lượng ví dụ | Năng lượng | Protein | Lipid | Glucid |
| --- | ---: | ---: | ---: | ---: |
| 100 g | 120 kcal | 10 g | 6 g | 8 g |
| 1 g | 1,2 kcal | 0,1 g | 0,06 g | 0,08 g |
| 20 g | 24 kcal | 2 g | 1,2 g | 1,6 g |

Ở [Món ăn và công thức](http://localhost:3000/bang-dieu-khien/dinh-duong/mon-an), xem các cột tổng dinh dưỡng cho từng phiên bản công thức. Mỗi nguyên liệu đóng góp giá trị trên 100 g nhân số gram phần ăn được rồi chia 100. Hệ số sơ chế đã được tính vào số gram này. Thiếu một chỉ số ở bất kỳ dòng nào thì tổng chỉ số đó hiển thị **Chưa có dữ liệu**. Các tổng chỉ dùng để tham khảo, chưa đánh giá mức đáp ứng mục tiêu của nhà trường.

Xem [API và điều kiện cập nhật](docs/API-BANG-DIEU-KHIEN.md) và [mốc tổ chức cấu trúc Web ban đầu](docs/CAU-TRUC-WEB.md).

### Quản lý hồ sơ

Sau khi lấy mã mới, chạy `npm run db:backup`, `npm run db:migrate` và `npm run db:generate` trước `npm run dev`. Migration thứ tám tạo bảng lưu lịch sử dị ứng. Seed sẽ bỏ qua trường mẫu nếu đã có thay đổi từ chức năng quản lý hồ sơ nhằm giữ nguyên phân công, liên kết và dị ứng đã gỡ.

Đăng nhập bằng `quantri` và mở các mục sau.

| Màn hình | Chức năng |
| --- | --- |
| [Lớp học](http://localhost:3000/bang-dieu-khien/quan-tri/lop-hoc) | Thêm, sửa lớp và phân công giáo viên, theo dõi sĩ số |
| [Phụ huynh](http://localhost:3000/bang-dieu-khien/quan-tri/lien-ket-phu-huynh-tre?muc=phu-huynh) | Tạo tài khoản đăng nhập bằng email, cập nhật và xác minh danh tính |
| [Hồ sơ trẻ](http://localhost:3000/bang-dieu-khien/quan-tri/tre-em) | Thêm, sửa, chuyển lớp theo ngày, xem người giám hộ, chế độ ăn và lịch sử |
| [Liên kết phụ huynh–trẻ](http://localhost:3000/bang-dieu-khien/quan-tri/lien-ket-phu-huynh-tre) | Gắn phụ huynh đã xác minh, sửa quan hệ, thu hồi hoặc xác minh lại |
| [Dị ứng](http://localhost:3000/bang-dieu-khien/quan-tri/tre-em?muc=di-ung) | Thêm, sửa theo tác nhân có sẵn, gỡ kèm lý do và lưu lịch sử |

Để giữ các bản ghi đã được tham chiếu, chọn **Ngừng** cho lớp, trẻ và phụ huynh. Tìm lại trong bộ lọc **Đã ngừng** rồi chọn **Khôi phục**. Liên kết bị thu hồi phải được xác minh lại.

### API NestJS (cổng 3001)

| API | Quyền và kết quả |
| --- | --- |
| `POST /api/auth/login` | JSON `{ "identifier": "quantri", "password": "<nhập trên máy>" }`; trả `account`, vai trò và `expiresAt`; phiên chỉ nằm trong cookie HttpOnly |
| `GET /api/auth/me` | Yêu cầu phiên đang hiệu lực và tài khoản hoạt động; chỉ trả hồ sơ tài khoản hiện tại |
| `POST /api/auth/logout` | Thu hồi phiên và xóa cookie; gọi lại vẫn an toàn |
| `GET /api/accounts` | Chỉ ADMIN; tối đa 50 tài khoản, không có hash mật khẩu hoặc dữ liệu phiên |

Sai mật khẩu/tài khoản không tồn tại đều trả thông báo chung 401. Tài khoản khóa chỉ được thông báo 423 sau khi mật khẩu đã xác minh; không tạo phiên. Thiếu dữ liệu trả 400, sai quyền 403, thử quá nhiều lần 429. Tài khoản bị khóa hoặc mất vai trò không dùng tiếp phiên cũ; mỗi request truy vấn trạng thái và quyền mới nhất.

Web gọi `/api/auth/login|me|logout` trên cổng 3000; Route Handler chỉ chuyển tiếp ba thao tác cố định tới Backend. Cookie host-only, HttpOnly, SameSite=Lax; không lưu token trong localStorage hoặc trả token/hash trong JSON. POST yêu cầu `Origin` hợp lệ, header `X-NutriNest-Request: 1` và JSON; không mở CORS credentials cho luồng này.

Biến môi trường Backend bổ sung: `AUTH_SESSION_HOURS=8` (số nguyên 1–24) và `AUTH_COOKIE_SECURE=false` cho HTTP cục bộ với `NODE_ENV=development/test`. Khi dùng `NODE_ENV=production`, bắt buộc HTTPS và `AUTH_COOKIE_SECURE=true`. Web có thể đặt `API_INTERNAL_URL=http://localhost:3001` trong `.env.local`; đây là địa chỉ chỉ dùng phía server. Sau thay biến môi trường, khởi động lại; bản production cần build lại.

Giới hạn đăng nhập hiện dùng bộ nhớ của một tiến trình API: 10 lượt/định danh và 120 lượt/peer trong 10 phút; đăng nhập đúng xóa bộ đếm định danh. Qua Next.js, các lượt dùng chung peer của Web. Khởi động lại API làm mới bộ đếm; khi chạy nhiều instance cần kho giới hạn dùng chung. Phiên PostgreSQL vẫn tồn tại qua lần khởi động lại và hết hạn cố định, không tự gia hạn.

Mã vai trò trong PostgreSQL giữ nguyên để bảo toàn dữ liệu: `SYSTEM_ADMIN → ADMIN`, `SCHOOL_ADMIN → PRINCIPAL`, `KITCHEN_STAFF → KITCHEN`; ba mã còn lại giữ nguyên. API `/api/roles` lịch sử vẫn trả mã gốc; API xác thực dùng sáu mã nghiệp vụ mới.

Xem [báo cáo Buổi 5](docs/BUOI-5.md). Chụp minh chứng ở trang đăng nhập khi ô mật khẩu trống, tổng quan sau đăng nhập, hồ sơ và trang quản trị. Không chụp DevTools Cookie, request đăng nhập hoặc `.env`.

## API health

```powershell
Invoke-RestMethod http://localhost:3001/api/health | ConvertTo-Json
```

Ví dụ cấu trúc phản hồi (timestamp và uptime thay đổi theo lần gọi):

```json
{
  "status": "ok",
  "service": "nutrinest-api",
  "version": "0.1.0",
  "timestamp": "2026-12-23T00:00:00.000Z",
  "uptime": 12,
  "database": {
    "status": "up",
    "provider": "postgresql"
  }
}
```

HTTP 200, `Content-Type: application/json`, `Cache-Control: no-store`. Từ Buổi 3, health thực hiện truy vấn PostgreSQL thật; trả HTTP 503 nếu database không phản hồi. Hai endpoint bổ sung:

```powershell
Invoke-RestMethod http://localhost:3001/api/health/database | ConvertTo-Json
Invoke-RestMethod http://localhost:3001/api/roles | ConvertTo-Json
```

`/api/roles` chỉ trả danh mục sáu vai trò từ database, không trả tài khoản hay mật khẩu.

## Kiểm thử thực tế

Build xong và để hai dịch vụ chạy (`npm start` hoặc `npm run dev`), mở terminal thứ hai:

```powershell
npm run test:smoke
npm run test:browser
npm run test:database
npm run test:spec
npm run test:auth
npm run test:dashboard
```

- Smoke (10 nhóm): cấu hình môi trường hợp lệ/không hợp lệ, health HTTP 200 và schema, timestamp mới, CORS GET/preflight/origin lạ, route không tồn tại 404, Web HTTP 200, health PostgreSQL và danh mục sáu vai trò qua Prisma.
- Database (22 nhóm): kiểm tra lịch sử dị ứng chỉ được ghi thêm và xác nhận đủ bảng/PK/FK theo Prisma schema và dữ liệu mẫu, mật khẩu băm, checksum migration, truy vấn nhiều quan hệ; thử UNIQUE, FK ghép, CHECK và bảo vệ dữ liệu đã chốt bằng ROLLBACK; kiểm tra seed chạy lại không đổi dữ liệu.
- Đặc tả (34 nhóm trên máy nâng cấp): công thức phần ăn được/lượng mua, NULL, phiên bản và suất thay thế bất biến, cả trường hợp dị ứng bị chặn và phương án hợp lệ được duyệt, điểm danh theo bữa, báo nghỉ/chốt suất, revision, chứng từ nháp/xác nhận, hết hạn, trả/hao hụt và kiểm thực/lưu mẫu. Nếu có baseline cục bộ, đối chiếu các giá trị cột cũ trước migration; cài mới không có lịch sử cũ để đối chiếu.
- `test:concurrency` chỉ dành cho database kiểm thử độc lập tên `nutrinest_spec_verify_<số>`, có commit thử nghiệm và từ chối chạy trên `nutrinest`. Hai kịch bản READ COMMITTED/REPEATABLE READ đã được kiểm tra trên bản sao riêng, không nằm trong các lệnh chạy thường ngày bên trên.
- Browser: dùng Microsoft Edge headless đã cài trên Windows; kiểm tra Web gọi API thật qua CORS, nút thử lại, khôi phục sau lỗi mạng, HTTP 503, JSON sai định dạng, timeout, tự cập nhật 30 giây, bố cục mobile và menu.
- Các tình huống lỗi trình duyệt được mô phỏng có chủ đích trong bài kiểm thử; ca thành công và khôi phục gọi Backend thật.
- `test:auth` thử mật khẩu scrypt cũ, sáu vai trò, dữ liệu thiếu, tài khoản khóa, hết hạn/thu hồi phiên, CSRF, thay đổi quyền và giới hạn thử sai. Fixture riêng được dọn sau thử nghiệm; không sửa/khóa tài khoản mẫu hiện có.
- Browser có thêm các ca xác thực thật, chặn trang riêng, đăng xuất và mobile. Ca lỗi mạng và ca tranh chấp dùng điều khiển mạng có chủ đích; không ghi trace/video/ảnh lỗi tự động cho bài đăng nhập để tránh lưu bí mật. Chạy các bộ kiểm tra database và xác thực lần lượt để tránh số phiên thay đổi trong lúc kiểm tra seed.
- `test:dashboard` kiểm tra sáu tổng quan/30 danh mục, 30 cặp truy cập chéo tổng quan, 150 lần gọi trực tiếp danh mục sai quyền và đổi mã lớp/trẻ; thử cả liên kết chưa xác minh, chia sẻ với phụ huynh, bộ lọc sai và vai trò chưa gắn trường. Fixture riêng được dọn sau thử nghiệm.
- `test:actions` chỉ chạy trên **bản sao riêng mới** có dữ liệu mẫu vì bài thử ghi lịch sử thật. Xem [cách chạy tách biệt](docs/API-BANG-DIEU-KHIEN.md#kiem-thu-ghi).
- `tests/role-structure.spec.ts` kiểm tra tên, thứ tự và đích đến của từng liên kết, điều hướng sáu vai trò, toàn bộ danh mục dùng dữ liệu từ API thật, chặn đường dẫn sai quyền, tìm kiếm/trạng thái trống/lỗi bộ lọc, mobile và tương thích đường dẫn cũ.
- Ảnh desktop, mobile và trạng thái lỗi lưu tại `artifacts/`; trace khi lỗi lưu tại `test-results/`. Các thư mục sinh tự động được bỏ qua trong Git.

Nếu không có Edge, cài Chromium cho Playwright và chọn kênh:

```powershell
npx playwright install chromium
$env:PLAYWRIGHT_CHANNEL = 'chromium'
npm run test:browser
Remove-Item Env:PLAYWRIGHT_CHANNEL
```

## Cấu trúc thư mục

```text
NutriNest/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/   # Bảy migration, gồm bổ sung username ở Buổi 5
│   │   │   ├── seed.ts
│   │   │   └── seed-spec.ts  # Fixture phiên bản, bữa, kho, bếp và thông báo
│   │   ├── scripts/          # Tạo database và kiểm thử ràng buộc
│   │   ├── src/
│   │   │   ├── database/     # PrismaService, DatabaseModule
│   │   │   ├── auth/         # Đăng nhập, phiên PostgreSQL, guard và phân quyền
│   │   │   ├── dashboard/    # Phân quyền, đọc và ghi theo trường, lớp, trẻ
│   │   │   ├── roles/        # API danh mục vai trò
│   │   │   ├── nutrition/    # Hàm Decimal, không phải API khẩu phần hoàn chỉnh
│   │   │   ├── health/health.controller.ts
│   │   │   ├── app.module.ts
│   │   │   ├── config.ts
│   │   │   └── main.ts
│   │   ├── .env.example
│   │   ├── prisma.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── web/
│       ├── src/
│       │   ├── app/
│       │   │   ├── dang-nhap/
│       │   │   └── bang-dieu-khien/ # layout chung, sáu tổng quan và 30 danh mục
│       │   │       ├── quan-tri/
│       │   │       ├── ban-giam-hieu/
│       │   │       ├── dinh-duong/
│       │   │       ├── nha-bep/
│       │   │       ├── giao-vien/
│       │   │       └── phu-huynh/
│       │   ├── thanh-phan/   # bo-cuc, dieu-huong, bang-bieu, bieu-mau
│       │   ├── chuc-nang/    # xac-thuc, thuc-don, tre-em, diem-danh, kho, bao-cao
│       │   └── tien-ich/     # api.ts và phan-quyen.ts
│       ├── .env.example
│       ├── next.config.ts
│       ├── postcss.config.mjs
│       └── package.json
├── docs/
│   ├── BUOI-1.md            # Báo cáo kết quả kiểm thử
│   ├── BUOI-3.md            # Kết quả migration, seed, kết nối database
│   ├── BUOI-3-DOI-CHIEU.md   # Cập nhật sau khi đọc đặc tả 2.0
│   ├── BUOI-5.md            # Xác thực, phân quyền, kết quả kiểm thử
│   ├── CAU-TRUC-WEB.md      # Mốc tổ chức Web ban đầu
│   ├── database/            # ERD, giải thích bảng và từ điển cột
│   └── minh-chung/          # Ảnh minh chứng đã chọn để đưa lên GitHub
├── scripts/smoke.mjs
├── tests/dashboard.spec.ts
├── playwright.config.ts
├── .gitattributes
├── .gitignore
├── package-lock.json
├── package.json
└── README.md
```

## Chụp minh chứng báo cáo buổi 1

1. Chạy `npm run dev` tại thư mục gốc và giữ terminal mở.
2. Mở **http://localhost:3000** trên Edge/Chrome. Đặt cửa sổ khoảng 1440 px hoặc dùng zoom 80–90% để thấy dashboard và JSON cùng lúc.
3. Đợi **“Kết nối thành công”**, **HTTP 200 OK**, thời gian phản hồi và JSON có `"status": "ok"`. Nhấn **“Kiểm tra lại”** để lấy số liệu mới rồi chụp bằng `Win+Shift+S`.
4. Mở **http://localhost:3001/api/health** ở tab khác, chụp phản hồi JSON.
5. Chụp terminal có kết quả `npm run build`, `npm run test:smoke`, `npm run test:browser` để minh chứng build và kết nối.
6. Có thể dùng ảnh tự động trong `artifacts/nutrinest-desktop.png` và `artifacts/nutrinest-mobile.png` sau khi chạy browser test.

Ảnh minh chứng Buổi 1 đã lưu cùng mã nguồn: [giao diện máy tính](docs/minh-chung/giao-dien-may-tinh.png), [giao diện điện thoại](docs/minh-chung/giao-dien-dien-thoai.png), [trạng thái mất kết nối](docs/minh-chung/trang-thai-mat-ket-noi.png). Xem [báo cáo kiểm thử chi tiết](docs/BUOI-1.md).

## Chụp minh chứng Buổi 3

1. Chụp kết quả `pg_isready`, `npm run db:status`, `npm run test:database` và `npm run test:spec`.
2. Mở `http://localhost:3001/api/health/database` và `http://localhost:3001/api/roles` để chụp kết quả API thực tế.
3. Trong pgAdmin, mở database `nutrinest` → Schemas → public → Tables để xem các bảng và quan hệ. Không chụp màn hình có mật khẩu hoặc chuỗi kết nối.
4. Mở [ERD](docs/database/ERD.md) trên GitHub để xem sơ đồ; `npm run db:erd` tạo lại sơ đồ và từ điển cột từ Prisma schema.

## Cập nhật mã nguồn lên GitHub

- Đưa lên Git: mã nguồn Web và Backend, cấu hình dự án, `package-lock.json`, tệp `.env.example`, bài kiểm thử, README, báo cáo và ảnh minh chứng đã chọn.
- Giữ trên máy: `.env`, `.env.local`, `node_modules`, `.next`, `dist`, Prisma Client tự sinh, bản sao lưu database, nhật ký và kết quả kiểm thử tự sinh. Các tệp này đã được cấu hình bỏ qua trong `.gitignore`; các tệp SQL migration vẫn được đưa vào Git.
- Viết thông điệp commit mới và nội dung báo cáo bằng tiếng Việt; giữ nguyên tên lệnh, tên thư viện và định danh kỹ thuật.
- Sau khi staging, chạy `npm run check:secrets` để kiểm tra tệp được theo dõi và nội dung staging có chứa mật khẩu PostgreSQL/mật khẩu mẫu trong `.env` cục bộ hay không. Đây là kiểm tra theo cấu hình cục bộ, không thay thế công cụ quét mọi loại bí mật.
- Nhánh chính duy nhất là **`main`**, bao gồm công việc Buổi 1, Buổi 3 và Buổi 5; đã push và xác minh là nhánh mặc định GitHub. Các buổi tiếp theo tiếp tục commit/push trên `main`, không tự tạo nhánh theo buổi mới. Quy tắc được lưu tại [AGENTS.md](AGENTS.md).
- Tự tạo commit tiếng Việt và push sau từng mốc hoàn chỉnh đã kiểm thử, không chờ hết buổi hoặc hỏi lại cho các mốc đã được giao. Giữ nguyên lịch sử, không force push hoặc reset để bỏ commit.
- Chỉ xóa nhánh nguồn sau khi kiểm thử, push thành công và xác minh remote chứa toàn bộ commit nguồn. Nếu thiếu xác thực GitHub, giữ nhánh nguồn và báo phần push chưa hoàn tất.
- Xem [báo cáo gộp Buổi 3](docs/GOP-BUOI-3.md) về các commit, phạm vi kiểm thử và việc giữ nguyên database đã có migration Buổi 5.
- Xem [báo cáo hợp nhất vào main](docs/GOP-MAIN.md) để phân biệt quy trình hiện hành với các báo cáo nhánh cũ đã lưu làm lịch sử.

## Xử lý lỗi thường gặp

- **Cổng bị chiếm**: xem tiến trình bằng `Get-NetTCPConnection -LocalPort 3000,3001 -State Listen`. Dừng đúng ứng dụng bạn biết đang chiếm cổng rồi chạy lại. Không đổi cổng ngẫu nhiên vì buổi 1 quy định 3000/3001.
- **Web báo chưa kết nối**: kiểm tra terminal Backend, gọi trực tiếp health; kiểm tra `NEXT_PUBLIC_API_URL` và `CORS_ORIGINS`. Dùng `localhost` đồng nhất cho cả hai dịch vụ.
- **Sau đổi `.env` vẫn dùng URL cũ**: dừng Web, build lại nếu dùng production, rồi chạy lại.
- **PostgreSQL không nhận kết nối**: kiểm tra dịch vụ Windows và cổng 5432, thông tin trong `apps/api/.env`, quyền tài khoản và ký tự đặc biệt trong mật khẩu đã mã hóa URL. Không đưa URL thật vào log hoặc Git.
- **Thiếu Prisma Client**: chạy `npm run db:generate`. Các lệnh dev, build và typecheck của Backend cũng tự sinh Client trước khi thực hiện.
- **Lỗi tải npm/GitHub**: kiểm tra mạng và proxy. Không xóa `.git` hay `package-lock.json` để sửa lỗi mạng.

Tham khảo cấu hình: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [NestJS CORS](https://docs.nestjs.com/security/cors).
