const { ObjectId } = require("mongodb");
const ApiError = require("../utils/api-error.util");
const generateNextCode = require("../utils/code-generator.util");
const serializeWrite = require("../utils/write-lock.util");

// So sánh ngày lịch tại Việt Nam, không so sánh giờ trong ngày.
const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
// Quy đổi ngày lịch Việt Nam thành số ngày tính từ mốc Unix để so sánh.
function calendarDay(value) {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  // Tách năm, tháng, ngày tại Việt Nam trước khi quy đổi sang mốc ngày UTC.
  const parts = Object.fromEntries(
    dateFormat.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return (
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) /
    86400000
  );
}

class TheoDoiMuonSachService {
  // Khởi tạo các collection cần truy cập.
  constructor(client) {
    this.client = client;
    this.TheoDoiMuonSach = client.db().collection("TheoDoiMuonSach");
    this.Sach = client.db().collection("Sach");
    this.DocGia = client.db().collection("DocGia");
  }

  // Kiểm tra tài khoản, khoản phí chưa thanh toán và giao dịch chờ xác nhận.
  async checkReader(maDocGia) {
    const reader = await this.DocGia.findOne({ MaDocGia: maDocGia });
    if (!reader || reader.TrangThai === false)
      throw new ApiError(403, "Tài khoản độc giả không hợp lệ hoặc đã bị khóa");
    const debt = await this.TheoDoiMuonSach.findOne({
      MaDocGia: maDocGia,
      TienPhat: { $gt: 0 },
      DaThanhToan: { $ne: true },
    });
    if (debt)
      throw new ApiError(
        400,
        "Độc giả cần thanh toán toàn bộ tiền phạt trước khi mượn sách mới.",
      );
    // Chặn mượn mới khi giao dịch còn chờ xác nhận, kể cả khi đã ghi một phần dữ liệu.
    const pending = await this.client
      .db()
      .collection("ThanhToan")
      .findOne({ MaDocGia: maDocGia, TrangThai: "ChoXacNhan" });
    if (pending) throw new ApiError(400, "Giao dịch còn chờ xác nhận.");
    return reader;
  }

  // Kiểm tra điều kiện mượn, giữ chỗ một quyển sách và tạo phiếu chờ duyệt.
  async requestBorrow(maDocGia, maSach) {
    return serializeWrite(async () => {
      await this.checkReader(maDocGia);
      if (typeof maSach !== "string" || !maSach.trim())
        throw new ApiError(400, "Mã sách không hợp lệ");
      // Phiếu chờ duyệt và đang mượn đều chiếm một suất trong giới hạn 3 quyển.
      const active = {
        MaDocGia: maDocGia,
        TrangThai: { $in: ["ChoDuyet", "DangMuon"] },
      };
      if (await this.TheoDoiMuonSach.findOne({ ...active, MaSach: maSach }))
        throw new ApiError(
          400,
          "Bạn đang mượn hoặc chờ duyệt cuốn sách này rồi",
        );
      if ((await this.TheoDoiMuonSach.countDocuments(active)) >= 3)
        throw new ApiError(
          400,
          "Bạn đã đạt giới hạn mượn tối đa 3 quyển cùng lúc.",
        );
      // Giữ chỗ bằng phép giảm tồn kho có điều kiện để không mượn khi hết sách.
      const book = await this.Sach.findOneAndUpdate(
        { MaSach: maSach, TrangThai: true, SoQuyen: { $gt: 0 } },
        { $inc: { SoQuyen: -1 } },
        { returnDocument: "after" },
      );
      if (!book) throw new ApiError(400, "Sách đã hết hoặc ngừng phục vụ!");
      try {
        // Lưu giá bìa tại thời điểm đăng ký để làm căn cứ tính phí sau này.
        const phieu = {
          MaPhieuMuon: await generateNextCode(
            this.client,
            "TheoDoiMuonSach",
            "PM",
          ),
          MaDocGia: maDocGia,
          MaSach: maSach,
          NgayDangKy: new Date(),
          NgayMuon: null,
          NgayTra: null,
          NgayKetThuc: null,
          MSNV: null,
          TrangThai: "ChoDuyet",
          GiaBiaLucMuon: book.DonGia,
          TienPhat: 0,
          DaThanhToan: false,
          DaGiaHan: false,
        };
        const result = await this.TheoDoiMuonSach.insertOne(phieu);
        return { ...phieu, _id: result.insertedId };
      } catch (error) {
        // Hoàn lại sách đã giữ chỗ nếu tạo phiếu thất bại.
        await this.Sach.updateOne({ MaSach: maSach }, { $inc: { SoQuyen: 1 } });
        throw error;
      }
    });
  }

  // Tìm phiếu theo ObjectId, có thể giới hạn theo mã độc giả sở hữu phiếu.
  async getSlip(id, owner) {
    if (!ObjectId.isValid(id))
      throw new ApiError(400, "ID phiếu mượn không hợp lệ");
    // Giới hạn phiếu theo chủ sở hữu khi thao tác xuất phát từ độc giả.
    const filter = { _id: new ObjectId(id) };
    if (owner) filter.MaDocGia = owner;
    const slip = await this.TheoDoiMuonSach.findOne(filter);
    if (!slip) throw new ApiError(404, "Không tìm thấy phiếu mượn");
    return slip;
  }

