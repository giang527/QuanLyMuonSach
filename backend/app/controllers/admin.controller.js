const ThanhToanService = require("../services/thanhtoan.service");
const jwt = require("jsonwebtoken");
const config = require("../config");
const MongoDB = require("../utils/mongodb.util");
const NhanVienService = require("../services/nhanvien.service");
const NhaXuatBanService = require("../services/nhaxuatban.service");
const DanhMucService = require("../services/danhmuc.service");
const SachService = require("../services/sach.service");
const DocGiaService = require("../services/docgia.service");
const TheoDoiMuonSachService = require("../services/theodoimuonsach.service");

// Xác thực thông tin đăng nhập.
exports.login = async (req, res, next) => {
  try {
    const { SoDienThoai, Password } = req.body;
    const nvService = new NhanVienService(MongoDB.client);
    const nv = await nvService.login(SoDienThoai, Password);

    // Cấp JWT dành cho nhân viên, hiệu lực một ngày.
    const token = jwt.sign(
      { MSNV: nv.MSNV, ChucVu: nv.ChucVu, role: "staff" },
      config.jwt.secret,
      { expiresIn: "1d" },
    );

    return res.json({ token, user: nv });
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách nhà xuất bản.
exports.getAllNXB = async (req, res, next) => {
  try {
    const service = new NhaXuatBanService(MongoDB.client);
    return res.json(await service.findAll());
  } catch (error) {
    return next(error);
  }
};

// Thêm nhà xuất bản mới.
exports.createNXB = async (req, res, next) => {
  try {
    const service = new NhaXuatBanService(MongoDB.client);
    return res.status(201).json(await service.create(req.body));
  } catch (error) {
    return next(error);
  }
};

// Cập nhật thông tin nhà xuất bản.
exports.updateNXB = async (req, res, next) => {
  try {
    const service = new NhaXuatBanService(MongoDB.client);
    return res.json(await service.update(req.params.maNXB, req.body));
  } catch (error) {
    return next(error);
  }
};

// Xóa nhà xuất bản theo mã.
exports.deleteNXB = async (req, res, next) => {
  try {
    const service = new NhaXuatBanService(MongoDB.client);
    await service.delete(req.params.maNXB);
    return res.json({ message: "Đã xóa Nhà xuất bản thành công" });
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách sách phục vụ quản lý, bao gồm sách ngừng phục vụ.
exports.getAllSach = async (req, res, next) => {
  try {
    const service = new SachService(MongoDB.client);
    return res.json(await service.findAll(false)); // Bao gồm sách đã ngừng phục vụ.
  } catch (error) {
    return next(error);
  }
};

// Thêm đầu sách mới.
exports.createSach = async (req, res, next) => {
  try {
    const service = new SachService(MongoDB.client);
    return res.status(201).json(await service.create(req.body));
  } catch (error) {
    return next(error);
  }
};

// Cập nhật thông tin sách.
exports.updateSach = async (req, res, next) => {
  try {
    const service = new SachService(MongoDB.client);
    return res.json(await service.update(req.params.maSach, req.body));
  } catch (error) {
    return next(error);
  }
};

// Thay đổi trạng thái phục vụ của sách.
exports.toggleSachStatus = async (req, res, next) => {
  try {
    const service = new SachService(MongoDB.client);
    return res.json(await service.toggleStatus(req.params.maSach));
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách tài khoản độc giả.
exports.getAllDocGia = async (req, res, next) => {
  try {
    const service = new DocGiaService(MongoDB.client);
    return res.json(await service.findAll());
  } catch (error) {
    return next(error);
  }
};

// Khóa hoặc mở khóa tài khoản độc giả.
exports.toggleDocGiaStatus = async (req, res, next) => {
  try {
    const service = new DocGiaService(MongoDB.client);
    return res.json(
      await service.toggleStatus(
        req.params.maDocGia,
        req.user.MSNV,
        req.body?.TrangThai,
      ),
    );
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách nhân viên.
exports.getAllNhanVien = async (req, res, next) => {
  try {
    const service = new NhanVienService(MongoDB.client);
    return res.json(await service.findAll());
  } catch (error) {
    return next(error);
  }
};

// Tạo tài khoản nhân viên mới.
exports.createNhanVien = async (req, res, next) => {
  try {
    const service = new NhanVienService(MongoDB.client);
    return res.status(201).json(await service.create(req.body));
  } catch (error) {
    return next(error);
  }
};

// Khóa hoặc mở khóa tài khoản nhân viên.
exports.toggleNhanVienStatus = async (req, res, next) => {
  try {
    const service = new NhanVienService(MongoDB.client);
    return res.json(await service.toggleStatus(req.params.msnv));
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách phiếu mượn sách.
exports.getAllMuonSach = async (req, res, next) => {
  try {
    const service = new TheoDoiMuonSachService(MongoDB.client);
    return res.json(await service.findAll());
  } catch (error) {
    return next(error);
  }
};

// Duyệt phiếu mượn kèm nội dung đánh giá đã xác nhận nếu có.
exports.approveMuonSach = async (req, res, next) => {
  try {
    const service = new TheoDoiMuonSachService(MongoDB.client);
    return res.json(
      await service.approveBorrow(
        req.params.id,
        req.user.MSNV,
        req.body?.XacNhanGhiChuTinCay,
      ),
    );
  } catch (error) {
    return next(error);
  }
};

// Từ chối yêu cầu mượn sách.
exports.rejectMuonSach = async (req, res, next) => {
  try {
    const service = new TheoDoiMuonSachService(MongoDB.client);
    return res.json(await service.rejectBorrow(req.params.id, req.user.MSNV));
  } catch (error) {
    return next(error);
  }
};

// Xác nhận độc giả đã trả sách.
exports.returnMuonSach = async (req, res, next) => {
  try {
    const service = new TheoDoiMuonSachService(MongoDB.client);
    return res.json(await service.returnBook(req.params.id, req.user.MSNV));
  } catch (error) {
    return next(error);
  }
};

// Lấy thông tin nhà xuất bản theo mã.
exports.getNXBByCode = async (req, res, next) => {
  try {
    const service = new NhaXuatBanService(MongoDB.client);
    const doc = await service.findByMaNXB(req.params.maNXB);
    if (!doc) return res.status(404).json({ message: "Không tìm thấy NXB" });
    return res.json(doc);
  } catch (error) {
    return next(error);
  }
};

// Lấy thông tin sách theo mã.
exports.getSachByCode = async (req, res, next) => {
  try {
    const service = new SachService(MongoDB.client);
    const doc = await service.findByMaSach(req.params.maSach);
    if (!doc) return res.status(404).json({ message: "Không tìm thấy sách" });
    return res.json(doc);
  } catch (error) {
    return next(error);
  }
};

// Thêm danh mục mới.
exports.createDanhMuc = async (req, res, next) => {
  try {
    const danhMucService = new DanhMucService(MongoDB.client);
    const doc = await danhMucService.create(req.body);
    return res.status(201).json(doc);
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách danh mục sách.
exports.getAllDanhMuc = async (req, res, next) => {
  try {
    const danhMucService = new DanhMucService(MongoDB.client);
    const docs = await danhMucService.findAll();
    return res.json(docs);
  } catch (error) {
    return next(error);
  }
};

// Cập nhật nội dung danh mục.
exports.updateDanhMuc = async (req, res, next) => {
  try {
    const danhMucService = new DanhMucService(MongoDB.client);
    const doc = await danhMucService.update(req.params.maDM, req.body);
    return res.json(doc);
  } catch (error) {
    return next(error);
  }
};

// Xóa danh mục theo mã.
exports.deleteDanhMuc = async (req, res, next) => {
  try {
    const danhMucService = new DanhMucService(MongoDB.client);
    await danhMucService.delete(req.params.maDM);
    return res.json({ message: "Đã xóa danh mục thành công" });
  } catch (error) {
    return next(error);
  }
};

// Tạo controller dùng chung cho từng loại vi phạm mượn sách.
const violationHandler = (type) => async (req, res, next) => {
  try {
    res.json(
      await new TheoDoiMuonSachService(MongoDB.client).resolveViolation(
        req.params.id,
        req.user.MSNV,
        type,
        req.body?.GhiChuXuLy,
      ),
    );
  } catch (error) {
    next(error);
  }
};
// Ghi nhận vi phạm làm hỏng sách.
exports.markDamaged = violationHandler("LamHong");
// Ghi nhận vi phạm làm mất sách.
exports.markLost = violationHandler("LamMat");
// Tạo controller thanh toán dùng chung, chuyển lỗi về middleware xử lý lỗi.
const paymentHandler =
  (work, status = 200) =>
  async (req, res, next) => {
    try {
      res
        .status(status)
        .json(await work(new ThanhToanService(MongoDB.client), req));
    } catch (error) {
      next(error);
    }
  };
// Lấy danh sách độc giả còn nợ phí.
exports.getDebtors = paymentHandler((s) => s.listDebtors());
// Lấy danh sách giao dịch thanh toán.
exports.getPayments = paymentHandler((s) => s.list());
// Ghi nhận thanh toán tiền mặt theo tổng tiền đã đối chiếu.
exports.cashPayment = paymentHandler(
  (s, r) => s.cash(r.body?.MaDocGia, r.user.MSNV, r.body?.TongTien),
  201,
);
// Xác nhận giao dịch thanh toán.
exports.confirmPayment = paymentHandler((s, r) =>
  s.confirm(r.params.id, r.user.MSNV),
);
// Từ chối giao dịch chuyển khoản kèm lý do.
exports.rejectPayment = paymentHandler((s, r) =>
  s.reject(r.params.id, r.user.MSNV, r.body?.LyDoTuChoi),
);

// Lấy hồ sơ, lịch sử mượn và thống kê vi phạm của độc giả.
exports.getDocGiaHistory = async (req, res, next) => {
  try {
    res.json(
      await new DocGiaService(MongoDB.client).getHistory(req.params.maDocGia),
    );
  } catch (error) {
    next(error);
  }
};
// Cập nhật đánh giá độ tin cậy và lý do đánh giá.
exports.updateDocGiaTrust = async (req, res, next) => {
  try {
    res.json(
      await new DocGiaService(MongoDB.client).updateTrust(
        req.params.maDocGia,
        req.body?.KemTinCay,
        req.body?.GhiChuTinCay,
      ),
    );
  } catch (error) {
    next(error);
  }
};