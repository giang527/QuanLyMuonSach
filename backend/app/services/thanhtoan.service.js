const { ObjectId } = require("mongodb");
const ApiError = require("../utils/api-error.util");
const generateNextCode = require("../utils/code-generator.util");
const serializeWrite = require("../utils/write-lock.util");
const TheoDoiMuonSachService = require("./theodoimuonsach.service");
const config = require("../config");
// Hai trạng thái được xem là giao dịch đang hoạt động.
const ACTIVE = ["ChoThanhToan", "ChoXacNhan"];

class ThanhToanService {
  // Khởi tạo các collection cần truy cập.
  constructor(client) {
    this.client = client;
    this.ThanhToan = client.db().collection("ThanhToan");
    this.TheoDoiMuonSach = client.db().collection("TheoDoiMuonSach");
    this.DocGia = client.db().collection("DocGia");
  }
  // Tạo điều kiện truy vấn các phiếu phát sinh phí chưa thanh toán.
  unpaidFilter(maDocGia) {
    return {
      ...(maDocGia ? { MaDocGia: maDocGia } : {}),
      TienPhat: { $gt: 0 },
      DaThanhToan: { $ne: true },
    };
  }
  // Lấy thông tin các phiếu còn nợ phí để hiển thị và lập giao dịch.
  async debts(maDocGia) {
    const slips = await new TheoDoiMuonSachService(this.client).findAll(
      this.unpaidFilter(maDocGia),
    );
    return slips.map((s) => ({
      _id: s._id,
      MaPhieuMuon: s.MaPhieuMuon,
      MaDocGia: s.MaDocGia,
      TenDocGia:
        `${s.ThongTinDocGia?.HoLot || ""} ${s.ThongTinDocGia?.Ten || ""}`.trim(),
      MaSach: s.MaSach,
      TenSach: s.ThongTinSach?.TenSach || s.MaSach,
      NgayMuon: s.NgayMuon,
      NgayKetThuc: s.NgayKetThuc,
      TrangThai: s.TrangThai,
      TienPhat: s.TienPhat,
    }));
  }
  // Tổng hợp khoản nợ, giao dịch đang mở và giao dịch gần nhất của độc giả.
  async summary(maDocGia) {
    const DanhSach = await this.debts(maDocGia);
    const GiaoDich = await this.ThanhToan.findOne({
      MaDocGia: maDocGia,
      TrangThai: { $in: ACTIVE },
    });
    const GanNhat = await this.ThanhToan.find({ MaDocGia: maDocGia })
      .sort({ NgayTao: -1, _id: -1 })
      .limit(1)
      .next();
    return {
      DanhSach,
      TongSoKhoan: DanhSach.length,
      TongTien: DanhSach.reduce((sum, s) => sum + s.TienPhat, 0),
      GiaoDich,
      GanNhat,
    };
  }
  // Lấy lịch sử giao dịch, có thể giới hạn theo mã độc giả.
  async list(maDocGia) {
    return this.ThanhToan.find(maDocGia ? { MaDocGia: maDocGia } : {})
      .sort({ NgayTao: -1, _id: -1 })
      .toArray();
  }
  // Gom các khoản phí theo độc giả và gắn giao dịch đang hoạt động.
  async listDebtors() {
    // Gom các phiếu còn nợ theo mã độc giả để tính tổng tiền.
    const grouped = new Map();
    for (const slip of await this.debts()) {
      const row = grouped.get(slip.MaDocGia) || {
        MaDocGia: slip.MaDocGia,
        TenDocGia: slip.TenDocGia,
        TongTien: 0,
        DanhSach: [],
      };
      row.TongTien += slip.TienPhat;
      row.DanhSach.push(slip);
      grouped.set(slip.MaDocGia, row);
    }
    const active = await this.ThanhToan.find({
      TrangThai: { $in: ACTIVE },
    }).toArray();
    for (const p of active)
      if (grouped.has(p.MaDocGia)) grouped.get(p.MaDocGia).GiaoDich = p;
    return [...grouped.values()];
  }
  // Tìm giao dịch theo ObjectId, có thể kiểm tra quyền sở hữu.
  async get(id, maDocGia) {
    if (!ObjectId.isValid(id))
      throw new ApiError(400, "ID thanh toán không hợp lệ");
    const p = await this.ThanhToan.findOne({
      _id: new ObjectId(id),
      ...(maDocGia ? { MaDocGia: maDocGia } : {}),
    });
    if (!p) throw new ApiError(404, "Không tìm thấy giao dịch");
    return p;
  }
  // Cập nhật giao dịch với điều kiện trạng thái chưa bị thay đổi.
  async change(p, fields) {
    const updated = await this.ThanhToan.findOneAndUpdate(
      { _id: p._id, TrangThai: p.TrangThai },
      { $set: fields },
      { returnDocument: "after" },
    );
    if (!updated)
      throw new ApiError(409, "Giao dịch đã thay đổi, vui lòng tải lại");
    return updated;
  }
  // Lập giao dịch từ các khoản phí hiện tại, kiểm tra trùng giao dịch và tổng tiền.
  async create(maDocGia, method, msnv = null, expectedTotal = null) {
    if (
      typeof maDocGia !== "string" ||
      !(await this.DocGia.findOne({ MaDocGia: maDocGia }))
    )
      throw new ApiError(404, "Không tìm thấy độc giả");
    const active = await this.ThanhToan.findOne({
      MaDocGia: maDocGia,
      TrangThai: { $in: ACTIVE },
    });
    if (active) {
      if (method === "ChuyenKhoan" && active.PhuongThuc === method)
        return active;
      // Cho phép hoàn tất lại giao dịch tiền mặt nếu lần ghi trước lỗi.
      if (
        method === "TienMat" &&
        active.PhuongThuc === method &&
        expectedTotal === active.TongTien
      )
        return this.confirmInternal(active, msnv);
      throw new ApiError(
        400,
        "Cần xử lý giao dịch đang hoạt động trước khi thanh toán tiếp",
      );
    }
    // Lưu danh sách khoản phí tại thời điểm tạo giao dịch.
    const DanhSachPhieuMuon = await this.debts(maDocGia);
    if (!DanhSachPhieuMuon.length)
      throw new ApiError(400, "Không có khoản phí cần thanh toán");
    const total = DanhSachPhieuMuon.reduce((sum, s) => sum + s.TienPhat, 0);
    if (
      method === "ChuyenKhoan" &&
      (!Number.isSafeInteger(total) || total > 9999999999999)
    )
      throw new ApiError(400, "Số tiền vượt giới hạn VietQR");
    // Đối chiếu số tiền nhân viên xác nhận với tổng phí mới nhất.
    if (method === "TienMat" && expectedTotal !== total)
      throw new ApiError(
        409,
        "Tổng phí đã thay đổi. Vui lòng tải lại trước khi thu tiền.",
      );
    // Khởi tạo trạng thái theo phương thức thanh toán; chỉ chuyển khoản lưu thông tin ngân hàng.
    const p = {
      MaThanhToan: await generateNextCode(this.client, "ThanhToan", "TT"),
      MaDocGia: maDocGia,
      TenDocGia: DanhSachPhieuMuon[0].TenDocGia,
      DanhSachPhieuMuon,
      TongTien: total,
      PhuongThuc: method,
      TrangThai: method === "TienMat" ? "ChoXacNhan" : "ChoThanhToan",
      NgayTao: new Date(),
      NgayGuiXacNhan: method === "TienMat" ? new Date() : null,
      NgayXacNhan: null,
      MSNV: null,
      LyDoTuChoi: "",
      ...(method === "ChuyenKhoan" ? { NganHang: config.payment } : {}),
    };
    const result = await this.ThanhToan.insertOne(p);
    const saved = { ...p, _id: result.insertedId };
    return method === "TienMat" ? this.confirmInternal(saved, msnv) : saved;
  }
  // Tạo giao dịch chuyển khoản trong hàng đợi xử lý ghi.
  createQR(maDocGia) {
    return serializeWrite(() => this.create(maDocGia, "ChuyenKhoan"));
  }
  // Tạo và xác nhận giao dịch tiền mặt trong hàng đợi xử lý ghi.
  cash(maDocGia, msnv, expectedTotal) {
    return serializeWrite(() =>
      this.create(maDocGia, "TienMat", msnv, expectedTotal),
    );
  }
  // Chuyển giao dịch chuyển khoản sang trạng thái chờ nhân viên xác nhận.
  submit(id, maDocGia) {
    return serializeWrite(async () => {
      const p = await this.get(id, maDocGia);
      if (p.TrangThai !== "ChoThanhToan" || p.PhuongThuc !== "ChuyenKhoan")
        throw new ApiError(400, "Giao dịch không thể gửi xác nhận");
      return this.change(p, {
        TrangThai: "ChoXacNhan",
        NgayGuiXacNhan: new Date(),
      });
    });
  }
  // Hủy giao dịch chưa gửi yêu cầu xác nhận.
  cancel(id, maDocGia) {
    return serializeWrite(async () => {
      const p = await this.get(id, maDocGia);
      if (p.TrangThai !== "ChoThanhToan")
        throw new ApiError(400, "Không thể hủy giao dịch đã gửi xác nhận");
      return this.change(p, { TrangThai: "DaHuy", NgayKetThuc: new Date() });
    });
  }
  // Đánh dấu các phiếu thuộc giao dịch đã thanh toán rồi hoàn tất giao dịch.
  async confirmInternal(p, msnv) {
    if (p.TrangThai !== "ChoXacNhan")
      throw new ApiError(400, "Chỉ xác nhận giao dịch đang chờ xác nhận");
    // Chỉ xử lý các phiếu đã được ghi nhận trong giao dịch, không gồm phí mới phát sinh.
    const ids = p.DanhSachPhieuMuon.map((s) => s._id);
    // Cho phép xác nhận lại nếu phiếu đã được cập nhật bởi chính giao dịch này.
    const filter = {
      _id: { $in: ids },
      MaDocGia: p.MaDocGia,
      $or: [{ DaThanhToan: { $ne: true } }, { ThanhToanId: p._id }],
    };
    if ((await this.TheoDoiMuonSach.countDocuments(filter)) !== ids.length)
      throw new ApiError(
        409,
        "Khoản phí đã thay đổi, cần kiểm tra lại giao dịch",
      );
    const now = new Date();
    // Cho phép thử lại cùng giao dịch nếu tiến trình ghi bị gián đoạn.
    await this.TheoDoiMuonSach.updateMany(
      { ...filter, DaThanhToan: { $ne: true } },
      { $set: { DaThanhToan: true, ThanhToanId: p._id, NgayThanhToan: now } },
    );
    return this.change(p, {
      TrangThai: "DaThanhToan",
      NgayXacNhan: now,
      MSNV: msnv,
    });
  }
  // Xác nhận giao dịch qua hàng đợi xử lý ghi.
  confirm(id, msnv) {
    return serializeWrite(async () =>
      this.confirmInternal(await this.get(id), msnv),
    );
  }
  // Từ chối giao dịch chuyển khoản đang chờ xác nhận, lưu lý do từ chối.
  reject(id, msnv, reason) {
    return serializeWrite(async () => {
      const p = await this.get(id);
      if (p.TrangThai !== "ChoXacNhan" || p.PhuongThuc !== "ChuyenKhoan")
        throw new ApiError(400, "Chỉ từ chối chuyển khoản đang chờ xác nhận");
      if (typeof reason !== "string" || !reason.trim())
        throw new ApiError(400, "Phải nhập lý do từ chối");
      if (
        await this.TheoDoiMuonSach.findOne({
          ThanhToanId: p._id,
          DaThanhToan: true,
        })
      )
        throw new ApiError(
          409,
          "Giao dịch đã ghi nhận phí, cần hoàn tất xác nhận",
        );
      return this.change(p, {
        TrangThai: "TuChoi",
        LyDoTuChoi: reason.trim().slice(0, 500),
        NgayXacNhan: new Date(),
        MSNV: msnv,
      });
    });
  }
}
module.exports = ThanhToanService;
