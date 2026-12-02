const bcrypt = require("bcryptjs");
const generateNextCode = require("../utils/code-generator.util");
const ApiError = require("../utils/api-error.util");
const TheoDoiMuonSachService = require("./theodoimuonsach.service");

// Không trả thông tin đánh giá nội bộ qua các API của độc giả.
const readerProjection = { Password: 0, KemTinCay: 0, GhiChuTinCay: 0 };
// Loại bỏ mật khẩu và thông tin đánh giá nội bộ khỏi dữ liệu trả về độc giả.
function publicReader(doc) {
  const { Password, KemTinCay, GhiChuTinCay, ...profile } = doc;
  return profile;
}

class DocGiaService {
  // Khởi tạo các collection cần truy cập.
  constructor(client) {
    this.client = client;
    this.DocGia = client.db().collection("DocGia");
  }

  // Chuẩn hóa thông tin độc giả và loại bỏ trường không được cung cấp.
  extractDocGiaData(payload) {
    // Chuẩn hóa hai tên trường số điện thoại được chấp nhận từ dữ liệu đầu vào.
    const rawPhone = payload.Dienthoai || payload.DienThoai;
    const docgia = {
      MaDocGia: payload.MaDocGia,
      HoLot: payload.HoLot?.trim(),
      Ten: payload.Ten?.trim(),
      NgaySinh: payload.NgaySinh ? new Date(payload.NgaySinh) : undefined,
      Phai: payload.Phai,
      DiaChi: payload.DiaChi?.trim(),
      Dienthoai: rawPhone ? String(rawPhone).trim() : undefined,
      Password: payload.Password,
      TrangThai:
        payload.TrangThai !== undefined
          ? Boolean(payload.TrangThai)
          : undefined,
    };
    Object.keys(docgia).forEach(
      (key) => docgia[key] === undefined && delete docgia[key],
    );
    return docgia;
  }

  // Tạo tài khoản độc giả, sinh mã, băm mật khẩu và khởi tạo trạng thái mặc định.
  async create(payload) {
    const docgia = this.extractDocGiaData(payload);
    if (!docgia.Dienthoai) {
      throw new ApiError(400, "Vui lòng nhập số điện thoại");
    }
    const existingPhone = await this.DocGia.findOne({
      Dienthoai: docgia.Dienthoai,
    });
    if (existingPhone) {
      throw new ApiError(400, "Số điện thoại này đã được đăng ký");
    }

    if (!docgia.MaDocGia) {
      docgia.MaDocGia = await generateNextCode(this.client, "DocGia", "DG");
    }
    if (docgia.Password) {
      docgia.Password = await bcrypt.hash(docgia.Password, 10);
    }
    if (docgia.TrangThai === undefined) {
      docgia.TrangThai = true;
    }
    docgia.KemTinCay = false;
    docgia.GhiChuTinCay = "";
    docgia.YeuThich = []; // Khởi tạo mảng sách yêu thích rỗng

    const result = await this.DocGia.insertOne(docgia);
    return { _id: result.insertedId, ...publicReader(docgia) };
  }

  // Xác thực tài khoản độc giả bằng số điện thoại và mật khẩu.
  async login(dienthoai, password) {
    const docgia = await this.DocGia.findOne({ Dienthoai: dienthoai?.trim() });
    if (!docgia) {
      throw new ApiError(401, "Số điện thoại hoặc mật khẩu không chính xác");
    }
    if (docgia.TrangThai === false) {
      throw new ApiError(403, "Tài khoản của bạn đã bị khóa");
    }
    const isMatch = await bcrypt.compare(password, docgia.Password);
    if (!isMatch) {
      throw new ApiError(401, "Số điện thoại hoặc mật khẩu không chính xác");
    }
    return publicReader(docgia);
  }

  // Lấy danh sách độc giả cho nhân viên, không trả về mật khẩu.
  async findAll() {
    return await this.DocGia.find({}, { projection: { Password: 0 } })
      .sort({ MaDocGia: -1 })
      .toArray();
  }

  // Lấy thông tin độc giả phục vụ quản lý, bao gồm đánh giá độ tin cậy.
  async getAdminDetail(maDocGia) {
    const docgia = await this.DocGia.findOne(
      { MaDocGia: maDocGia },
      { projection: { Password: 0 } },
    );
    if (!docgia) throw new ApiError(404, "Không tìm thấy độc giả");
    return docgia;
  }

  // Kết hợp thông tin độc giả, lịch sử mượn và thống kê vi phạm.
  async getHistory(maDocGia) {
    const DocGia = await this.getAdminDetail(maDocGia);
    const service = new TheoDoiMuonSachService(this.client);
    const { LichSu, ThongKe } = await service.readerHistory(maDocGia);
    return { DocGia, LichSu, ThongKe };
  }

  // Cập nhật đánh giá thủ công; lý do bắt buộc khi đánh dấu kém tin cậy.
  async updateTrust(maDocGia, kemTinCay, ghiChu) {
    if (typeof kemTinCay !== "boolean")
      throw new ApiError(400, "Mức độ tin cậy không hợp lệ");
    if (
      kemTinCay &&
      (typeof ghiChu !== "string" ||
        !ghiChu.trim() ||
        ghiChu.trim().length > 500)
    ) {
      throw new ApiError(
        400,
        "Vui lòng nhập lý do đánh giá (tối đa 500 ký tự)",
      );
    }
    const result = await this.DocGia.findOneAndUpdate(
      { MaDocGia: maDocGia },
      {
        $set: {
          KemTinCay: kemTinCay,
          GhiChuTinCay: kemTinCay ? ghiChu.trim() : "",
        },
      },
      { returnDocument: "after", projection: { Password: 0 } },
    );
    if (!result) throw new ApiError(404, "Không tìm thấy độc giả");
    return result;
  }

