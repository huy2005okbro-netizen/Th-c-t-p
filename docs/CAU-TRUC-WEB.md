# Cấu trúc Web cho sáu vai trò

Ngày thực hiện: 25/12/2026, trực tiếp trên `main`. Không tạo dự án hoặc nhánh mới, không sửa schema/migration, không reset hoặc xóa dữ liệu có sẵn.

## Hiện trạng trước khi sửa

Web có `app/dang-nhap`, `tong-quan`, `tai-khoan`, `quan-tri`; các thành phần và xác thực nằm trong `components/`, `lib/`. Đã có đăng nhập/đăng xuất bằng phiên PostgreSQL, hồ sơ cá nhân, API tài khoản ADMIN và trang kiểm tra kết nối. Chưa có bố cục dashboard dùng chung hoặc API đọc theo lớp/trẻ cho các màn nghiệp vụ.

Trước khi sửa đã kiểm tra Git sạch trên `main`, remote mặc định `main`, API health thực tế HTTP 200 và PostgreSQL `up`. Đã sao lưu tại `backups/cau-truc-vai-tro/` và kiểm tra archive bằng `pg_restore --list`; baseline trước thay đổi có 68 bảng/222 bản ghi. Bản sao lưu và baseline chỉ lưu cục bộ, bị Git bỏ qua.

## Cấu trúc hiện hành

Thư mục Web vẫn là `apps/web`, nằm trong npm workspaces hiện có:

```text
apps/web/src/
├── app/
│   ├── dang-nhap/page.tsx
│   └── bang-dieu-khien/
│       ├── layout.tsx                 # Phiên và bố cục chung
│       ├── page.tsx                   # Điều hướng theo vai trò được cấp
│       ├── error.tsx                  # Lỗi tiếng Việt, không dữ liệu giả
│       ├── tai-khoan/page.tsx         # Hồ sơ cá nhân của mọi vai trò
│       ├── quan-tri/
│       │   ├── page.tsx
│       │   ├── tai-khoan/page.tsx
│       │   ├── lop-hoc/page.tsx
│       │   ├── tre-em/page.tsx
│       │   └── nhat-ky/page.tsx
│       ├── ban-giam-hieu/
│       │   ├── page.tsx
│       │   ├── duyet-thuc-don/page.tsx
│       │   ├── canh-bao/page.tsx
│       │   └── bao-cao/page.tsx
│       ├── dinh-duong/
│       │   ├── page.tsx
│       │   ├── nguyen-lieu/page.tsx
│       │   ├── mon-an/page.tsx
│       │   ├── thuc-don/page.tsx
│       │   ├── khau-phan/page.tsx
│       │   ├── du-tru/page.tsx
│       │   └── chi-phi/page.tsx
│       ├── nha-bep/
│       │   ├── page.tsx
│       │   ├── chuan-bi-bua-an/page.tsx
│       │   ├── kho/page.tsx
│       │   ├── nha-cung-cap/page.tsx
│       │   └── kiem-thuc-luu-mau/page.tsx
│       ├── giao-vien/
│       │   ├── page.tsx
│       │   ├── lop-cua-toi/page.tsx
│       │   ├── diem-danh/page.tsx
│       │   ├── bao-nghi/page.tsx
│       │   ├── chot-suat/page.tsx
│       │   └── tinh-trang-an/page.tsx
│       └── phu-huynh/
│           ├── page.tsx
│           ├── con-cua-toi/page.tsx
│           ├── thuc-don/page.tsx
│           ├── bao-nghi/page.tsx
│           ├── tinh-trang-an/page.tsx
│           └── thong-bao/page.tsx
├── thanh-phan/
│   ├── bo-cuc/                        # Khung, nội dung chung, trang kết nối và minh họa cũ
│   ├── dieu-huong/                    # Thanh bên và thông tin phiên/đăng xuất
│   ├── bang-bieu/                     # Bảng có phân trang, trạng thái trống, cuộn mobile
│   └── bieu-mau/                      # Đăng nhập và tìm kiếm
├── chuc-nang/
│   ├── xac-thuc/                      # Kiểu tài khoản, đọc phiên, yêu cầu vai trò
│   ├── thuc-don/                      # Truy vấn danh mục thực đơn/dinh dưỡng
│   ├── tre-em/                        # Truy vấn lớp và trẻ theo phạm vi
│   ├── diem-danh/                     # Truy vấn điểm danh/nghỉ/chốt suất/tình trạng ăn
│   ├── kho/                           # Truy vấn bếp/kho/nhà cung cấp/kiểm thực
│   └── bao-cao/                       # Truy vấn báo cáo và nhật ký
└── tien-ich/
    ├── api.ts                        # Kết nối API phía server, cookie không ra JavaScript
    └── phan-quyen.ts                  # Vai trò, menu và đường dẫn dùng chung
```

Các `page.tsx` trong danh mục đều gọi bộ hiển thị dùng chung và API thật, có kiểm tra quyền trên từng lần render; không phải trang rỗng. Không sao chép bố cục hoặc logic lấy phiên vào từng màn. Điều hướng của người có nhiều vai trò chỉ hiển thị các không gian đã được cấp.

