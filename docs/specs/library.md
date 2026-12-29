# Đặc tả ứng dụng: Thư viện sách câu lạc bộ (`library`)

Người duyệt: Vo Thanh Khang · Trạng thái: đã duyệt

## User story

Là chị Ngọc phụ trách thư viện câu lạc bộ Đọc sách, mình muốn có chương trình dòng lệnh để xem sách, cho mượn, ghi trả, lọc phiếu quá hạn theo đúng quy định câu lạc bộ và tìm nhanh sách theo tên hoặc tác giả (kể cả gõ không dấu, chữ thường), để trả lời bạn đọc ngay sách còn hay hết và phát hiện sớm phiếu quá hạn mà không phải dò sổ tay.

## Các cách đã cân nhắc

- Lệnh `search <từ khóa>` (đã chọn): gộp tất cả tham số sau `search` thành một chuỗi từ khóa, bỏ dấu tiếng Việt và viết thường để tìm chuỗi con trong mã sách, tên sách và tác giả; in kèm trạng thái `còn <n>/<m>` hoặc `hết (0/<m>)` ngay trên mỗi dòng.
- Tách hai lệnh `search-title` và `search-author`: không chọn vì chị Ngọc muốn "gõ một chữ là ra" mà không cần chọn trường tìm.
- Dùng biểu thức chính quy hoặc phân trang/sắp xếp nâng cao: không chọn vì thư viện chỉ có 8 đầu sách (vài chục cuốn), chị Ngọc xác nhận không cần phân trang hay sắp xếp cầu kỳ.

## Tiêu chí chấp nhận

1. `node scripts/try.js books` → `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2` và `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1` và `S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2` → mã thoát 0
2. `node scripts/try.js borrow S03 BD05` → `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` → mã thoát 0
3. `node scripts/try.js borrow s03 bd05 + books` → `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3` → mã thoát 0
4. `node scripts/try.js borrow S01` → `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` → mã thoát 1
5. `node scripts/try.js borrow S99 BD01` → `Không có sách S99` → mã thoát 1
6. `node scripts/try.js borrow S99 BD09` → `Không có sách S99` → mã thoát 1
7. `node scripts/try.js borrow S01 BD09` → `Không có bạn đọc BD09` → mã thoát 1
8. `node scripts/try.js borrow S05 BD04` → `BD04 có sách quá hạn, cần trả trước khi mượn` → mã thoát 1
9. `node scripts/try.js borrow S03 BD03` → `BD03 đang mượn 3 cuốn, không mượn thêm được` → mã thoát 1
10. `node scripts/try.js borrow S02 BD05` → `Sách S02 đã hết bản` → mã thoát 1
11. `node scripts/try.js borrow S02 BD05 + books` → `Sách S02 đã hết bản` và `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1` → mã thoát 0
12. `node scripts/try.js return PM004` → `Đã trả phiếu PM004: S03 của BD03` → mã thoát 0
13. `node scripts/try.js return pm003` → `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` → mã thoát 0
14. `node scripts/try.js return PM001` → `Phiếu PM001 đã trả ngày 02/12/2026` → mã thoát 1
15. `node scripts/try.js return PM999` → `Không có phiếu PM999` → mã thoát 1
16. `node scripts/try.js return` → `Cách dùng: node src/app.js return <mã phiếu>` → mã thoát 1
17. `node scripts/try.js overdue` → `PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày` và `PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày` → mã thoát 0
18. `node scripts/try.js return PM003 + return PM009 + overdue` → `Không có phiếu quá hạn` → mã thoát 0
19. `node scripts/try.js search mang` → `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` → mã thoát 0
20. `node scripts/try.js search hung` → `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2` → mã thoát 0
21. `node scripts/try.js search giao dien` → `S07 | Thiết kế giao diện web | Hoàng Mai Phương | hết (0/1)` → mã thoát 0
22. `node scripts/try.js search python` → `Không tìm thấy sách với từ khóa "python"` → mã thoát 0
23. `node scripts/try.js search` → `Cách dùng: node src/app.js search <từ khóa>` → mã thoát 1
24. `node scripts/try.js delete-all` → `Cách dùng:` → mã thoát 1
25. `node scripts/try.js borrow s99 BD01` → `Không có sách s99` → mã thoát 1

Ghi chú kiểm tra trường hợp biên đã phủ ở trên:
- Thứ tự kiểm lỗi của `borrow`: thiếu tham số (4) → không có sách ưu tiên hơn không có bạn đọc (5, 6, 7) → quá hạn (8) → đang giữ 3 cuốn (9) → hết bản (10).
- Mã không phân biệt hoa thường và bỏ khoảng trắng hai đầu: đã phủ ở tiêu chí 3 (`s03 bd05`) và tiêu chí 13 (`pm003`).
- Phiếu hạn trả đúng hôm nay (`PM008`, `due_date: 2026-12-18`) chưa quá hạn: đã phủ ở tiêu chí 2 (BD05 vẫn mượn được) và tiêu chí 17 (`PM008` không có trong danh sách quá hạn).
- Báo lỗi không làm thay đổi dữ liệu: đã phủ ở tiêu chí 11.
- Câu in lỗi `Không có ...` giữ nguyên chuỗi người dùng gõ (đã bỏ khoảng trắng hai đầu).
- Lệnh mở `search`: gõ không dấu, chữ thường, nhiều từ (`giao dien`), phân biệt sách còn (`còn 2/3`, `còn 1/2`) và sách hết (`hết (0/1)`), không thấy trả mã thoát 0, thiếu từ khóa trả mã thoát 1.

## Ngoài phạm vi

- Không có lệnh thêm, sửa hoặc xóa đầu sách (chị Ngọc tự sửa trực tiếp tệp dữ liệu khi cần).
- Không có lệnh quản lý bạn đọc (thêm/sửa/xóa bạn đọc) hay gia hạn phiếu mượn.
- Không phân trang, không sắp xếp tùy chọn, không hỗ trợ biểu thức chính quy hay tìm kiếm mờ (sai chính tả) trong lệnh `search`.
- Không thay đổi giao diện người dùng (chỉ chạy dòng lệnh Node thuần, không dựng web hay cơ sở dữ liệu).
- Không thay đổi 4 lệnh hợp đồng và quy định mượn trả trong `docs/contract.md`.
