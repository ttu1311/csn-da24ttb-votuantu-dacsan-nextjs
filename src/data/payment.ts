// Tài khoản ngân hàng nhận chuyển khoản, dùng để tạo mã QR VietQR ở trang thanh toán.
// Điền số thật trong tệp .env.local (xem .env.example), KHÔNG sửa giá trị mẫu dưới đây.
//
// Khi tài khoản này được liên kết với SePay (xem README), tiền về được tự ghi vào đơn: webhook /api/payments/sepay,
// nội dung chuyển khoản là Order.paymentRef. Chưa liên kết thì Admin bấm "Xác nhận đã nhận tiền" như trước.

// Tài khoản MẪU: số tài khoản toàn số 0 để không ai chuyển nhầm tiền thật cho người lạ
const sampleAccount = {
  bin: "970436", // mã BIN ngân hàng theo NAPAS (970436 = Vietcombank)
  bankName: "Vietcombank",
  accountNo: "0000000000",
  accountName: "DAC SAN 3 MIEN (TAI KHOAN MAU)",
};

// NEXT_PUBLIC_*: Next.js chép giá trị vào mã trình duyệt lúc build. Đây là thông tin NHẬN tiền (in trên QR), không phải bí mật.
export const bankAccount = {
  bin: process.env.NEXT_PUBLIC_BANK_BIN || sampleAccount.bin,
  bankName: process.env.NEXT_PUBLIC_BANK_NAME || sampleAccount.bankName,
  accountNo: process.env.NEXT_PUBLIC_BANK_ACCOUNT_NO || sampleAccount.accountNo,
  accountName: process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME || sampleAccount.accountName,
  // Chưa điền số tài khoản thật: trang thanh toán hiện cảnh báo "tài khoản mẫu"
  isSample: !process.env.NEXT_PUBLIC_BANK_ACCOUNT_NO,
};
