# Gộp Buổi 3 vào nhánh chính codex/buoi-1

Thực hiện ngày 24/12/2026 tại repository `D:\NutriNest`, remote `https://github.com/huy2005okbro-netizen/Th-c-t-p.git`.

## Lịch sử và phạm vi

- Trước merge, `codex/buoi-1` ở `ad218a2`; `codex/buoi-3` ở `c523bc9`. Working tree sạch.
- Đã fetch remote và xác nhận trực tiếp `HEAD` trên GitHub trỏ tới `refs/heads/codex/buoi-1`; không thay đổi nhánh mặc định.
- Hai commit Buổi 3 cần đưa đầy đủ vào nhánh chính: `d4a73e4` — PostgreSQL/Prisma/migration/seed, và `c523bc9` — đối chiếu đặc tả NutriNest 2.0. Commit `c523bc9` trước đó mới có trên máy.
- Merge theo cách giữ cả hai cha (`--no-ff`), giữ nguyên các commit nguồn và lịch sử Buổi 1. Không có xung đột; không cherry-pick, squash, reset hoặc force push.
- Mã Buổi 3 được giữ nguyên. README đổi hướng dẫn clone/làm việc về `codex/buoi-1`; thêm [AGENTS.md](../AGENTS.md) để ghi quy tắc commit theo mốc và không tạo nhánh theo buổi mới.
- Nhánh `codex/buoi-5` tại `3acb338` được giữ nguyên. Yêu cầu gộp Buổi 3 không tự gộp phần đăng nhập Buổi 5.

## Bảo toàn database

Database chính đã có cả migration Buổi 5, trong khi mã Buổi 3 có sáu migration. Không hạ phiên bản, reset, xóa bảng hoặc chạy seed trên database chính để ép khớp mã cũ.

Đã sao lưu hiện trạng bằng `pg_dump` tại `backups/gop-buoi-3/`; dump được kiểm tra bằng `pg_restore --list`. Baseline trước merge có **68 bảng/218 bản ghi**. Sau toàn bộ kiểm thử, đối chiếu lại xác nhận số bản ghi và tất cả giá trị giữ nguyên, vẫn có **7 migration** trên database chính.

Các bài kiểm thử database/seed của Buổi 3 chạy trên database tạm độc lập, được phục hồi từ bản sao lưu Buổi 3 với 68 bảng/204 bản ghi và sáu migration. Đã kiểm tra đúng checksum của sáu migration trong mã; seed chạy lại không đổi dữ liệu mẫu. Database tạm do tác vụ này tạo đã được dọn sau thử nghiệm, database chính được giữ nguyên.

## Kết quả sau merge

| Kiểm tra | Kết quả |
| --- | --- |
| Build Web và Backend | Thành công |
| TypeScript Web/Backend/công cụ | Thành công |
| Database Buổi 3 trên bản sao độc lập | 21/21 nhóm |
| Đặc tả trên bản sao độc lập | 34/34 nhóm; giữ 204 bản ghi mẫu |
| HTTP/API/CORS trên dịch vụ đã build | 10/10 nhóm; truy vấn PostgreSQL chính thật |
| Edge desktop/mobile | 7/7 bài dashboard |
| Database chính sau kiểm thử | 218/218 bản ghi của 68 bảng giữ nguyên mọi giá trị; vẫn 7 migration |

Các dịch vụ sau merge vẫn dùng Web cổng 3000 và Backend cổng 3001. API health và danh mục sáu vai trò hoạt động. [Metadata kiểm tra](minh-chung/gop-buoi-3/ket-qua.json) chỉ chứa kết quả và định danh commit, không chứa dữ liệu riêng tư hoặc thông tin đăng nhập.

## Quy tắc push và xóa nhánh

Push thông thường lên `origin/codex/buoi-1`, không force push. Trước khi xóa nhánh nguồn phải xác nhận remote đích chứa commit merge và mọi commit của nhánh nguồn. Nếu thiếu xác thực GitHub hoặc push thất bại, giữ nguyên cả nhánh nguồn cục bộ và remote; tiếp tục làm việc trên `codex/buoi-1`.

Các buổi tiếp theo dùng `codex/buoi-1`; commit tiếng Việt theo từng mốc đã kiểm thử. Những nhánh chứa công việc chưa gộp được giữ lại để không mất công việc.