  // Khóa hoặc mở khóa tài khoản, đồng thời xử lý phiếu chờ duyệt khi khóa.
  async toggleStatus(maDocGia, msnv, desiredStatus) {
    const docgia = await this.getAdminDetail(maDocGia);
    if (desiredStatus !== undefined && typeof desiredStatus !== "boolean")
      throw new ApiError(400, "Trạng thái không hợp lệ");
    // Ưu tiên trạng thái yêu cầu; nếu không có thì đảo trạng thái hiện tại.
    const nextStatus =
      desiredStatus === undefined ? docgia.TrangThai === false : desiredStatus;
    // Từ chối phiếu trong cùng hàng đợi ghi để tránh lồng khóa và hoàn kho trùng.
    let SoPhieuTuChoi = 0;
    if (!nextStatus) {
      const service = new TheoDoiMuonSachService(this.client);
      SoPhieuTuChoi = await service.rejectPendingForReader(maDocGia, msnv);
    }
    const result = await this.DocGia.findOneAndUpdate(
      { MaDocGia: maDocGia },
      { $set: { TrangThai: nextStatus } },
      { returnDocument: "after", projection: { Password: 0 } },
    );
    if (!result) throw new ApiError(404, "Không tìm thấy độc giả");
    return { ...result, SoPhieuTuChoi };
  }

  // Lấy hồ sơ độc giả theo mã, loại bỏ dữ liệu nội bộ.
  async findByMaDocGia(maDocGia) {
    const docgia = await this.DocGia.findOne(
      { MaDocGia: maDocGia },
      { projection: readerProjection },
    );
    if (!docgia) throw new ApiError(404, "Không tìm thấy thông tin độc giả");
    return docgia;
  }

  // Cập nhật thông tin cá nhân và kiểm tra trùng số điện thoại.
  async updateProfile(maDocGia, payload) {
    const updateData = this.extractDocGiaData(payload);
    // Không cho API hồ sơ thay đổi mã, mật khẩu hoặc trạng thái tài khoản.
    delete updateData.MaDocGia;
    delete updateData.Password;
    delete updateData.TrangThai;

    if (updateData.Dienthoai) {
      const existingPhone = await this.DocGia.findOne({
        Dienthoai: updateData.Dienthoai,
        MaDocGia: { $ne: maDocGia },
      });
      if (existingPhone) {
        throw new ApiError(
          400,
          "Số điện thoại này đã được sử dụng bởi tài khoản khác",
        );
      }
    }

    const result = await this.DocGia.findOneAndUpdate(
      { MaDocGia: maDocGia },
      { $set: updateData },
      { returnDocument: "after", projection: readerProjection },
    );
    const updatedDoc = result;
    if (!updatedDoc) throw new ApiError(404, "Không tìm thấy độc giả");
    return updatedDoc;
  }

  // Kiểm tra mật khẩu hiện tại trước khi băm và lưu mật khẩu mới.
  async changePassword(maDocGia, oldPassword, newPassword) {
    if (!oldPassword || !newPassword) {
      throw new ApiError(
        400,
        "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới",
      );
    }

    const docgia = await this.DocGia.findOne({ MaDocGia: maDocGia });
    if (!docgia) throw new ApiError(404, "Không tìm thấy độc giả");

    const isMatch = await bcrypt.compare(oldPassword, docgia.Password);
    if (!isMatch) {
      throw new ApiError(400, "Mật khẩu hiện tại không chính xác");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.DocGia.updateOne(
      { MaDocGia: maDocGia },
      { $set: { Password: hashedPassword } },
    );

    return { message: "Đổi mật khẩu thành công" };
  }

  // Thêm hoặc bỏ mã sách khỏi danh sách yêu thích.
  async toggleFavorite(maDocGia, maSach) {
    if (!maSach) throw new ApiError(400, "Thiếu mã sách");

    const docgia = await this.DocGia.findOne({ MaDocGia: maDocGia });
    if (!docgia) throw new ApiError(404, "Không tìm thấy độc giả");

    const currentFavs = Array.isArray(docgia.YeuThich) ? docgia.YeuThich : [];
    const isFav = currentFavs.includes(maSach);

    // Dùng toán tử mảng MongoDB để thêm không trùng hoặc loại bỏ mã sách.
    const updateQuery = isFav
      ? { $pull: { YeuThich: maSach } } // Đã có thì gỡ ra
      : { $addToSet: { YeuThich: maSach } }; // Chưa có thì thêm vào

    const result = await this.DocGia.findOneAndUpdate(
      { MaDocGia: maDocGia },
      updateQuery,
      { returnDocument: "after", projection: { Password: 0 } },
    );

    const updatedDoc = result.value || result;
    return {
      isFavorite: !isFav,
      YeuThich: updatedDoc.YeuThich || [],
    };
  }
}

const serializeWrite = require("../utils/write-lock.util");
// Bọc các phương thức ghi bằng hàng đợi dùng chung để tránh thao tác chồng lấn.
for (const name of ["toggleFavorite", "toggleStatus", "updateTrust"]) {
  const method = DocGiaService.prototype[name];
  DocGiaService.prototype[name] = function (...args) {
    return serializeWrite(() => method.apply(this, args));
  };
}
module.exports = DocGiaService;
