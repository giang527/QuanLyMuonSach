const express = require("express");
const readerController = require("../controllers/reader.controller");
const { verifyReader } = require("../middlewares/auth.middleware");

const router = express.Router();

// Public routes cho Độc giả
router.post("/register", readerController.register);
router.post("/login", readerController.login);
router.get("/sach", readerController.getAvailableBooks);

// Protected routes (Bắt buộc đăng nhập tài khoản Độc giả)
router.post("/muon-sach", verifyReader, readerController.borrowBook);
router.get("/lich-su-muon", verifyReader, readerController.getMyBorrowHistory);
router.delete("/muon-sach/:id", verifyReader, readerController.cancelBorrow);
router.put(
  "/muon-sach/:id/gia-han",
  verifyReader,
  readerController.extendBorrow,
);

router
  .route("/profile")
  .get(verifyReader, readerController.getProfile)
  .put(verifyReader, readerController.updateProfile);
router.put("/change-password", verifyReader, readerController.changePassword);

router.get("/yeu-thich", verifyReader, readerController.getFavorites);
router.post(
  "/yeu-thich/:maSach",
  verifyReader,
  readerController.toggleFavorite,
);

// Chi tiết sách là API công khai, các API thanh toán yêu cầu xác thực.
router.get("/sach/:maSach", readerController.getBookDetail);
router.get("/tien-phat", verifyReader, readerController.getFines);
router.get("/thanh-toan", verifyReader, readerController.getPayments);
router.post("/thanh-toan", verifyReader, readerController.createPayment);
router.patch(
  "/thanh-toan/:id/gui-xac-nhan",
  verifyReader,
  readerController.submitPayment,
);
router.patch(
  "/thanh-toan/:id/huy",
  verifyReader,
  readerController.cancelPayment,
);
module.exports = router;
