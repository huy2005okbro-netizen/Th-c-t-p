# Buổi 3 — cập nhật theo đặc tả NutriNest 2.0

Ngày đối chiếu: **24/12/2026**. Nguồn: `Dac_ta_chi_tiet_NutriNest.docx`, phiên bản 2.0 ngày 23/12/2026, người dùng cung cấp trong lượt này.

## Thay đổi sau khi có tài liệu

Bản Buổi 3 đầu tiên có 31 bảng theo phạm vi trao đổi khi chưa nhận được Word. Đã đọc toàn bộ đặc tả, giữ nguyên sáu vai trò đã xác nhận và mở rộng mô hình lên **68 bảng nghiệp vụ, 68 khóa chính, 186 khóa ngoại, 24 enum**. Giữ các tên bảng cũ khi phù hợp theo quy tắc tên bảng đề xuất ở mục 8.1 của tài liệu.

Đã bổ sung 37 bảng cho phiên bản nguyên liệu/công thức/thực đơn; nguồn và dữ liệu chưa biết; suất thay thế; điểm danh theo bữa; nghỉ/chốt suất/phiên bản/chênh lệch; tính khẩu phần và dự trù; giữ chỗ tồn; trả/điều chỉnh/hao hụt; bếp; kiểm thực/lưu mẫu; thông báo; phiên và khóa chống xử lý lặp.

Tham khảo: [đối chiếu từng FR/AT](database/DOI-CHIEU-DAC-TA.md), [giải thích 68 bảng](database/THIET-KE.md), [ERD](database/ERD.md), [từ điển cột](database/TU-DIEN-COT.md).

## Bảo toàn dữ liệu và migration

- Giữ nguyên hai migration ngày 23/12 cùng checksum đã phát hành; không reset database, drop bảng hoặc xóa cột.
- Sao lưu bằng `pg_dump`, kiểm tra được bằng `pg_restore --list`. Các file dump và JSON baseline chỉ nằm trong `backups/`, bị Git bỏ qua.
- Thử cả nâng cấp từ bản sao 31 bảng/95 bản ghi và cài mới trên database trống trước khi áp dụng vào database chính.
- Bốn migration mới: `20261224000100_mo_rong_trang_thai`, `20261224000200_doi_chieu_dac_ta`, `20261224000300_bao_toan_phien_ban_va_chung_tu`, `20261224000400_khoa_suat_thay_the`.
- Enum mới được commit riêng trước khi dùng trong schema. Migration cấu trúc/backfill và migration ràng buộc dùng giao dịch.
- Backfill chỉ bổ sung bản chụp, thông tin kế thừa và metadata mới; không sửa giá trị các cột cũ. Tồn cũ được coi là chứng từ kế thừa đã vào sổ, không giả làm một lần duyệt mới.
- Chỉ chuyển bản ghi ăn cụ thể có nguồn sang điểm danh theo bữa; không suy điểm danh cả ngày thành có mặt mọi bữa. Bản thực đơn kế thừa có `needs_review=true`, không tự công bố.
- Seed mới dùng fixture có chủ đích. Metadata xác minh mới chỉ bổ sung cho tài khoản/liên kết mẫu; không thay các giá trị cột cũ. Chạy seed lần tiếp theo không đổi dữ liệu đã tồn tại.

Trên database nâng cấp có **204 bản ghi nghiệp vụ**, trong đó 95 bản ghi cũ được đối chiếu từng cột cũ và giữ nguyên. Cài mới có 199 bản ghi mẫu vì không có lịch sử ăn/duyệt kế thừa; số bản ghi lịch sử khác nhau là có chủ đích.

## Các điểm đã sửa đúng theo đặc tả

