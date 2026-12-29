// Thư viện câu lạc bộ đọc sách. Chạy: node src/app.js <lệnh> [tham số]
// Hợp đồng các lệnh (kết quả in ra, câu lỗi, mã thoát): docs/contract.md.
const { readData, writeData } = require('./store');
const { today, addDays, daysBetween, formatDate } = require('./dates');

const USAGE = [
  'Cách dùng:',
  '  node src/app.js books                           danh sách sách và số bản còn',
  '  node src/app.js borrow <mã sách> <mã bạn đọc>   tạo phiếu mượn, hạn trả sau 14 ngày',
  '  node src/app.js return <mã phiếu>               trả sách',
  '  node src/app.js overdue                         phiếu quá hạn chưa trả',
  '  node src/app.js search <từ khóa>                tìm sách theo tên, tác giả hoặc mã',
];

function normalizeCode(value) {
  return String(value || '').trim().toUpperCase();
}

function countAvailableCopies(bookCode, loans, totalCopies) {
  const borrowed = loans.filter(loan => loan.return_date === null && normalizeCode(loan.book) === bookCode).length;
  return totalCopies - borrowed;
}

function formatBookLine(book, loans) {
  const available = countAvailableCopies(normalizeCode(book.code), loans, book.copies);
  return `${book.code} | ${book.name} | ${book.author} | còn ${available}/${book.copies}`;
}

function handleBooks() {
  const books = readData('books');
  const loans = readData('loans');
  return { code: 0, lines: books.map(book => formatBookLine(book, loans)) };
}

function hasOverdueLoan(readerCode, loans, currentDate) {
  return loans.some(loan => loan.return_date === null && normalizeCode(loan.reader) === readerCode && loan.due_date < currentDate);
}

function countActiveLoans(readerCode, loans) {
  return loans.filter(loan => loan.return_date === null && normalizeCode(loan.reader) === readerCode).length;
}

function nextLoanCode(loans) {
  const maxNum = loans.reduce((max, loan) => {
    const match = String(loan.code).match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return 'PM' + String(maxNum + 1).padStart(3, '0');
}

function handleBorrow(args) {
  const rawBook = String(args[0] || '').trim();
  const rawReader = String(args[1] || '').trim();
  if (!rawBook || !rawReader) {
    return { code: 1, errors: ['Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>'] };
  }
  const books = readData('books');
  const readers = readData('readers');
  const loans = readData('loans');
  const book = books.find(item => normalizeCode(item.code) === normalizeCode(rawBook));
  if (!book) return { code: 1, errors: [`Không có sách ${rawBook}`] };
  const reader = readers.find(item => normalizeCode(item.code) === normalizeCode(rawReader));
  if (!reader) return { code: 1, errors: [`Không có bạn đọc ${rawReader}`] };
  const currentDate = today();
  if (hasOverdueLoan(normalizeCode(reader.code), loans, currentDate)) {
    return { code: 1, errors: [`${reader.code} có sách quá hạn, cần trả trước khi mượn`] };
  }
  if (countActiveLoans(normalizeCode(reader.code), loans) >= 3) {
    return { code: 1, errors: [`${reader.code} đang mượn 3 cuốn, không mượn thêm được`] };
  }
  if (countAvailableCopies(normalizeCode(book.code), loans, book.copies) <= 0) {
    return { code: 1, errors: [`Sách ${book.code} đã hết bản`] };
  }
  const code = nextLoanCode(loans);
  const dueDate = addDays(currentDate, 14);
  loans.push({ code, book: book.code, reader: reader.code, borrow_date: currentDate, due_date: dueDate, return_date: null });
  writeData('loans', loans);
  return { code: 0, lines: [`Đã tạo phiếu ${code}: ${book.code} cho ${reader.code}, hạn trả ${formatDate(dueDate)}`] };
}

function handleReturn(args) {
  const rawCode = String(args[0] || '').trim();
  if (!rawCode) {
    return { code: 1, errors: ['Cách dùng: node src/app.js return <mã phiếu>'] };
  }
  const loans = readData('loans');
  const loan = loans.find(item => normalizeCode(item.code) === normalizeCode(rawCode));
  if (!loan) return { code: 1, errors: [`Không có phiếu ${rawCode}`] };
  if (loan.return_date !== null) {
    return { code: 1, errors: [`Phiếu ${loan.code} đã trả ngày ${formatDate(loan.return_date)}`] };
  }
  const currentDate = today();
  loan.return_date = currentDate;
  writeData('loans', loans);
  const lateDays = daysBetween(loan.due_date, currentDate);
  const suffix = lateDays > 0 ? ` (trễ ${lateDays} ngày)` : '';
  return { code: 0, lines: [`Đã trả phiếu ${loan.code}: ${loan.book} của ${loan.reader}${suffix}`] };
}

function handleOverdue() {
  const currentDate = today();
  const overdueLoans = readData('loans')
    .filter(loan => loan.return_date === null && loan.due_date < currentDate)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.code.localeCompare(b.code));
  if (!overdueLoans.length) {
    return { code: 0, lines: ['Không có phiếu quá hạn'] };
  }
  const lines = overdueLoans.map(loan => {
    const lateDays = daysBetween(loan.due_date, currentDate);
    return `${loan.code} | ${loan.book} | ${loan.reader} | hạn ${formatDate(loan.due_date)} | trễ ${lateDays} ngày`;
  });
  return { code: 0, lines };
}

function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function handleSearch(args) {
  const rawQuery = args.join(' ').trim();
  if (!rawQuery) {
    return { code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] };
  }
  const keyword = normalizeSearchText(rawQuery);
  const books = readData('books');
  const loans = readData('loans');
  const matches = books.filter(book => {
    const haystack = [book.code, book.name, book.author].map(normalizeSearchText);
    return haystack.some(field => field.includes(keyword));
  });
  if (!matches.length) {
    return { code: 0, lines: [`Không tìm thấy sách với từ khóa "${rawQuery}"`] };
  }
  const lines = matches.map(book => {
    const available = countAvailableCopies(normalizeCode(book.code), loans, book.copies);
    const status = available > 0 ? `còn ${available}/${book.copies}` : `hết (0/${book.copies})`;
    return `${book.code} | ${book.name} | ${book.author} | ${status}`;
  });
  return { code: 0, lines };
}

// Chạy một lệnh. params: mảng chữ sau "node src/app.js", ví dụ ['borrow', 'S03', 'BD05'].
// Trả { code: mã thoát, lines: các dòng in ra màn hình (console.log), errors: các dòng báo lỗi (console.error) }.
function run(params) {
  const [command, ...args] = params;
  if (command === 'books') return handleBooks();
  if (command === 'borrow') return handleBorrow(args);
  if (command === 'return') return handleReturn(args);
  if (command === 'overdue') return handleOverdue();
  if (command === 'search') return handleSearch(args);
  return { code: 1, errors: USAGE };
}

if (require.main === module) {
  const result = run(process.argv.slice(2));
  if (result.lines) console.log(result.lines.join('\n'));
  if (result.errors) console.error(result.errors.join('\n'));
  process.exitCode = result.code;
}

module.exports = { run, USAGE };
