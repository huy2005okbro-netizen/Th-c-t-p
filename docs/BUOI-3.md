# Báo cáo Buổi 3 — PostgreSQL và thiết kế dữ liệu NutriNest

> Đây là báo cáo lần triển khai đầu khi chưa nhận được Word. Bản cập nhật sau khi đọc đặc tả 2.0 ngày 24/12/2026 nằm tại [Báo cáo đối chiếu](BUOI-3-DOI-CHIEU.md), gồm schema 68 bảng và các kiểm tra bổ sung. Những số liệu 31 bảng bên dưới được giữ như mốc lịch sử.

Ngày thực hiện: **23/12/2026**. Dự án: `D:\NutriNest`. Nhánh: `codex/buoi-3`, kế thừa toàn bộ lịch sử Buổi 1.

## Căn cứ thiết kế

Người dùng đã xác nhận sáu vai trò: Quản trị hệ thống, Ban giám hiệu, Chuyên viên dinh dưỡng, Nhân viên bếp, Giáo viên và Phụ huynh.

Đã tìm trong thư mục dự án nhưng **không có `Dac_ta_chi_tiet_NutriNest.docx`**. Vì vậy schema được thiết kế theo phạm vi NutriNest đã trao đổi, với các giả định ghi rõ trong [giải thích thiết kế](database/THIET-KE.md); chưa thể đối chiếu với nội dung DOCX.

## Kết quả cơ sở dữ liệu

- Dịch vụ Windows `postgresql-x64-17` đang chạy; `pg_isready -h localhost -p 5432` báo **accepting connections**.
- Đăng nhập thành công vào PostgreSQL **17.12**. Trước khi thực hiện, máy chỉ có database mặc định `postgres` ngoài các database template; chưa có NutriNest.
- Tạo database **`nutrinest`** mã hóa UTF-8. Không sửa hoặc xóa database `postgres` hay thay đổi cấu hình máy chủ.
- Thêm Prisma ORM **7.10.1**, adapter `pg` và `DatabaseModule`/`PrismaService` vào Backend NestJS hiện có.
- Tạo **31 bảng nghiệp vụ, 31 khóa chính, 48 khóa ngoại**, bảy enum; có chỉ mục, UNIQUE, CHECK và trigger bảo vệ lượng xuất kho.
- Có thêm bảng kỹ thuật `_prisma_migrations` của Prisma; không tính vào 31 bảng nghiệp vụ.
- Seed tạo **95 bản ghi nghiệp vụ**, gồm sáu vai trò, sáu tài khoản, một trường, bốn lớp, hai trẻ và dữ liệu liên kết cho tất cả 31 bảng. Không dùng thông tin cá nhân thật.

Hai migration đã được áp dụng:

1. `20261223000100_khoi_tao_nutrinest`: bảng, enum, khóa chính, khóa ngoại và chỉ mục cơ bản.
2. `20261223000200_rang_buoc_nghiep_vu`: CHECK, chỉ mục điều kiện và trigger kho.

`prisma migrate status` xác nhận **Database schema is up to date**. Chạy lại `migrate deploy` báo **No pending migrations to apply**.

## Bảo toàn dữ liệu và thông tin đăng nhập

- Giữ nguyên mã nguồn và lịch sử Git hiện có. Không reset database, truncate, drop bảng hoặc xóa dữ liệu để chạy migration/seed.
- Seed dùng giao dịch và `upsert` không cập nhật bản ghi hiện có. Kiểm thử đã chạy lại seed và so sánh số bản ghi từng bảng cùng toàn bộ dữ liệu tài khoản; kết quả giữ nguyên.
- Mật khẩu PostgreSQL chỉ lưu trong `DATABASE_URL` của `apps/api/.env` trên máy, được mã hóa đúng quy tắc URL. Không ghi giá trị này vào tài liệu, mã nguồn, log báo cáo hoặc Git.
- Mật khẩu tài khoản mẫu được sinh ngẫu nhiên, chỉ lưu trong `SEED_DEMO_PASSWORD` của `.env`. Database lưu hash scrypt với salt riêng từng tài khoản.
- `.gitignore` loại trừ `.env`, Prisma Client tự sinh, thư viện, build, nhật ký, kết quả kiểm thử và thư mục sao lưu database; vẫn theo dõi đầy đủ SQL migration.

## Kiểm thử