- Công thức mới lưu **gram phần ăn được/suất**. Dưỡng chất không nhân hệ số sơ chế lần nữa; lượng mua chia cho hệ số. Ví dụ 23×60=1380 g, chia 0,8=1725 g.
- NULL thể hiện thiếu dữ liệu, không bị thay bằng 0. Dị ứng chưa biết khác danh sách đã khai báo; mục tiêu DAY không được biểu diễn thành mục tiêu một bữa.
- Chốt suất dựa trên trẻ có mặt theo bữa và từng phương án thay thế, gắn với phiên bản thực đơn. Chốt rồi không sửa nội dung cũ.
- Bản công thức/nguyên liệu đã phát hành và nội dung thực đơn đã duyệt được bảo vệ; trạng thái công bố tách khỏi duyệt, bản trả lại cần lý do.
- Gửi/duyệt bị chặn khi thiếu định lượng/nguồn/dưỡng chất hoặc còn thành phần nguy cơ chưa có suất thay thế được xác nhận. Cần ghi nhận xử lý tiếp xúc chéo; phần mềm không tự kết luận an toàn.
- Phiếu kho nháp và phiếu đi chợ không làm đổi tồn. Xác nhận mới tham gia số dư; không sửa trực tiếp chứng từ đã xác nhận, không xuất lô hết hạn/vượt tồn hoặc trả vượt nguồn.
- Hao hụt đã nằm trong lượng xuất không cộng/trừ lần hai. Kho khóa lô và tăng phiên bản kỹ thuật để xử lý ghi đồng thời.
- Mẫu không tự chuyển sang đã hủy chỉ vì tới giờ; kiểm thực không đạt cần hướng xử lý/người chịu trách nhiệm.

## Kiểm thử thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Nâng cấp trên bản sao database cũ | Migration và seed thành công |
| Cài mới trên database trống | Đủ sáu migration, seed và các kiểm tra đạt |
| `npm run test:database` | 21/21 nhóm |
| `npm run test:spec` | 34/34 nhóm trên database nâng cấp; cài mới bỏ mục đối chiếu lịch sử không có |
| Đối chiếu dữ liệu cũ | 95/95 bản ghi của 31 bảng giữ nguyên giá trị cột cũ |
| Hai giao dịch xuất cùng lô — READ COMMITTED | Một giao dịch commit; giao dịch còn lại bị chặn mã 23514 |
| Hai giao dịch xuất cùng lô — REPEATABLE READ | Một giao dịch commit; giao dịch còn lại cần retry mã 40001 |
| Build Web/Backend và TypeScript | Thành công |
| HTTP/CORS và API PostgreSQL thực tế | 10/10 nhóm đạt |
| Edge desktop/mobile | 7/7 bài kiểm thử đạt |
| ERD | Mermaid phân tích và Edge render được SVG 68 bảng/186 quan hệ |
| npm audit | 0 lỗ hổng |

Các ca thay đổi dữ liệu của `test:database` và `test:spec` dùng ROLLBACK. Kiểm thử đồng thời có commit chỉ thực hiện trên database kiểm thử độc lập và từ chối chạy trên `nutrinest`. Các database kiểm thử được dọn sau khi hoàn tất; bản sao lưu trước nâng cấp được giữ cục bộ.

Minh chứng đã lưu: [kết quả và checksum](minh-chung/buoi-3-doi-chieu/ket-qua.json), [phản hồi health PostgreSQL](minh-chung/buoi-3-doi-chieu/ket-noi-postgresql.json), [danh mục sáu vai trò](minh-chung/buoi-3-doi-chieu/sau-vai-tro.json). Các tệp này chỉ chứa metadata và API công khai, không có thông tin đăng nhập hoặc hồ sơ trẻ.

## Phạm vi còn lại

Đây là phần dữ liệu Buổi 3. Tài liệu Word là đặc tả đích; việc có schema, trigger và phép tính không đồng nghĩa đã xong API/giao diện cho FR01–FR15. Chưa triển khai đăng nhập/ACL của các API nghiệp vụ, xuất báo cáo Excel/PDF hoặc React Native. [Bảng đối chiếu](database/DOI-CHIEU-DAC-TA.md) ghi rõ từng phần cần triển khai tiếp, tránh dùng mô tả hiện trạng trong Word để xác nhận chức năng chưa có trong repository.

Mật khẩu PostgreSQL và mật khẩu mẫu chỉ lưu trong `.env` trên máy. Không đẩy bản sao lưu, baseline hoặc Word gốc từ Downloads lên GitHub.
