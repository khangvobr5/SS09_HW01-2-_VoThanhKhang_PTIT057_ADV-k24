# Plan triển khai: Thư viện sách (`library`)

**Spec:** `docs/specs/library.md`

### Task 1: Chuẩn hóa mã, tính số bản còn và lệnh `books`

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- **Consumes:** `readData` từ `src/store.js`
- **Produces:** `normalizeCode(value)`, `countAvailableCopies(bookCode, loans, totalCopies)`, `formatBookLine(book, loans)`, `handleBooks()`, điều phối lệnh `books` trong `run(params)`

**Các bước:**
1. Import `readData` và `writeData` từ `./store`, import `today`, `addDays`, `daysBetween`, `formatDate` từ `./dates` ở đầu `src/app.js`.
2. Thêm hàm `normalizeCode(value)` bỏ khoảng trắng hai đầu và viết hoa; thêm `countAvailableCopies(bookCode, loans, totalCopies)` trừ số phiếu có `return_date === null` và cùng mã sách; thêm `formatBookLine(book, loans)` trả `<mã> | <tên> | <tác giả> | còn <còn>/<tổng>`.
3. Thêm `handleBooks()` đọc `books`, `loans` qua `readData` và trả `{ code: 0, lines }` giữ nguyên thứ tự `books.json`.
4. Trong `run(params)`, điều phối `params[0] === 'books'` tới `handleBooks()`; các trường hợp khác giữ nguyên trả `{ code: 1, errors: USAGE }`.
5. Chạy lệnh kiểm bên dưới rồi dừng để đọc diff, không commit.

