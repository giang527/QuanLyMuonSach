require("dotenv").config();

// Cấu hình máy chủ, MongoDB, thông tin nhận chuyển khoản và khóa ký JWT từ biến môi trường.
const config = {
  app: {
    port: process.env.PORT || 3002,
  },
  db: {
    uri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/quanlymuonsach",
  },
  payment: {
    bankId: process.env.VIETQR_BANK_ID || "MB",
    accountNo: process.env.VIETQR_ACCOUNT_NO || "1234567890",
    accountName: process.env.VIETQR_ACCOUNT_NAME || "TEST ACCOUNT",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "mevn_secret_key",
  },
};

module.exports = config;