// Hàng đợi Promise tuần tự hóa nghiệp vụ ghi trong một tiến trình Node.js; không thay thế transaction đa tiến trình.
let tail = Promise.resolve();
module.exports = function serializeWrite(work) {
  // Xếp thao tác ghi mới sau thao tác trước đó.
  const result = tail.then(work);
  // Giữ hàng đợi hoạt động ngay cả khi một thao tác bị lỗi.
  tail = result.catch(() => {});
  return result;
};
