# NutriNest 🌱

Hệ thống quản lý khẩu phần ăn trẻ mầm non. **Buổi 1** xây dựng nền tảng Web ↔ Backend và kiểm tra kết nối thực tế.

Web tiếng Việt, giao diện xanh lá và kem, hỗ trợ máy tính và điện thoại. Dashboard gọi trực tiếp API từ trình duyệt, hiển thị trạng thái, thời gian phản hồi, thời điểm kiểm tra và JSON thực tế. Tự kiểm tra mỗi 30 giây, có nút thử lại và thời gian chờ 5 giây. Khi API lỗi, giao diện hiển thị lỗi và không dùng dữ liệu giả.

## Công nghệ và phạm vi

- Web: Next.js 16, React 19, TypeScript, Tailwind CSS 4 — **http://localhost:3000**.
- Backend: NestJS 11, TypeScript — **http://localhost:3001**.
- API: **GET http://localhost:3001/api/health**.
- npm workspaces: cài thư viện một lần tại thư mục gốc; phiên bản chính xác được lưu trong `package-lock.json`.
- Backend biên dịch bằng `tsc`; `tsc-watch` tự biên dịch và khởi động lại khi sửa mã. Không cần cài Nest CLI toàn cục.
- Chưa triển khai PostgreSQL, đăng nhập, quản lý trẻ, lớp, thực đơn và tính khẩu phần. Các mục nghiệp vụ được ghi “Sắp có” và vô hiệu hóa.

## Chạy trên Windows (PowerShell)

Cài **Node.js 22 trở lên** kèm npm 10+ và Git. Môi trường kiểm thử thực tế dùng Node.js 24.13.0, npm 11.6.2. Nếu PowerShell chặn `npm.ps1`, thay `npm` bằng `npm.cmd` trong các lệnh bên dưới.

### 1. Lấy mã nguồn

```powershell
git clone --branch codex/buoi-1 https://github.com/huy2005okbro-netizen/Th-c-t-p.git NutriNest
cd NutriNest
```

Nếu đã có dự án tại `D:\NutriNest`, mở PowerShell và chạy `Set-Location D:\NutriNest`; không cần clone đè lên thư mục hiện có.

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
```

Web — `apps/web/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Không thêm `/api` vào cuối `NEXT_PUBLIC_API_URL`. Web tự ghép `/api/health`. Biến `NEXT_PUBLIC_*` là thông tin công khai được đưa vào mã trình duyệt; không đặt mật khẩu hoặc token trong đó. Sau khi đổi URL, khởi động lại Web; với bản production cần build lại.

Backend kiểm tra định dạng PORT và các origin khi khởi động. CORS chỉ cho phép các origin trong danh sách, không bật credentials. Khi thay địa chỉ Web, cập nhật `CORS_ORIGINS` tương ứng; không thêm dấu `/` cuối origin. CORS là chính sách của trình duyệt, không phải cơ chế xác thực API.

### 3. Khởi động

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

### 4. Build và chạy bản production

```powershell
npm run build
npm run typecheck
npm start
```

Dừng bản dev trước khi chạy bản production vì cả hai dùng cổng 3000 và 3001. `npm start` chạy mã đã build. Muốn Backend báo môi trường production, đặt `NODE_ENV=production` trong `apps/api/.env` trước khi khởi động.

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
  "uptime": 12
}
```

HTTP 200, `Content-Type: application/json`, `Cache-Control: no-store`. Health chỉ xác nhận tiến trình Backend đang phản hồi; chưa kiểm tra cơ sở dữ liệu.

## Kiểm thử thực tế

Build xong và để hai dịch vụ chạy (`npm start` hoặc `npm run dev`), mở terminal thứ hai:

```powershell
npm run test:smoke
npm run test:browser
```

- Smoke: cấu hình môi trường hợp lệ/không hợp lệ, health HTTP 200 và schema, timestamp mới, CORS GET/preflight/origin lạ, route không tồn tại 404, Web HTTP 200.
- Browser: dùng Microsoft Edge headless đã cài trên Windows; kiểm tra Web gọi API thật qua CORS, nút thử lại, khôi phục sau lỗi mạng, HTTP 503, JSON sai định dạng, timeout, tự cập nhật 30 giây, bố cục mobile và menu.
- Các tình huống lỗi trình duyệt được mô phỏng có chủ đích trong bài kiểm thử; ca thành công và khôi phục gọi Backend thật.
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
│   │   ├── src/
│   │   │   ├── health/health.controller.ts
│   │   │   ├── app.module.ts
│   │   │   ├── config.ts
│   │   │   └── main.ts
│   │   ├── .env.example
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── web/
│       ├── src/
│       │   ├── app/          # Trang chủ, layout, CSS, favicon
│       │   └── components/   # Dashboard, minh họa SVG cục bộ
│       ├── .env.example
│       ├── next.config.ts
│       ├── postcss.config.mjs
│       └── package.json
├── docs/
│   ├── BUOI-1.md            # Báo cáo kết quả kiểm thử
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

## Cập nhật mã nguồn lên GitHub

- Đưa lên Git: mã nguồn Web và Backend, cấu hình dự án, `package-lock.json`, tệp `.env.example`, bài kiểm thử, README, báo cáo và ảnh minh chứng đã chọn.
- Giữ trên máy: `.env`, `.env.local`, `node_modules`, `.next`, `dist`, nhật ký và kết quả kiểm thử tự sinh. Các tệp này đã được cấu hình bỏ qua trong `.gitignore`.
- Viết thông điệp commit mới và nội dung báo cáo bằng tiếng Việt; giữ nguyên tên lệnh, tên thư viện và định danh kỹ thuật.
- Kiểm tra phần thay đổi trước khi commit; nếu có thay đổi mã nguồn, chạy lại các kiểm tra phù hợp rồi đẩy lên nhánh `codex/buoi-1`. Giữ nguyên các commit đã đẩy trước đó.

## Xử lý lỗi thường gặp

- **Cổng bị chiếm**: xem tiến trình bằng `Get-NetTCPConnection -LocalPort 3000,3001 -State Listen`. Dừng đúng ứng dụng bạn biết đang chiếm cổng rồi chạy lại. Không đổi cổng ngẫu nhiên vì buổi 1 quy định 3000/3001.
- **Web báo chưa kết nối**: kiểm tra terminal Backend, gọi trực tiếp health; kiểm tra `NEXT_PUBLIC_API_URL` và `CORS_ORIGINS`. Dùng `localhost` đồng nhất cho cả hai dịch vụ.
- **Sau đổi `.env` vẫn dùng URL cũ**: dừng Web, build lại nếu dùng production, rồi chạy lại.
- **Lỗi tải npm/GitHub**: kiểm tra mạng và proxy. Không xóa `.git` hay `package-lock.json` để sửa lỗi mạng.

Tham khảo cấu hình: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [NestJS CORS](https://docs.nestjs.com/security/cors).
