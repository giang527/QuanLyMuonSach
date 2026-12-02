const express = require("express");
const cors = require("cors");
const readerRouter = require("./app/routes/reader.route");
const adminRouter = require("./app/routes/admin.route");
const ApiError = require("./app/utils/api-error.util");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Hello",
  });
});

// Đăng ký hai nhóm API độc lập cho độc giả và nhân viên.
app.use("/api/reader", readerRouter);
app.use("/api/admin", adminRouter);

// Xử lý lỗi 404
app.use((req, res, next) => {
  return next(new ApiError(404, "Không tìm thấy đường dẫn API yêu cầu"));
});

// Middleware xử lý lỗi tập trung
app.use((err, req, res, next) => {
  return res.status(err.statusCode || 500).json({
    message: err.message || "Internal Server Error",
  });
});

module.exports = app;
