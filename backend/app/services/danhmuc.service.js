const generateNextCode = require("../utils/code-generator.util");
const ApiError = require("../utils/api-error.util");

class DanhMucService {
  // Khởi tạo các collection cần truy cập.
  constructor(client) {
    this.client = client;
    this.DanhMuc = client.db().collection("DanhMuc");
    this.Sach = client.db().collection("Sach");
  }

  // Chuẩn hóa dữ liệu danh mục và loại bỏ trường không được cung cấp.
  extractDanhMucData(payload) {
    const danhmuc = {
      MaDM: payload.MaDM,
      TenDM: payload.TenDM?.trim(),
      MoTa: payload.MoTa?.trim() || "",
    };
    Object.keys(danhmuc).forEach(
      (key) => danhmuc[key] === undefined && delete danhmuc[key],
    );
    return danhmuc;
  }

  // Kiểm tra tên, sinh mã và lưu danh mục mới.
  async create(payload) {
    const danhmuc = this.extractDanhMucData(payload);
    if (!danhmuc.TenDM) {
      throw new ApiError(400, "Tên danh mục không được để trống");
    }

    if (!danhmuc.MaDM) {
      danhmuc.MaDM = await generateNextCode(this.client, "DanhMuc", "DM");
    }

    const result = await this.DanhMuc.insertOne(danhmuc);
    return { _id: result.insertedId, ...danhmuc };
  }

  // Lấy danh sách danh mục theo mã giảm dần.
  async findAll() {
    return await this.DanhMuc.find({}).sort({ MaDM: -1 }).toArray();
  }

  // Tìm danh mục theo mã nghiệp vụ.
  async findByMaDM(maDM) {
    return await this.DanhMuc.findOne({ MaDM: maDM });
  }

  // Cập nhật nội dung danh mục, giữ nguyên mã danh mục.
  async update(maDM, payload) {
    const updateData = this.extractDanhMucData(payload);
    delete updateData.MaDM;

    const result = await this.DanhMuc.findOneAndUpdate(
      { MaDM: maDM },
      { $set: updateData },
      { returnDocument: "after" },
    );
    const updated = result.value || result;
    if (!updated) throw new ApiError(404, "Không tìm thấy danh mục");
    return updated;
  }

  // Xóa danh mục khi không còn sách tham chiếu đến danh mục.
  async delete(maDM) {
    // Kiểm tra ràng buộc: nếu có sách đang thuộc danh mục này thì không cho xóa
    const bookCount = await this.Sach.countDocuments({ MaDM: maDM });
    if (bookCount > 0) {
      throw new ApiError(
        400,
        `Không thể xóa! Đang có ${bookCount} đầu sách thuộc danh mục này.`,
      );
    }

    const result = await this.DanhMuc.findOneAndDelete({ MaDM: maDM });
    const deleted = result.value || result;
    if (!deleted) throw new ApiError(404, "Không tìm thấy danh mục");
    return deleted;
  }
}

module.exports = DanhMucService;
