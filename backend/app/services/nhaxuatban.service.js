const generateNextCode = require("../utils/code-generator.util");
const ApiError = require("../utils/api-error.util");

class NhaXuatBanService {
  // Khởi tạo các collection cần truy cập.
  constructor(client) {
    this.client = client;
    this.NhaXuatBan = client.db().collection("NhaXuatBan");
    this.Sach = client.db().collection("Sach");
  }

  // Chuẩn hóa dữ liệu nhà xuất bản và loại bỏ trường không được cung cấp.
  extractNhaXuatBanData(payload) {
    const nxb = {
      MaNXB: payload.MaNXB,
      TenNXB: payload.TenNXB?.trim(),
      DiaChi: payload.DiaChi?.trim(),
    };
    Object.keys(nxb).forEach(
      (key) => nxb[key] === undefined && delete nxb[key],
    );
    return nxb;
  }

  // Kiểm tra dữ liệu, sinh mã và lưu nhà xuất bản mới.
  async create(payload) {
    const nxb = this.extractNhaXuatBanData(payload);
    if (!nxb.TenNXB || !nxb.DiaChi) {
      throw new ApiError(400, "Tên NXB và Địa chỉ không được để trống");
    }
    if (!nxb.MaNXB) {
      nxb.MaNXB = await generateNextCode(this.client, "NhaXuatBan", "NXB");
    }
    const result = await this.NhaXuatBan.insertOne(nxb);
    return { _id: result.insertedId, ...nxb };
  }

  // Lấy danh sách nhà xuất bản theo mã giảm dần.
  async findAll() {
    return await this.NhaXuatBan.find({}).sort({ MaNXB: -1 }).toArray();
  }

  // Tìm nhà xuất bản theo mã nghiệp vụ.
  async findByMaNXB(maNXB) {
    return await this.NhaXuatBan.findOne({ MaNXB: maNXB });
  }

  // Cập nhật thông tin nhà xuất bản, giữ nguyên mã nghiệp vụ.
  async update(maNXB, payload) {
    const updateData = this.extractNhaXuatBanData(payload);
    delete updateData.MaNXB; // Giữ nguyên mã nghiệp vụ của nhà xuất bản.

    const result = await this.NhaXuatBan.findOneAndUpdate(
      { MaNXB: maNXB },
      { $set: updateData },
      { returnDocument: "after" },
    );
    return result.value || result;
  }

  // Xóa nhà xuất bản khi không còn sách tham chiếu đến nhà xuất bản.
  async delete(maNXB) {
    // Kiểm tra sách tham chiếu trước khi xóa nhà xuất bản.
    const bookCount = await this.Sach.countDocuments({ MaNXB: maNXB });
    if (bookCount > 0) {
      throw new ApiError(
        400,
        `Không thể xóa! Đang có ${bookCount} đầu sách thuộc nhà xuất bản này.`,
      );
    }
    const result = await this.NhaXuatBan.findOneAndDelete({ MaNXB: maNXB });
    return result.value || result;
  }
}

module.exports = NhaXuatBanService;
