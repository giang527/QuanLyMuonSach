// Lỗi ứng dụng mang mã HTTP và thông báo trả về client.
class ApiError extends Error {
  constructor(statusCode, message) {
    super();
    this.statusCode = statusCode;
    this.message = message;
  }
}

module.exports = ApiError;
