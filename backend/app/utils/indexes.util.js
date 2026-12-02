// Khởi tạo chỉ mục duy nhất cho mã nghiệp vụ và chỉ mục phục vụ truy vấn.
module.exports = async function ensureIndexes(client) {
  const db = client.db();
  // Ánh xạ collection sang trường mã nghiệp vụ cần duy nhất.
  const codes = {
    Sach: "MaSach",
    DocGia: "MaDocGia",
    NhanVien: "MSNV",
    DanhMuc: "MaDM",
    NhaXuatBan: "MaNXB",
    TheoDoiMuonSach: "MaPhieuMuon",
    ThanhToan: "MaThanhToan",
  };
  for (const [collection, field] of Object.entries(codes)) {
    const options = { unique: true };

    // Chỉ áp dụng ràng buộc duy nhất cho mã chuỗi ở các collection có dữ liệu cũ.
    if (collection === "TheoDoiMuonSach" || collection === "ThanhToan") {
      options.partialFilterExpression = {
        [field]: { $type: "string" },
      };
    }

    await db.collection(collection).createIndex({ [field]: 1 }, options);
  }
  await db
    .collection("TheoDoiMuonSach")
    .createIndex({ MaDocGia: 1, TrangThai: 1 });
  await db
    .collection("TheoDoiMuonSach")
    .createIndex({ MaDocGia: 1, DaThanhToan: 1, TienPhat: 1 });
  await db.collection("ThanhToan").createIndex({ MaDocGia: 1, NgayTao: -1 });
  // Chỉ mục duy nhất có điều kiện giới hạn mỗi độc giả một giao dịch đang hoạt động.
  await db
    .collection("ThanhToan")
    .createIndex(
      { MaDocGia: 1 },
      {
        name: "one_active_payment_per_reader",
        unique: true,
        partialFilterExpression: {
          TrangThai: { $in: ["ChoThanhToan", "ChoXacNhan"] },
        },
      },
    );
};
