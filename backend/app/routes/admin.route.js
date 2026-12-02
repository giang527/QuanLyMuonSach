const express = require("express");
const adminController = require("../controllers/admin.controller");
const {
  verifyStaff,
  verifyManager,
} = require("../middlewares/auth.middleware");

const router = express.Router();

// Route đăng nhập Nhân viên
router.post("/login", adminController.login);

// Tất cả các route phía dưới đều bắt buộc phải qua verifyStaff
router.use(verifyStaff);

// Quản lý Nhà Xuất Bản
router
  .route("/nhaxuatban")
  .get(adminController.getAllNXB)
  .post(adminController.createNXB);
router
  .route("/nhaxuatban/:maNXB")
  .get(adminController.getNXBByCode)
  .put(adminController.updateNXB)
  .delete(adminController.deleteNXB);

// Quản lý Danh mục sách
router
  .route("/danhmuc")
  .get(adminController.getAllDanhMuc)
  .post(adminController.createDanhMuc);

router
  .route("/danhmuc/:maDM")
  .put(adminController.updateDanhMuc)
  .delete(adminController.deleteDanhMuc);

// Quản lý Sách (Không xóa cứng, dùng PATCH để đổi trạng thái)
router
  .route("/sach")
  .get(adminController.getAllSach)
  .post(adminController.createSach);
router
  .route("/sach/:maSach")
  .get(adminController.getSachByCode)
  .put(adminController.updateSach);
router.patch("/sach/:maSach/status", adminController.toggleSachStatus);

// Quản lý Độc giả & Nhân viên
router.get("/docgia", adminController.getAllDocGia);
router.get("/docgia/:maDocGia/lich-su", adminController.getDocGiaHistory);
router.patch("/docgia/:maDocGia/tin-cay", adminController.updateDocGiaTrust);
router.patch("/docgia/:maDocGia/status", adminController.toggleDocGiaStatus);

router
  .route("/nhanvien")
  .get(verifyManager, adminController.getAllNhanVien)
  .post(verifyManager, adminController.createNhanVien);
router.patch(
  "/nhanvien/:msnv/status",
  verifyManager,
  adminController.toggleNhanVienStatus,
);

// Quản lý Theo dõi mượn sách
router.get("/muon-sach", adminController.getAllMuonSach);
router.patch("/muon-sach/:id/duyet", adminController.approveMuonSach);
router.patch("/muon-sach/:id/tu-choi", adminController.rejectMuonSach);
router.patch("/muon-sach/:id/tra-sach", adminController.returnMuonSach);

router.patch("/muon-sach/:id/lam-hong", adminController.markDamaged);
router.patch("/muon-sach/:id/lam-mat", adminController.markLost);
// Các API quản lý khoản phí và giao dịch thanh toán.
router.get("/tien-phat", adminController.getDebtors);
router.get("/thanh-toan", adminController.getPayments);
router.post("/thanh-toan/tien-mat", adminController.cashPayment);
router.patch("/thanh-toan/:id/xac-nhan", adminController.confirmPayment);
router.patch("/thanh-toan/:id/tu-choi", adminController.rejectPayment);
module.exports = router;
