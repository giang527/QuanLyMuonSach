const bcrypt = require("bcryptjs");
const generateNextCode = require("../utils/code-generator.util");
const ApiError = require("../utils/api-error.util");

class NhanVienService {
  // Khởi tạo các collection cần truy cập.
  constructor(client) {
    this.client = client;
    this.NhanVien = client.db().collection("NhanVien");
  }

  // Chuẩn hóa thông tin nhân viên trước khi lưu.
  extractNhanVienData(payload) {
    const nhanvien = {
      MSNV: payload.MSNV,
      HoTenNV: payload.HoTenNV?.trim(),
      Password: payload.Password,
      ChucVu: payload.ChucVu?.trim(),
      DiaChi: payload.DiaChi?.trim(),
      SoDienThoai: payload.SoDienThoai?.trim(),
      TrangThai:
        payload.TrangThai !== undefined
          ? Boolean(payload.TrangThai)
          : undefined,
    };
    Object.keys(nhanvien).forEach(
      (key) => nhanvien[key] === undefined && delete nhanvien[key],
    );
    return nhanvien;
  }

  // Kiểm tra trùng số điện thoại, sinh mã và băm mật khẩu cho tài khoản mới.
  async create(payload) {
    const nhanvien = this.extractNhanVienData(payload);
    const existingPhone = await this.NhanVien.findOne({
      SoDienThoai: nhanvien.SoDienThoai,
    });
    if (existingPhone) {
      throw new ApiError(400, "Số điện thoại nhân viên đã tồn tại");
    }

    if (!nhanvien.MSNV) {
      nhanvien.MSNV = await generateNextCode(this.client, "NhanVien", "NV");
    }
    if (nhanvien.Password) {
      nhanvien.Password = await bcrypt.hash(nhanvien.Password, 10);
    }
    if (!nhanvien.ChucVu) {
      nhanvien.ChucVu = "Nhân viên";
    }
    if (nhanvien.TrangThai === undefined) {
      nhanvien.TrangThai = true;
    }

    const result = await this.NhanVien.insertOne(nhanvien);
    const { Password, ...nvWithoutPass } = nhanvien;
    return { _id: result.insertedId, ...nvWithoutPass };
  }

  // Xác thực số điện thoại, trạng thái tài khoản và mật khẩu nhân viên.
  async login(soDienThoai, password) {
    const nv = await this.NhanVien.findOne({
      SoDienThoai: soDienThoai?.trim(),
    });
    if (!nv) {
      throw new ApiError(401, "Số điện thoại hoặc mật khẩu không chính xác");
    }
    if (nv.TrangThai === false) {
      throw new ApiError(403, "Tài khoản nhân viên này đã bị khóa");
    }
    const isMatch = await bcrypt.compare(password, nv.Password);
    if (!isMatch) {
      throw new ApiError(401, "Số điện thoại hoặc mật khẩu không chính xác");
    }
    const { Password, ...nvWithoutPass } = nv;
    return nvWithoutPass;
  }

  // Lấy danh sách nhân viên thường, loại bỏ tài khoản quản lý và mật khẩu.
  async findAll() {
    return await this.NhanVien.find(
      { ChucVu: { $ne: "Quản lý" } },
      { projection: { Password: 0 } },
    )
      .sort({ MSNV: -1 })
      .toArray();
  }

  // Đảo trạng thái hoạt động của tài khoản nhân viên.
  async toggleStatus(msnv) {
    const nv = await this.NhanVien.findOne({ MSNV: msnv });
    if (!nv) throw new ApiError(404, "Không tìm thấy nhân viên");

    const result = await this.NhanVien.findOneAndUpdate(
      { MSNV: msnv },
      { $set: { TrangThai: !nv.TrangThai } },
      { returnDocument: "after", projection: { Password: 0 } },
    );
    return result.value || result;
  }
}

module.exports = NhanVienService;
