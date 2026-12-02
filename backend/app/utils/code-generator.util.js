/**
 * Hàm tự động tăng số thứ tự và định dạng thành chuỗi mã (VD: DG001, S001)
 * @param {Object} client
 * @param {String} sequenceName - Tên bộ đếm của collection
 * @param {String} prefix - Tiền tố mã (VD: 'DG', 'S', 'NXB', 'NV')
 * @param {Number} padLength - Độ dài phần số (mặc định 3 chữ số)
 */
async function generateNextCode(client, sequenceName, prefix, padLength = 3) {
  const counters = client.db().collection("counters");

  // Tăng bộ đếm bằng thao tác cập nhật nguyên tử; tạo bộ đếm nếu chưa tồn tại.
  const result = await counters.findOneAndUpdate(
    { _id: sequenceName },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  );

  // Đọc giá trị bộ đếm từ cấu trúc kết quả MongoDB.
  const seqNumber = result.seq || (result.value && result.value.seq);
  return `${prefix}${String(seqNumber).padStart(padLength, "0")}`;
}

module.exports = generateNextCode;
