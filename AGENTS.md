# Quy ước repo: Thư viện sách (`library`)

## Lệnh
- `npm test`: chạy bộ test hợp đồng `test/contract.test.js` (18 ca, dữ liệu thật không đổi).
- `node scripts/try.js books`: chạy thử lệnh xem danh sách sách trên bản sao dữ liệu với hôm nay là 18/12/2026.
- `node scripts/try.js overdue`: chạy thử lệnh xem phiếu quá hạn trên bản sao dữ liệu.
- `node scripts/try.js borrow S03 BD05 + books`: chạy nhiều lệnh nối bằng `+` trên cùng một bản sao dữ liệu.
- `node scripts/try.js search mang`: chạy thử lệnh tìm sách không dấu trên bản sao dữ liệu.
- `node src/app.js`: điểm vào CLI thuần Node (CommonJS), nhận tham số dòng lệnh; thử lệnh ghi dữ liệu luôn dùng `scripts/try.js`.

## Cấu trúc thư mục
- `src/app.js`: điểm vào CLI, chứa mảng `USAGE` và hàm `run(params)`.
- `src/store.js`: cung cấp `readData(name)` và `writeData(name, data)` đọc/ghi JSON qua biến môi trường `APP_DATA` hoặc `data/`.
- `src/dates.js`: cung cấp `today()`, `isDate()`, `addDays()`, `daysBetween()`, `formatDate()`, `weekday()` theo giờ UTC và biến môi trường `TODAY`.
- `data/`: dữ liệu thật của thư viện (`data/books.json`, `data/readers.json`, `data/loans.json`).
- `docs/contract.md`: hợp đồng 4 lệnh cố định (`books`, `borrow`, `return`, `overdue`).
- `scripts/try.js`: chạy thử app trên bản sao tạm của `data/` với `TODAY=2026-12-18`.
- `test/contract.test.js`: bộ test hợp đồng gốc (18 ca).

## Quy ước code
- Node.js 18+ thuần, CommonJS (`require` / `module.exports`), không phụ thuộc gói ngoài.
- Đọc và ghi dữ liệu chỉ qua `readData`, `writeData` của `src/store.js`; không tự mở tệp trong `data/`.
- Lấy ngày hôm nay chỉ qua `today()` và xử lý ngày bằng các hàm trong `src/dates.js` (lưu `YYYY-MM-DD`, in `dd/mm/yyyy` bằng `formatDate`).
- Kết quả thành công trả qua `{ code: 0, lines: [...] }` (`console.log`); lỗi người dùng trả đúng một dòng qua `{ code: 1, errors: [...] }` (`console.error`), không in `console.log`, dữ liệu không đổi.
- Lệnh không tồn tại hoặc thiếu lệnh trả khối `USAGE` bắt đầu bằng `Cách dùng:` qua `console.error`, mã thoát `1`.
- Mã sách, mã bạn đọc, mã phiếu không phân biệt hoa thường và bỏ khoảng trắng hai đầu; kết quả in mã viết hoa theo dữ liệu, câu lỗi `Không có ...` in lại đúng chuỗi người dùng gõ (đã trim).
- Kiểm lỗi đúng thứ tự, giữ nguyên từng chữ theo `docs/contract.md`.

## Không được làm
- Không sửa tay các tệp trong `data/` (`books.json`, `readers.json`, `loans.json`).
- Không sửa `test/contract.test.js` và `docs/contract.md`.
- Không sửa `scripts/try.js`, `package.json`, `.gitignore`.
- Không cài gói npm (`npm install`).
- Không tự chạy `git add` hoặc `git commit` khi chưa được người dùng duyệt và tự kiểm.