  // Chuyển trạng thái phiếu có kiểm tra trạng thái cũ và hoàn kho khi cần.
  async transition(slip, fields, restore = false, extra = {}) {
    // Điều kiện trạng thái cũ ngăn một phiếu bị chuyển trạng thái lặp lại.
    const result = await this.TheoDoiMuonSach.findOneAndUpdate(
      { _id: slip._id, TrangThai: slip.TrangThai, ...extra },
      { $set: fields },
      { returnDocument: "after" },
    );
    if (!result)
      throw new ApiError(409, "Phiếu đã thay đổi, vui lòng tải lại.");
    if (restore) {
      try {
        const stock = await this.Sach.updateOne(
          { MaSach: slip.MaSach },
          { $inc: { SoQuyen: 1 } },
        );
        if (!stock.matchedCount)
          throw new ApiError(409, "Không tìm thấy sách để hoàn kho");
      } catch (error) {
        // Khôi phục các trường vừa sửa nếu hoàn kho không thành công.
        const old = Object.fromEntries(
          Object.keys(fields).map((k) => [k, slip[k] ?? null]),
        );
        await this.TheoDoiMuonSach.updateOne(
          { _id: slip._id, TrangThai: fields.TrangThai },
          { $set: old },
        );
        throw error;
      }
    }
    return result;
  }

  // Kiểm tra lại điều kiện và đánh giá độc giả trước khi duyệt mượn 14 ngày.
  async approveBorrow(id, msnv, acknowledgedNote) {
    return serializeWrite(async () => {
      const slip = await this.getSlip(id);
      if (slip.TrangThai !== "ChoDuyet")
        throw new ApiError(400, "Chỉ duyệt phiếu Chờ duyệt");
      const reader = await this.checkReader(slip.MaDocGia);
      // Kiểm tra nội dung đánh giá đã được nhân viên xác nhận còn khớp với dữ liệu hiện tại.
      if (
        reader.KemTinCay === true &&
        (typeof acknowledgedNote !== "string" ||
          acknowledgedNote !== (reader.GhiChuTinCay || ""))
      ) {
        throw new ApiError(
          409,
          "Đánh giá độc giả cần được xác nhận lại. Vui lòng tải lại và duyệt sau khi xem cảnh báo.",
        );
      }
      if (!(await this.Sach.findOne({ MaSach: slip.MaSach, TrangThai: true })))
        throw new ApiError(
          400,
          "Sách đã ngừng phục vụ, vui lòng từ chối phiếu.",
        );
      const now = new Date();
      return this.transition(slip, {
        TrangThai: "DangMuon",
        NgayMuon: now,
        NgayTra: new Date(now.getTime() + 14 * 86400000),
        MSNV: msnv,
      });
    });
  }

  // Từ chối phiếu chờ duyệt và hoàn số lượng sách đã giữ chỗ.
  async rejectBorrow(id, msnv) {
    return serializeWrite(async () => {
      const slip = await this.getSlip(id);
      if (slip.TrangThai !== "ChoDuyet")
        throw new ApiError(400, "Chỉ từ chối phiếu Chờ duyệt");
      return this.transition(
        slip,
        { TrangThai: "TuChoi", MSNV: msnv, NgayKetThuc: new Date() },
        true,
      );
    });
  }

  // Từ chối toàn bộ phiếu chờ duyệt và hoàn kho; gọi khi thao tác khóa tài khoản đã giữ write-lock.
  async rejectPendingForReader(maDocGia, msnv) {
    const slips = await this.TheoDoiMuonSach.find({
      MaDocGia: maDocGia,
      TrangThai: "ChoDuyet",
    }).toArray();
    let count = 0;
    for (const slip of slips) {
      await this.transition(
        slip,
        { TrangThai: "TuChoi", MSNV: msnv, NgayKetThuc: new Date() },
        true,
      );
      count++;
    }
    return count;
  }

  // Ghi nhận trả sách bình thường và hoàn một quyển về kho.
  async returnBook(id, msnv) {
    return serializeWrite(async () => {
      const slip = await this.getSlip(id);
      if (slip.TrangThai !== "DangMuon")
        throw new ApiError(400, "Chỉ nhận trả phiếu Đang mượn");
      return this.transition(
        slip,
        { TrangThai: "DaTra", MSNV: msnv, NgayKetThuc: new Date() },
        true,
      );
    });
  }