| Kiểm tra | Kết quả |
| --- | --- |
| PostgreSQL service/cổng 5432 và đăng nhập | Đạt |
| Prisma schema validate và generate | Đạt |
| Tạo database, áp dụng hai migration, seed | Đạt |
| Chạy lại migration | Không có migration chờ |
| `npm run test:database` | Đạt 21/21 nhóm |
| `npm run build` | Web và Backend build thành công |
| `npm run typecheck` | Web, Backend, seed và công cụ database đạt |
| `npm ci` | Cài đặt tái lập từ lockfile thành công |
| `npm run test:smoke` | Đạt 10/10 nhóm HTTP/CORS/API database |
| `npm run test:browser` | Đạt 7/7 bài kiểm thử Edge desktop/mobile |
| npm audit sau vá phụ thuộc | 0 lỗ hổng |
| ERD | Mermaid phân tích thành công, Edge render được SVG đủ 31 bảng/48 quan hệ |

Các nhóm kiểm thử database:

1. Tất cả 31 bảng nghiệp vụ tồn tại và có dữ liệu mẫu.
2. PostgreSQL thực sự có 31 khóa chính, 48 khóa ngoại và các CHECK.
3. Sáu tài khoản được gán đủ sáu vai trò; mật khẩu băm đúng, salt riêng.
4. Prisma đọc quan hệ thực đơn → bữa → món → công thức.
5. Email trùng khác hoa/thường bị UNIQUE từ chối.
6. Khóa ngoại từ chối trẻ không tồn tại.
7. Khóa ngoại ghép từ chối phân lớp giữa hai trường.
8. Chỉ một phân lớp chưa kết thúc cho mỗi trẻ.
9. Dinh dưỡng âm bị CHECK từ chối.
10. Tỷ lệ ăn vượt 100% bị từ chối.
11. Thực đơn duyệt thiếu người duyệt bị từ chối.
12. Đánh giá ngoài 1–5 bị từ chối.
13. Người chưa liên kết với trẻ không thể tạo phản hồi cho trẻ đó.
14. Không thể gán thực đơn sang nhóm tuổi khác.
15. Dòng xuất phải đúng nguyên liệu của lô nhập.
16. Không thể xuất vượt lượng nhập của lô.
17. Không thể giảm lượng nhập xuống dưới lượng đã xuất.
18. RESTRICT bảo vệ trẻ đang có dữ liệu liên quan.
19. Health xử lý database lỗi bằng HTTP 503 và thông báo chung, qua kiểm thử controller.
20. Seed chạy lại không thêm bản ghi trùng hoặc đổi dữ liệu tài khoản.
21. Checksum SHA-256 của hai migration trong PostgreSQL khớp tệp SQL; tệp dùng LF để ổn định trên Windows và Git.

Các phép thử thay đổi dữ liệu để kiểm tra ràng buộc đều nằm trong giao dịch **ROLLBACK**. Không dừng dịch vụ PostgreSQL để mô phỏng lỗi; ca health lỗi dùng kiểm thử controller riêng.

## Tài liệu và chạy lại

- [ERD đầy đủ](database/ERD.md), [nguồn Mermaid](database/nutrinest-erd.mmd).
- [ERD dạng SVG để mở và phóng to](database/nutrinest-erd.svg), đã kiểm tra bằng Mermaid và Edge headless.
- [Giải thích 31 bảng, quan hệ và các giả định](database/THIET-KE.md).
- [Từ điển toàn bộ cột](database/TU-DIEN-COT.md).
- [README hướng dẫn Windows](../README.md).
- Phản hồi API đã chụp ngày thực hiện: [health PostgreSQL](minh-chung/buoi-3/ket-noi-postgresql.json), [sáu vai trò](minh-chung/buoi-3/sau-vai-tro.json). Đây là bản ghi minh chứng, không phải endpoint trực tiếp.

```powershell
Set-Location D:\NutriNest
npm ci
# Kiểm tra apps/api/.env trên máy trước khi chạy; không ghi mật khẩu vào Git.
npm run db:setup
npm run db:status
npm run test:database
npm run build
npm start
```

Trong terminal thứ hai:

```powershell
npm run test:smoke
npm run test:browser
Invoke-RestMethod http://localhost:3001/api/health/database | ConvertTo-Json
Invoke-RestMethod http://localhost:3001/api/roles | ConvertTo-Json
```

Mở Web tại **http://localhost:3000**. JSON health trên Web có thêm `database.status = up`. Chụp terminal kiểm thử, API health/database, API roles và sơ đồ ERD để làm minh chứng Buổi 3; tránh chụp tệp `.env`.

## Phạm vi còn lại

Schema và dữ liệu vai trò là nền tảng cho các buổi sau. Chưa có đăng nhập/phân quyền API, giao diện CRUD, bộ tính khẩu phần, cảnh báo dị ứng hoặc đánh giá tăng trưởng. Dữ liệu dinh dưỡng mẫu không được dùng để lập khẩu phần thực tế.