Giữ `/` để kiểm tra kết nối. Giữ `/tong-quan`, `/tai-khoan`, `/quan-tri` làm chuyển hướng đã xác thực tới cấu trúc mới, tránh làm hỏng liên kết cũ. Tuyến kỹ thuật `/api/auth/[action]` tiếp tục tương thích API đăng nhập hiện có; không thay đổi định dạng mật khẩu hoặc cookie.

## Chức năng thực sự chạy được

| Vai trò | Dữ liệu có thể xem từ PostgreSQL |
| --- | --- |
| Quản trị viên | Tổng quan tài khoản/lớp/trẻ; danh sách tài khoản kèm vai trò/trạng thái; lớp, hồ sơ trẻ và nhật ký đã lưu |
| Ban giám hiệu | Phiên bản chờ duyệt; phiên bản cần rà soát/chỉnh sửa; báo cáo đếm trạng thái thực đơn trong trường |
| Dinh dưỡng | Nguyên liệu với dưỡng chất hiện có; phiên bản món/thực đơn; bản tính định lượng; dòng dự trù và chi phí dự kiến đã lưu |
| Nhà bếp | Kế hoạch bữa ăn gắn bản chốt; tồn lô và khả dụng; nhà cung cấp; hồ sơ kiểm thực và lưu mẫu |
| Giáo viên | Lớp được phân công; điểm danh theo bữa, yêu cầu nghỉ, phiên bản chốt suất và tình trạng ăn trong lớp phụ trách |
| Phụ huynh | Hồ sơ trẻ có liên kết xác minh; thực đơn đã công bố cho lớp của trẻ; yêu cầu nghỉ do mình gửi; tình trạng ăn đã chia sẻ và thông báo đúng người nhận |

Tất cả danh mục đều có dữ liệu phân trang, tìm kiếm, trạng thái trống/lỗi rõ ràng. Dữ liệu đang dùng vẫn là dữ liệu mẫu đã có trong PostgreSQL; không bổ sung dữ liệu giao diện giả khi API lỗi. Bản thực đơn kế thừa chưa được công bố không xuất hiện cho phụ huynh; liên kết chưa xác minh không mở hồ sơ trẻ. Đây là kết quả truy vấn đúng quyền, không phải lỗi hoặc lý do để thêm mẫu giả.

Đăng nhập, đăng xuất/thu hồi phiên, hồ sơ cá nhân, kiểm tra quyền giao diện/Backend và điều hướng sáu vai trò hoạt động. Nhãn, thông báo, trạng thái và menu đều dùng tiếng Việt có dấu; mã định danh/email và tên sản phẩm giữ đúng dữ liệu gốc.

## Phần chưa triển khai

Chưa có thao tác tạo/sửa/khóa tài khoản, cấp vai trò, quản lý lớp/trẻ qua biểu mẫu, duyệt/trả lại/công bố thực đơn, ghi điểm danh/báo nghỉ/chốt suất/tình trạng ăn, nhập/xuất kho hoặc ghi/xác nhận kiểm thực/lưu mẫu qua Web. Không có nút giả thực hiện các nghiệp vụ này. Các trang ghi rõ **chế độ xem**; có tên màn nghiệp vụ không đồng nghĩa đã hoàn thành luồng ghi.

Khẩu phần/chi phí hiện chỉ xem các bản tính đã lưu, không phải bộ lập thực đơn hoặc tính toán đầy đủ. Báo cáo hiện chỉ tổng hợp trạng thái phiên bản, chưa có báo cáo dinh dưỡng/chi phí toàn diện hoặc xuất Excel/PDF. Nhật ký chỉ đọc các bản ghi hiện có, chưa bổ sung audit cho các nghiệp vụ chưa có.

## Quyền và tái sử dụng

- `app/bang-dieu-khien/layout.tsx`: xác thực và bố cục duy nhất.
- `tien-ich/phan-quyen.ts`: cấu hình sáu vai trò/menu/đường dẫn; không dùng ẩn nút làm lớp bảo vệ duy nhất.
- `chuc-nang/xac-thuc/phien-may-chu.ts`: đọc phiên theo request và kiểm tra quyền trước khi render từng trang. Cache phiên chỉ trong lần render phía server, không chia sẻ giữa tài khoản.
- `thanh-phan/bo-cuc/noi-dung-chuc-nang.tsx`: lấy dữ liệu, xử lý lỗi, tiêu đề, bảng và bộ lọc chung. Các mô-đun `chuc-nang/*/truy-van.ts` giới hạn danh mục theo nhóm nghiệp vụ.
- NestJS `dashboard/`: truy vấn có chọn trường và giới hạn phạm vi ngay tại database. Sai vai trò 403; mã lớp/trẻ ngoài phạm vi 404; trường cố ghi đè quyền hoặc bộ lọc sai 400; chưa có phiên 401.
- Giáo viên dựa trên phân công lớp và phân lớp hiện tại của trẻ. Phụ huynh cần xác minh tài khoản/liên kết; mỗi loại dữ liệu còn kiểm tra người gửi, người nhận, công bố hoặc chia sẻ tương ứng.
- Thao tác trên mobile có tên truy cập rõ ràng, chờ giao diện sẵn sàng trước khi gửi; giữ bảo vệ tranh chấp giữa đăng xuất và kiểm tra phiên nền.

