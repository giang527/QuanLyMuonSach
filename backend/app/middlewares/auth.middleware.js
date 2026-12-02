const jwt = require("jsonwebtoken");
const MongoDB = require("../utils/mongodb.util");
const config = require("../config");
const ApiError = require("../utils/api-error.util");

// Tách JWT khỏi header Authorization theo định dạng Bearer.
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }
  return null;
};

// Xác thực JWT độc giả và kiểm tra tài khoản còn hoạt động.
exports.verifyReader = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return next(new ApiError(401, "Vui lòng đăng nhập tài khoản Độc giả"));
  }
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    if (decoded.role !== "reader") {
      return next(new ApiError(403, "Quyền truy cập chỉ dành cho Độc giả"));
    }
    // Đối chiếu trạng thái tài khoản hiện tại thay vì chỉ dựa vào token.
    const account = await MongoDB.client
      .db()
      .collection("DocGia")
      .findOne({ MaDocGia: decoded.MaDocGia });
    if (!account || account.TrangThai === false)
      return next(
        new ApiError(403, "Tài khoản độc giả đã bị khóa hoặc không tồn tại"),
      );
    req.user = decoded; // Chứa { MaDocGia, Dienthoai, role: 'reader' }
    next();
  } catch (error) {
    return next(
      new ApiError(401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn"),
    );
  }
};

// Xác thực JWT nhân viên và kiểm tra trạng thái tài khoản.
exports.verifyStaff = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return next(new ApiError(401, "Vui lòng đăng nhập tài khoản Nhân viên"));
  }
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    if (decoded.role !== "staff") {
      return next(
        new ApiError(403, "Từ chối truy cập! Khu vực chỉ dành cho Nhân viên"),
      );
    }
    // Đối chiếu trạng thái tài khoản hiện tại thay vì chỉ dựa vào token.
    const account = await MongoDB.client
      .db()
      .collection("NhanVien")
      .findOne({ MSNV: decoded.MSNV });
    if (!account || account.TrangThai === false)
      return next(
        new ApiError(403, "Tài khoản nhân viên đã bị khóa hoặc không tồn tại"),
      );
    // Lấy chức vụ mới nhất từ cơ sở dữ liệu để kiểm tra phân quyền.
    decoded.ChucVu = account.ChucVu;
    req.user = decoded; // Chứa { MSNV, ChucVu, role: 'staff' }
    next();
  } catch (error) {
    return next(
      new ApiError(401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn"),
    );
  }
};

// Giới hạn truy cập cho nhân viên có chức vụ Quản lý.
exports.verifyManager = (req, res, next) => {
  if (!req.user || req.user.ChucVu !== "Quản lý") {
    return next(
      new ApiError(
        403,
        "Từ chối truy cập! Chức năng này chỉ dành cho Quản lý.",
      ),
    );
  }
  next();
};