  // Kết thúc phiếu do làm hỏng hoặc mất sách, ghi nhận phí và không hoàn kho.
  async resolveViolation(id, msnv, type, ghiChu) {
    return serializeWrite(async () => {
      if (!["LamHong", "LamMat"].includes(type))
        throw new ApiError(400, "Loại vi phạm không hợp lệ");
      const slip = await this.getSlip(id);
      if (slip.TrangThai !== "DangMuon")
        throw new ApiError(400, "Chỉ xử lý vi phạm phiếu Đang mượn");
      const price = Number(slip.GiaBiaLucMuon);
      if (!Number.isSafeInteger(price) || price < 0)
        throw new ApiError(400, "Giá bìa lúc mượn không hợp lệ");
      // Mức bồi thường: hỏng sách 100%, mất sách 120% giá bìa lúc đăng ký.
      const fine = Math.round(price * (type === "LamMat" ? 1.2 : 1));
      return this.transition(slip, {
        TrangThai: type,
        MSNV: msnv,
        NgayKetThuc: new Date(),
        TienPhat: fine,
        DaThanhToan: fine === 0,
        GhiChuXuLy:
          typeof ghiChu === "string" ? ghiChu.trim().slice(0, 500) : "",
      });
    });
  }

  // Truy vấn phiếu mượn kèm thông tin sách, độc giả và nhân viên.
  async findAll(filter = {}, includeTrust = true) {
    return await this.TheoDoiMuonSach.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: "Sach",
          localField: "MaSach",
          foreignField: "MaSach",
          as: "ThongTinSach",
        },
      },
      { $unwind: { path: "$ThongTinSach", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "DocGia",
          localField: "MaDocGia",
          foreignField: "MaDocGia",
          as: "ThongTinDocGia",
        },
      },
      {
        $unwind: { path: "$ThongTinDocGia", preserveNullAndEmptyArrays: true },
      },
      {
        $lookup: {
          from: "NhanVien",
          localField: "MSNV",
          foreignField: "MSNV",
          as: "ThongTinNhanVien",
        },
      },
      {
        $unwind: {
          path: "$ThongTinNhanVien",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        // Loại bỏ mật khẩu và ẩn thông tin đánh giá nội bộ khi truy vấn từ phía độc giả.
        $project: {
          "ThongTinDocGia.Password": 0,
          ...(!includeTrust
            ? {
                "ThongTinDocGia.KemTinCay": 0,
                "ThongTinDocGia.GhiChuTinCay": 0,
              }
            : {}),
          "ThongTinNhanVien.Password": 0,
        },
      },
      { $sort: { NgayDangKy: -1, _id: -1 } },
    ]).toArray();
  }

  // Tính kết quả mượn và thống kê vi phạm từ lịch sử của độc giả.
  async readerHistory(maDocGia) {
    const history = await this.findAll({ MaDocGia: maDocGia });
    const today = calendarDay(new Date());
    // Bộ đếm được tổng hợp từ lịch sử, không lưu thành trường riêng trong MongoDB.
    const ThongKe = {
      TongPhieu: history.length,
      TraDungHan: 0,
      TraTre: 0,
      DangQuaHan: 0,
      LamHong: 0,
      LamMat: 0,
    };
    const LichSu = history.map((item) => {
      const due = calendarDay(item.NgayTra);
      const end = calendarDay(item.NgayKetThuc);
      // Kết quả hiển thị bổ sung thông tin trả đúng hạn, trả trễ và đang quá hạn.
      let KetQua = item.TrangThai;
      let SoNgayTre = 0;
      if (item.TrangThai === "DaTra" && due !== null && end !== null) {
        SoNgayTre = Math.max(0, end - due);
        KetQua = SoNgayTre > 0 ? "TraTre" : "TraDungHan";
      } else if (item.TrangThai === "DangMuon" && due !== null && today > due) {
        SoNgayTre = today - due;
        KetQua = "DangQuaHan";
      }
      if (Object.hasOwn(ThongKe, KetQua)) ThongKe[KetQua]++;
      return { ...item, KetQua, SoNgayTre };
    });
    return { LichSu, ThongKe };
  }

  // Cho phép độc giả hủy phiếu chờ duyệt thuộc tài khoản của mình.
  async cancelBorrowByReader(id, maDocGia) {
    return serializeWrite(async () => {
      const slip = await this.getSlip(id, maDocGia);
      if (slip.TrangThai !== "ChoDuyet")
        throw new ApiError(400, "Chỉ hủy được phiếu Chờ duyệt");
      return this.transition(
        slip,
        { TrangThai: "DaHuy", NgayKetThuc: new Date() },
        true,
      );
    });
  }

  // Gia hạn thêm 7 ngày cho phiếu đang mượn, chưa quá hạn và chưa gia hạn.
  async extendBorrowByReader(id, maDocGia) {
    return serializeWrite(async () => {
      const slip = await this.getSlip(id, maDocGia);
      if (slip.TrangThai !== "DangMuon" || slip.DaGiaHan)
        throw new ApiError(400, "Chỉ gia hạn một lần khi đang mượn");
      // So sánh ngày hiện tại và hạn trả theo múi giờ Việt Nam.
      const day = (d) =>
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Ho_Chi_Minh",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(d);
      if (!slip.NgayTra || day(new Date()) > day(new Date(slip.NgayTra)))
        throw new ApiError(400, "Sách đã quá hạn, không thể gia hạn!");
      return this.transition(
        slip,
        {
          NgayTra: new Date(new Date(slip.NgayTra).getTime() + 7 * 86400000),
          DaGiaHan: true,
        },
        false,
        { DaGiaHan: { $ne: true } },
      );
    });
  }
}
module.exports = TheoDoiMuonSachService;
