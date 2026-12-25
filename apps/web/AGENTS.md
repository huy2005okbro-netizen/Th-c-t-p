<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Cấu trúc NutriNest

- Các trang chức năng nằm trong `src/app/bang-dieu-khien/<vai-tro>/`; dùng một `layout.tsx` chung. Tên đường dẫn chức năng dùng tiếng Việt không dấu, nội dung giao diện dùng tiếng Việt có dấu.
- Thành phần dùng chung ở `src/thanh-phan/`, nghiệp vụ ở `src/chuc-nang/`, kết nối API và ánh xạ quyền ở `src/tien-ich/`. Tái sử dụng các phần đã có thay vì tạo lại `components/` hoặc `lib/` song song.
- Kiểm tra phiên/quyền trong từng trang phía server và phạm vi dữ liệu tại Backend. Không coi việc ẩn menu là bảo vệ quyền; không trả dữ liệu lớp/trẻ ngoài phân công hoặc liên kết xác minh.
- Dùng dữ liệu thật. Quản trị viên quản lý lớp, trẻ, phụ huynh, liên kết và dị ứng. Ban giám hiệu xét duyệt thực đơn. Giáo viên sửa điểm danh và tình trạng ăn theo quyền. Không thêm nút ghi giả, dữ liệu dự phòng giả hoặc gọi chức năng chưa có là đã hoàn thành. Giữ các tuyến cũ dưới dạng chuyển hướng có kiểm tra quyền.
