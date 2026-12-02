const ThanhToanService = require("../services/thanhtoan.service");
const ApiError = require("../utils/api-error.util");
const jwt = require("jsonwebtoken");
const config = require("../config");
const MongoDB = require("../utils/mongodb.util");
const DocGiaService = require("../services/docgia.service");
const SachService = require("../services/sach.service");
const TheoDoiMuonSachService = require("../services/theodoimuonsach.service");

// Đăng ký tài khoản độc giả mới.
exports.register = async (req, res, next) => {
  try {
    const docGiaService = new DocGiaService(MongoDB.client);
    const docgia = await docGiaService.create(req.body);
    return res.status(201).json(docgia);
  } catch (error) {
    return next(error);
  }
};

// Xác thực thông tin đăng nhập.
exports.login = async (req, res, next) => {
  try {
    const { Dienthoai, Password } = req.body;
    const docGiaService = new DocGiaService(MongoDB.client);
    const docgia = await docGiaService.login(Dienthoai, Password);

    // Cấp JWT dành cho độc giả, hiệu lực bảy ngày.
    const token = jwt.sign(
      {
        MaDocGia: docgia.MaDocGia,
        Dienthoai: docgia.Dienthoai,
        role: "reader",
      },
      config.jwt.secret,
      { expiresIn: "7d" },
    );

    return res.json({ token, user: docgia });
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách sách đang phục vụ.
exports.getAvailableBooks = async (req, res, next) => {
  try {
    const sachService = new SachService(MongoDB.client);
    const books = await sachService.findAll(true);
    return res.json(books);
  } catch (error) {
    return next(error);
  }
};

// Gửi yêu cầu đăng ký mượn sách.
exports.borrowBook = async (req, res, next) => {
  try {
    const { MaSach } = req.body;
    const maDocGia = req.user.MaDocGia;
    const theoDoiService = new TheoDoiMuonSachService(MongoDB.client);
    const result = await theoDoiService.requestBorrow(maDocGia, MaSach);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

// Lấy lịch sử mượn của độc giả đang đăng nhập.
exports.getMyBorrowHistory = async (req, res, next) => {
  try {
    const maDocGia = req.user.MaDocGia;
    const theoDoiService = new TheoDoiMuonSachService(MongoDB.client);
    const history = await theoDoiService.findAll({ MaDocGia: maDocGia }, false);
    return res.json(history);
  } catch (error) {
    return next(error);
  }
};

// Hủy yêu cầu mượn đang chờ duyệt.
exports.cancelBorrow = async (req, res, next) => {
  try {
    const maDocGia = req.user.MaDocGia;
    const theoDoiService = new TheoDoiMuonSachService(MongoDB.client);
    const result = await theoDoiService.cancelBorrowByReader(
      req.params.id,
      maDocGia,
    );
    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

// Lấy hồ sơ độc giả đang đăng nhập.
exports.getProfile = async (req, res, next) => {
  try {
    const docGiaService = new DocGiaService(MongoDB.client);
    const profile = await docGiaService.findByMaDocGia(req.user.MaDocGia);
    return res.json(profile);
  } catch (error) {
    return next(error);
  }
};

// Cập nhật thông tin cá nhân của độc giả.
exports.updateProfile = async (req, res, next) => {
  try {
    const docGiaService = new DocGiaService(MongoDB.client);
    const updatedUser = await docGiaService.updateProfile(
      req.user.MaDocGia,
      req.body,
    );
    return res.json(updatedUser);
  } catch (error) {
    return next(error);
  }
};

// Đổi mật khẩu tài khoản độc giả.
exports.changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const docGiaService = new DocGiaService(MongoDB.client);
    const result = await docGiaService.changePassword(
      req.user.MaDocGia,
      oldPassword,
      newPassword,
    );
    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

// Lấy danh sách mã sách yêu thích.
exports.getFavorites = async (req, res, next) => {
  try {
    const docGiaService = new DocGiaService(MongoDB.client);
    const profile = await docGiaService.findByMaDocGia(req.user.MaDocGia);
    return res.json(profile.YeuThich || []);
  } catch (error) {
    return next(error);
  }
};

// Thêm hoặc bỏ sách khỏi danh sách yêu thích.
exports.toggleFavorite = async (req, res, next) => {
  try {
    const docGiaService = new DocGiaService(MongoDB.client);
    const book = await new SachService(MongoDB.client).findByMaSach(
      req.params.maSach,
    );
    if (!book || book.TrangThai !== true)
      throw new ApiError(404, "Sách không còn phục vụ");
    const result = await docGiaService.toggleFavorite(
      req.user.MaDocGia,
      req.params.maSach,
    );
    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

// Gia hạn thời gian mượn thêm 7 ngày.
exports.extendBorrow = async (req, res, next) => {
  try {
    const maDocGia = req.user.MaDocGia;
    const theoDoiService = new TheoDoiMuonSachService(MongoDB.client);
    const result = await theoDoiService.extendBorrowByReader(
      req.params.id,
      maDocGia,
    );
    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

// Lấy chi tiết đầu sách đang phục vụ.
exports.getBookDetail = async (req, res, next) => {
  try {
    const [book] = await new SachService(MongoDB.client).findAll(
      true,
      req.params.maSach,
    );
    if (!book) throw new ApiError(404, "Không tìm thấy sách đang phục vụ");
    res.json(book);
  } catch (error) {
    next(error);
  }
};

// Dùng chung cách trả phản hồi và xử lý lỗi cho các API thanh toán. Mã độc giả được lấy từ JWT.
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
// Lấy tổng hợp phí chưa thanh toán và giao dịch hiện tại.
exports.getFines = paymentHandler((s, r) => s.summary(r.user.MaDocGia));
// Lấy danh sách giao dịch thanh toán.
exports.getPayments = paymentHandler((s, r) => s.list(r.user.MaDocGia));
// Tạo giao dịch chuyển khoản cho độc giả.
exports.createPayment = paymentHandler(
  (s, r) => s.createQR(r.user.MaDocGia),
  201,
);
// Gửi yêu cầu xác nhận đã chuyển khoản.
exports.submitPayment = paymentHandler((s, r) =>
  s.submit(r.params.id, r.user.MaDocGia),
);
// Hủy giao dịch chuyển khoản chưa gửi xác nhận.
exports.cancelPayment = paymentHandler((s, r) =>
  s.cancel(r.params.id, r.user.MaDocGia),
);
