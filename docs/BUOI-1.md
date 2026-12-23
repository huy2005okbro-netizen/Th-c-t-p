# Báo cáo Buổi 1 — NutriNest

Ngày kiểm tra: **23/12/2026**. Workspace: `D:\NutriNest`.

## Hiện trạng ban đầu và Git

- Đã kiểm tra thư mục, các tệp cấu hình hướng dẫn và trạng thái Git trước khi tạo mã nguồn.
- Thư mục ban đầu chỉ có `.git`; chưa có commit, mã nguồn hay remote. Repository GitHub được cung cấp cũng chưa có ref/nhánh/commit tại thời điểm kiểm tra bằng `git ls-remote` và `git fetch`.
- Giữ nguyên `.git` hiện có, không tạo lại, không reset hoặc ghi đè lịch sử.
- Thêm remote `origin`: `https://github.com/huy2005okbro-netizen/Th-c-t-p.git`; làm việc trên nhánh `codex/buoi-1`.
- `.env`, thư viện, sản phẩm build và ảnh kiểm thử tự sinh trong `artifacts/` được bỏ qua trong Git. Tệp môi trường mẫu, lockfile và ảnh minh chứng đã chọn trong `docs/minh-chung/` được lưu cùng mã nguồn.
- Mã nguồn: [GitHub — nhánh codex/buoi-1](https://github.com/huy2005okbro-netizen/Th-c-t-p/tree/codex/buoi-1). Các commit mới và tài liệu báo cáo dùng tiếng Việt; giữ nguyên lịch sử đã đẩy.

## Hạng mục đã hoàn thành

| Yêu cầu | Kết quả |
| --- | --- |
| Next.js, TypeScript, Tailwind CSS | Web tại `apps/web`, cổng 3000 |
| NestJS, TypeScript | Backend tại `apps/api`, cổng 3001 |
| `GET /api/health` | HTTP 200, JSON trạng thái, tên dịch vụ, phiên bản, thời gian và uptime |
| Dashboard NutriNest | Giao diện tiếng Việt, responsive, minh họa SVG cục bộ |
| Kết nối API | Fetch từ trình duyệt, dữ liệu thật, độ trễ thực tế, retry và cập nhật 30 giây |
| Trạng thái lỗi | Lỗi mạng, HTTP lỗi, JSON sai, timeout 5 giây; xóa phản hồi thành công cũ khi lỗi |
| CORS | Danh sách origin qua môi trường, cho phép localhost và 127.0.0.1 cổng 3000 |
| Biến môi trường | Ví dụ cho hai app, kiểm tra cấu hình Backend khi khởi động |
| Windows | npm workspaces, lệnh chạy đồng thời, README PowerShell và xử lý lỗi |
| PostgreSQL/nghiệp vụ | Chưa triển khai theo phạm vi Buổi 1; các mục tương lai ghi “Sắp có” |

## Môi trường và thư viện thực tế

- Windows, PowerShell; Node.js **24.13.0**, npm **11.6.2**, Git **2.53.0.windows.1**.
- Next.js **16.5.3**, React **19.3.1**, Tailwind CSS **4.3.5**.
- NestJS **11.2.15**, TypeScript **5.9.3**, Playwright **1.66.1**.
- Backend biên dịch với `tsc`, tự build và khởi động lại khi phát triển bằng `tsc-watch`.
- Cài thư viện thành công; npm audit sau khi loại bỏ phụ thuộc CLI cũ báo **0 vulnerabilities**.

## Kiểm thử thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run build` | PASS — Backend và bản production Web đều build thành công |
| `npm run typecheck` | PASS — cả hai workspace |
| `npm start` | PASS — Next.js :3000 và NestJS :3001 khởi động thành công |
| `npm run dev` | PASS — Next.js dev và Backend TypeScript watch khởi động, smoke test 8/8 |
| `npm run test:smoke` | PASS — 8/8 nhóm kiểm tra HTTP/CORS/cấu hình |
| `npm run test:browser` | PASS — 7/7 bài kiểm thử Microsoft Edge headless |

Smoke test xác nhận trực tiếp:

1. Cấu hình mặc định và nhiều origin hợp lệ.
2. Từ chối PORT không hợp lệ, origin rỗng/wildcard/sai định dạng, NODE_ENV sai.
3. Health HTTP 200, JSON đúng schema, timestamp mới, `Cache-Control: no-store`.
4. Header CORS cho `http://localhost:3000` và `http://127.0.0.1:3000`.
5. Preflight OPTIONS HTTP 204 và cho phép GET.
6. Không cấp header CORS cho origin không được cho phép.
7. Route API không tồn tại trả HTTP 404.
8. Web trả HTTP 200, HTML tiếng Việt, có nội dung và bundle JavaScript.

Browser test xác nhận:

1. Desktop 1440×1100: trình duyệt fetch Backend thật, nhận HTTP 200, hiển thị đúng JSON, nút thử lại hoạt động, không lỗi JavaScript hoặc tràn ngang.
2. Mất kết nối: hiển thị lỗi và bỏ dữ liệu thành công; sau bỏ mô phỏng lỗi, thử lại khôi phục bằng API thật.
3. HTTP 503: hiển thị thông báo chính xác.
4. Phản hồi JSON không đúng hợp đồng: từ chối và hiển thị lỗi.
5. Yêu cầu không phản hồi: timeout sau 5 giây và cho phép thử lại.
6. Tiến đồng hồ kiểm thử 30 giây: tự gửi yêu cầu mới đến API thật.
7. Mobile 390×844: kết nối API, không tràn ngang, mở/đóng menu đúng và lưu ảnh.

Các ca lỗi được mô phỏng có chủ đích bằng Playwright; không thay Backend thật. Các ca thành công, thử lại, khôi phục và tự cập nhật đều gọi Backend đang chạy.

Kết nối ban đầu bị chặn khi tiến trình server chạy trong sandbox của công cụ. Đã dừng các tiến trình đó và chạy dịch vụ với quyền truy cập localhost được cho phép; các lần kiểm thử cuối đều thành công. Không cần thay đổi cấu hình máy hoặc tắt tường lửa.

Ảnh minh chứng tự động trên máy:

- `artifacts/nutrinest-desktop.png` — dashboard thành công.
- `artifacts/nutrinest-mobile.png` — giao diện điện thoại.
- `artifacts/nutrinest-offline.png` — trạng thái chưa kết nối.

Bản ảnh đã chọn để xem trực tiếp trên GitHub:

| Minh chứng | Ảnh |
| --- | --- |
| Máy tính: kết nối API thành công và hiển thị JSON thực tế | [Xem ảnh](minh-chung/giao-dien-may-tinh.png) |
| Điện thoại: giao diện thu gọn và kết nối API | [Xem ảnh](minh-chung/giao-dien-dien-thoai.png) |
| Mất kết nối: tình huống lỗi mạng được mô phỏng trong kiểm thử | [Xem ảnh](minh-chung/trang-thai-mat-ket-noi.png) |

![Giao diện NutriNest trên máy tính khi kết nối API thành công](minh-chung/giao-dien-may-tinh.png)

## Mở Web và chụp báo cáo

Tại PowerShell:

```powershell
Set-Location D:\NutriNest
npm run dev
```

Mở **http://localhost:3000**, đợi “Kết nối thành công” và JSON `"status": "ok"`, nhấn “Kiểm tra lại”, chụp bằng `Win+Shift+S`. Mở **http://localhost:3001/api/health** để chụp riêng JSON. Chụp thêm terminal build và kiểm thử nếu cần.

Các bước cài đặt đầy đủ, biến môi trường, cấu trúc thư mục và hướng dẫn chạy lại kiểm thử có trong [README](../README.md).
