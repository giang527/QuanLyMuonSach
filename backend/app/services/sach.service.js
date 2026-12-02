const generateNextCode = require("../utils/code-generator.util");
const ApiError = require("../utils/api-error.util");

class SachService {
  // Khởi tạo các collection cần truy cập.
  constructor(client) {
    this.client = client;
    this.Sach = client.db().collection("Sach");
    this.DanhMuc = client.db().collection("DanhMuc");
    this.NhaXuatBan = client.db().collection("NhaXuatBan");
  }

  // Chuẩn hóa các trường dữ liệu sách trước khi ghi vào cơ sở dữ liệu.
  extractSachData(payload) {
    const sach = {
      MaSach: payload.MaSach,
      MoTa: typeof payload.MoTa === "string" ? payload.MoTa.trim() : undefined,
      TenSach: payload.TenSach?.trim(),
      DonGia: payload.DonGia !== undefined ? Number(payload.DonGia) : undefined,
      SoQuyen:
        payload.SoQuyen !== undefined ? Number(payload.SoQuyen) : undefined,
      NamXuatBan:
        payload.NamXuatBan !== undefined
          ? Number(payload.NamXuatBan)
          : undefined,
      MaNXB: payload.MaNXB,
      MaDM: payload.MaDM,
      TacGia: payload.TacGia?.trim(),
      HinhAnh: payload.HinhAnh?.trim(),
      TrangThai:
        payload.TrangThai !== undefined
          ? Boolean(payload.TrangThai)
          : undefined,
    };
    Object.keys(sach).forEach(
      (key) => sach[key] === undefined && delete sach[key],
    );
    return sach;
  }

  // Kiểm tra dữ liệu bắt buộc, giá bìa, số lượng, năm xuất bản, mã tham chiếu và tiền tố URL ảnh.
  async validate(sach) {
    if (!sach.TenSach || !sach.TacGia)
      throw new ApiError(400, "Tên sách và tác giả là bắt buộc");
    if (
      !Number.isSafeInteger(sach.DonGia) ||
      sach.DonGia < 0 ||
      !Number.isSafeInteger(sach.SoQuyen) ||
      sach.SoQuyen < 0
    )
      throw new ApiError(400, "Giá bìa và số quyển phải là số nguyên không âm");
    if (
      !Number.isInteger(sach.NamXuatBan) ||
      sach.NamXuatBan < 1900 ||
      sach.NamXuatBan > 2100
    )
      throw new ApiError(400, "Năm xuất bản không hợp lệ");
    if (!(await this.DanhMuc.findOne({ MaDM: sach.MaDM })))
      throw new ApiError(400, "Danh mục không tồn tại");
    if (!(await this.NhaXuatBan.findOne({ MaNXB: sach.MaNXB })))
      throw new ApiError(400, "NXB không tồn tại");
    if (sach.HinhAnh && !/^https?:\/\//i.test(sach.HinhAnh))
      throw new ApiError(400, "Ảnh bìa phải là URL HTTP/HTTPS");
  }

  // Kiểm tra dữ liệu, sinh mã và lưu đầu sách mới.
  async create(payload) {
    const sach = this.extractSachData(payload);
    await this.validate(sach);
    const nxbExists = await this.NhaXuatBan.findOne({ MaNXB: sach.MaNXB });
    if (!nxbExists) {
      throw new ApiError(400, "Mã Nhà xuất bản không tồn tại");
    }
    if (!sach.MaSach) {
      sach.MaSach = await generateNextCode(this.client, "Sach", "S");
    }
    if (sach.TrangThai === undefined) {
      sach.TrangThai = true; // Mặc định Đang phục vụ
    }
    const result = await this.Sach.insertOne(sach);
    return { _id: result.insertedId, ...sach };
  }

  // Tra cứu sách kèm danh mục và nhà xuất bản; chỉ lấy sách đang phục vụ khi onlyActive được bật.
  async findAll(onlyActive = false, maSach = null) {
    // Kết hợp điều kiện sách đang phục vụ và mã sách nếu được cung cấp.
    const matchStage = {
      ...(onlyActive ? { TrangThai: true } : {}),
      ...(maSach ? { MaSach: maSach } : {}),
    };
    return await this.Sach.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: "NhaXuatBan",
          localField: "MaNXB",
          foreignField: "MaNXB",
          as: "ThongTinNXB",
        },
      },
      {
        $unwind: {
          path: "$ThongTinNXB",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "DanhMuc",
          localField: "MaDM",
          foreignField: "MaDM",
          as: "ThongTinDanhMuc",
        },
      },
      {
        $unwind: {
          path: "$ThongTinDanhMuc",
          preserveNullAndEmptyArrays: true,
        },
      },
      { $sort: { MaSach: -1 } },
    ]).toArray();
  }

  // Cập nhật dữ liệu sách và kiểm tra xung đột số lượng khả dụng.
  async update(maSach, payload) {
    const updateData = this.extractSachData(payload);
    delete updateData.MaSach;
    const current = await this.findByMaSach(maSach);
    if (!current) throw new ApiError(404, "Không tìm thấy sách");
    // Không ghi đè số lượng nếu form mở trước khi phát sinh mượn/trả.
    if (
      updateData.SoQuyen !== undefined &&
      payload.SoQuyenBanDau !== undefined
    ) {
      // Số lượng tại lúc mở biểu mẫu, dùng để phát hiện thay đổi tồn kho trong lúc chỉnh sửa.
      const original = Number(payload.SoQuyenBanDau);
      if (original === updateData.SoQuyen) delete updateData.SoQuyen;
      else if (original !== current.SoQuyen)
        throw new ApiError(
          409,
          "Số quyển đã thay đổi. Vui lòng mở lại form và cập nhật số lượng mới.",
        );
    }
    await this.validate({ ...current, ...updateData });

    if (updateData.MaNXB) {
      const nxbExists = await this.NhaXuatBan.findOne({
        MaNXB: updateData.MaNXB,
      });
      if (!nxbExists) throw new ApiError(400, "Mã Nhà xuất bản không tồn tại");
    }

    const result = await this.Sach.findOneAndUpdate(
      { MaSach: maSach },
      { $set: updateData },
      { returnDocument: "after" },
    );
    if (!result) throw new ApiError(404, "Không tìm thấy sách");
    return result;
  }

  // Đảo trạng thái phục vụ của sách mà không xóa document.
  async toggleStatus(maSach) {
    const sach = await this.Sach.findOne({ MaSach: maSach });
    if (!sach) throw new ApiError(404, "Không tìm thấy sách");

    const newStatus = !sach.TrangThai;
    const result = await this.Sach.findOneAndUpdate(
      { MaSach: maSach },
      { $set: { TrangThai: newStatus } },
      { returnDocument: "after" },
    );
    if (!result) throw new ApiError(404, "Không tìm thấy sách");
    return result;
  }

  // Tìm sách theo mã nghiệp vụ.
  async findByMaSach(maSach) {
    return await this.Sach.findOne({ MaSach: maSach });
  }
}

// Tuần tự hóa thay đổi kho sách cùng các thao tác mượn/trả.
const serializeWrite = require("../utils/write-lock.util");
// Bọc các phương thức thay đổi kho bằng hàng đợi ghi dùng chung.
for (const name of ["create", "update", "toggleStatus"]) {
  const method = SachService.prototype[name];
  SachService.prototype[name] = function (...args) {
    return serializeWrite(() => method.apply(this, args));
  };
}
module.exports = SachService;