- Run: `node scripts/try.js books`
- Expected: có đủ 8 dòng sách, dòng đầu `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2`, dòng `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, dòng cuối `S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2`, `mã thoát 0`
- Run: `node scripts/try.js delete-all`
- Expected: `Cách dùng:` và `mã thoát 1`

### Task 2: Lệnh `borrow` và đủ 6 bước kiểm lỗi theo hợp đồng

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- **Consumes:** `normalizeCode`, `countAvailableCopies` (Task 1), `readData`, `writeData` từ `src/store.js`, `today`, `addDays`, `formatDate` từ `src/dates.js`
- **Produces:** `hasOverdueLoan(readerCode, loans, currentDate)`, `countActiveLoans(readerCode, loans)`, `nextLoanCode(loans)`, `handleBorrow(args)`

**Các bước:**
1. Thêm `hasOverdueLoan(readerCode, loans, currentDate)` kiểm tra có phiếu `return_date === null` và `due_date < currentDate` (hạn đúng hôm nay chưa quá hạn).
2. Thêm `countActiveLoans(readerCode, loans)` đếm số phiếu chưa trả của bạn đọc; thêm `nextLoanCode(loans)` lấy số lớn nhất của mã `PMxxx` cộng 1, đệm 3 chữ số (`PM009` → `PM010`).
3. Thêm `handleBorrow(args)` kiểm lỗi đúng thứ tự: (1) thiếu mã sách hoặc mã bạn đọc → `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>`; (2) không có sách → `Không có sách <chữ đã trim>`; (3) không có bạn đọc → `Không có bạn đọc <chữ đã trim>`; (4) quá hạn → `<mã BD> có sách quá hạn, cần trả trước khi mượn`; (5) đủ 3 cuốn → `<mã BD> đang mượn 3 cuốn, không mượn thêm được`; (6) hết bản → `Sách <mã S> đã hết bản`.
4. Nếu hợp lệ, ghi phiếu mới qua `writeData('loans', loans)` với `borrow_date = today()`, `due_date = addDays(borrowDate, 14)`, `return_date = null`, trả `Đã tạo phiếu <mã PM>: <mã S> cho <mã BD>, hạn trả <dd/mm/yyyy>`, mã thoát 0.
5. Điều phối `command === 'borrow'` trong `run(params)` (phủ tiêu chí 2–11 và 25 của spec).
6. Chạy lệnh kiểm bên dưới rồi dừng để đọc diff, không commit.

- Run: `node scripts/try.js borrow S03 BD05`
- Expected: `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và `mã thoát 0`
- Run: `node scripts/try.js borrow s03 bd05 + books`
- Expected: `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027`, `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3`, `mã thoát 0`
- Run: `node scripts/try.js borrow S01`
- Expected: `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` và `mã thoát 1`
- Run: `node scripts/try.js borrow S99 BD09`
- Expected: `Không có sách S99` và `mã thoát 1`
- Run: `node scripts/try.js borrow s99 BD01`
- Expected: `Không có sách s99` và `mã thoát 1`
- Run: `node scripts/try.js borrow S01 BD09`
- Expected: `Không có bạn đọc BD09` và `mã thoát 1`
- Run: `node scripts/try.js borrow S05 BD04`
- Expected: `BD04 có sách quá hạn, cần trả trước khi mượn` và `mã thoát 1`
- Run: `node scripts/try.js borrow S03 BD03`
- Expected: `BD03 đang mượn 3 cuốn, không mượn thêm được` và `mã thoát 1`
- Run: `node scripts/try.js borrow S02 BD05 + books`
- Expected: `Sách S02 đã hết bản`, sau đó `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `mã thoát 0`

### Task 3: Lệnh `return` ghi trả đúng hạn và trễ hạn

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- **Consumes:** `normalizeCode` (Task 1), `readData`, `writeData` từ `src/store.js`, `today`, `daysBetween`, `formatDate` từ `src/dates.js`
- **Produces:** `handleReturn(args)`

**Các bước:**
1. Thêm `handleReturn(args)` kiểm lỗi đúng thứ tự: (1) thiếu mã phiếu → `Cách dùng: node src/app.js return <mã phiếu>`; (2) không có phiếu → `Không có phiếu <chữ đã trim>`; (3) phiếu đã trả (`return_date !== null`) → `Phiếu <mã PM> đã trả ngày <dd/mm/yyyy>`.
2. Nếu hợp lệ, cập nhật `loan.return_date = today()`, lưu qua `writeData('loans', loans)`.
3. Tính `lateDays = daysBetween(loan.due_date, currentDate)`; nếu `lateDays > 0` thêm hậu tố ` (trễ <lateDays> ngày)` vào câu `Đã trả phiếu <mã PM>: <mã S> của <mã BD>`.
4. Điều phối `command === 'return'` trong `run(params)` (phủ tiêu chí 12–16 của spec).
5. Chạy lệnh kiểm bên dưới rồi dừng để đọc diff, không commit.

- Run: `node scripts/try.js return PM004`
- Expected: `Đã trả phiếu PM004: S03 của BD03` và `mã thoát 0`
- Run: `node scripts/try.js return pm003`
- Expected: `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` và `mã thoát 0`
- Run: `node scripts/try.js return PM001`
- Expected: `Phiếu PM001 đã trả ngày 02/12/2026` và `mã thoát 1`
- Run: `node scripts/try.js return PM999`
- Expected: `Không có phiếu PM999` và `mã thoát 1`
- Run: `node scripts/try.js return`
- Expected: `Cách dùng: node src/app.js return <mã phiếu>` và `mã thoát 1`

### Task 4: Lệnh `overdue` lọc và sắp xếp phiếu quá hạn

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- **Consumes:** `readData` từ `src/store.js`, `today`, `daysBetween`, `formatDate` từ `src/dates.js`
- **Produces:** `handleOverdue()`

**Các bước:**
1. Thêm `handleOverdue()` lọc các phiếu có `return_date === null` và `due_date < currentDate`.
2. Sắp xếp tăng dần theo `due_date`, cùng ngày hạn thì tăng dần theo `code`.
3. Nếu không có phiếu quá hạn, trả `Không có phiếu quá hạn`; ngược lại mỗi phiếu một dòng `<mã PM> | <mã S> | <mã BD> | hạn <dd/mm/yyyy> | trễ <n> ngày`, mã thoát 0.
4. Điều phối `command === 'overdue'` trong `run(params)` (phủ tiêu chí 17–18 của spec) và xác nhận bộ test hợp đồng qua.
5. Chạy lệnh kiểm bên dưới rồi dừng để đọc diff, không commit.

- Run: `node scripts/try.js overdue`
- Expected: `PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày` rồi `PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày`, `mã thoát 0`
- Run: `node scripts/try.js return PM003 + return PM009 + overdue`
- Expected: `Không có phiếu quá hạn` và `mã thoát 0`
- Run: `npm test`
- Expected: `18` pass, `0` fail

### Task 5: Lệnh mở `search` tìm sách không dấu và cập nhật `AGENTS.md`

**Files:**
- Modify: `src/app.js`
- Modify: `AGENTS.md`

**Interfaces:**
- **Consumes:** `countAvailableCopies` (Task 1), `readData` từ `src/store.js`
- **Produces:** `normalizeSearchText(value)`, `handleSearch(args)`, dòng hướng dẫn `search` trong `USAGE`

**Các bước:**
1. Thêm `normalizeSearchText(value)` dùng `normalize('NFD')`, bỏ dấu tổ hợp `[\u0300-\u036f]`, chuyển `đ`/`Đ` thành `d`, viết thường và `trim`.
2. Thêm `handleSearch(args)` nối `args.join(' ').trim()`; nếu rỗng trả `{ code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] }`.
3. Lọc sách có `code`, `name` hoặc `author` (sau chuẩn hóa) chứa từ khóa (sau chuẩn hóa), giữ nguyên thứ tự `books.json`.
4. Nếu không khớp trả `Không tìm thấy sách với từ khóa "<từ khóa gốc>"` mã thoát 0; nếu khớp, mỗi dòng `<mã> | <tên> | <tác giả> | còn <còn>/<tổng>` khi còn bản hoặc `<mã> | <tên> | <tác giả> | hết (0/<tổng>)` khi hết bản, mã thoát 0.
5. Thêm dòng `search <từ khóa>` vào `USAGE`, điều phối `command === 'search'` trong `run(params)` (phủ tiêu chí 19–23 của spec).
6. Thêm dòng lệnh `node scripts/try.js search mang` vào mục `## Lệnh` của `AGENTS.md`.
7. Chạy lệnh kiểm bên dưới rồi dừng để đọc diff, không commit.

- Run: `node scripts/try.js search mang`
- Expected: `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` và `mã thoát 0`
- Run: `node scripts/try.js search hung`
- Expected: `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2` và `mã thoát 0`
- Run: `node scripts/try.js search giao dien`
- Expected: `S07 | Thiết kế giao diện web | Hoàng Mai Phương | hết (0/1)` và `mã thoát 0`
- Run: `node scripts/try.js search python`
- Expected: `Không tìm thấy sách với từ khóa "python"` và `mã thoát 0`
- Run: `node scripts/try.js search`
- Expected: `Cách dùng: node src/app.js search <từ khóa>` và `mã thoát 1`
- Run: `npm test`
- Expected: `18` pass, `0` fail