## Các tệp đã chuyển và bổ sung

| Trước | Hiện tại |
| --- | --- |
| `components/login-form.tsx` | `thanh-phan/bieu-mau/mau-dang-nhap.tsx` |
| `components/session-panel.tsx` | `thanh-phan/dieu-huong/thong-tin-phien.tsx` |
| `components/health-dashboard.tsx` | `thanh-phan/bo-cuc/trang-ket-noi.tsx` |
| `components/garden-plate.tsx` | `thanh-phan/bo-cuc/minh-hoa-bua-an.tsx` |
| `lib/auth-types.ts` | `chuc-nang/xac-thuc/kieu.ts` |
| `lib/auth-server.ts` | `chuc-nang/xac-thuc/phien-may-chu.ts` và phần kết nối ở `tien-ich/api.ts` |

Bổ sung 6 trang tổng quan, 27 trang danh mục, bố cục/CSS chung, hồ sơ trong dashboard và trang lỗi/không tìm thấy tiếng Việt. Cập nhật import, trang đăng nhập, proxy xác thực và ba tuyến cũ. Backend bổ sung `dashboard.{config,controller,service,module}.ts`, tích hợp tại `app.module.ts`; thêm `test-dashboard.ts` và script npm. Kiểm thử Web cập nhật `tests/auth.spec.ts`, thêm `tests/role-structure.spec.ts`; giữ các bài dashboard cũ.

## Cách mở

Chạy `npm run dev` tại `D:\NutriNest`, mở `http://localhost:3000/dang-nhap`. Dùng các tài khoản mẫu đã có ở README; mật khẩu lấy trực tiếp trong `.env` cục bộ, không in vào báo cáo. Sau đăng nhập được chuyển tới `/bang-dieu-khien/<vai-tro>`. API vẫn cổng 3001 và PostgreSQL cổng 5432.

## Kiểm tra thực tế sau khi sắp xếp

| Kiểm tra | Kết quả |
| --- | --- |
| Build Web/Backend và TypeScript | Thành công; các trang dashboard được render theo request |
| `npm run test:browser` | 23/23 bài trên Edge, gồm xác thực, toàn bộ danh mục sáu vai trò, mobile và dashboard cũ |
| `npm run test:dashboard` | 12/12 nhóm, gồm 30 cặp sai vai trò và đổi mã lớp/trẻ ngoài phạm vi |
| `npm run test:auth` | 20/20 nhóm |
| `npm run test:database` | 21/21 nhóm; seed chạy lại không đổi dữ liệu tài khoản |
| `npm run test:spec` | 34/34 nhóm |
| `npm run test:smoke` | 10/10 nhóm HTTP/API/CORS và kết nối PostgreSQL thật |
| Bảo toàn dữ liệu | 222/222 bản ghi trước thay đổi giữ nguyên mọi giá trị; chỉ thêm 26 bản ghi lịch sử phiên từ kiểm thử |
| Migration | Giữ nguyên 7 migration và checksum; không sửa schema |
| Tệp/thư mục | Không có trang hoặc thư mục nguồn rỗng; không còn `src/components`/`src/lib` song song |
| Log và fixture | Không chứa mật khẩu/token; không còn fixture tài khoản/lớp/trẻ do bài thử tạo |

Bài duyệt từng danh mục so số dòng và giá trị hiển thị với API thật, không chỉ kiểm tra trang có tiêu đề. Ca lỗi mạng/timeout của bài hồi quy được mô phỏng có chủ đích; các ca thành công dùng PostgreSQL thật. Đã sửa tên truy cập của nút đăng xuất mobile và trạng thái sẵn sàng trước tương tác; ca tranh chấp đăng xuất với kiểm tra phiên nền vẫn đạt.

Minh chứng: [metadata/checksum](minh-chung/cau-truc-web/ket-qua.json), [quản trị](minh-chung/cau-truc-web/quan-tri.png), [ban giám hiệu](minh-chung/cau-truc-web/ban-giam-hieu.png), [dinh dưỡng](minh-chung/cau-truc-web/dinh-duong.png), [nhà bếp](minh-chung/cau-truc-web/nha-bep.png), [giáo viên](minh-chung/cau-truc-web/giao-vien.png), [phụ huynh](minh-chung/cau-truc-web/phu-huynh.png), [mobile](minh-chung/cau-truc-web/mobile.png). Chỉ lưu ảnh không chứa mật khẩu/cookie hoặc hồ sơ trẻ thật; dữ liệu mẫu vẫn được ghi đúng bản chất là mẫu.

Mốc Backend đã commit/push riêng tại `6b6cbb7`; mốc Web được commit/push tiếp trên `main` sau khi đủ kiểm thử và quét bí mật.
