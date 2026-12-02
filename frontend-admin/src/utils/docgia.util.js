import Swal from "sweetalert2";
import AdminService from "../services/admin.service";
import { showConfirm, showToast } from "./swal.util";

// Xác nhận thay đổi độ tin cậy, bắt buộc lý do khi đánh dấu kém tin cậy.
export async function changeTrust(reader) {
  // Đảo trạng thái đánh giá hiện tại.
  const poor = reader.KemTinCay !== true;
  let reason = "";
  if (poor) {
    const result = await Swal.fire({
      icon: "warning",
      title: "Đánh dấu độc giả kém tin cậy?",
      text: "Độc giả vẫn được đăng ký mượn sách. Nhân viên sẽ nhận cảnh báo khi duyệt.",
      input: "textarea",
      inputPlaceholder: "Nhập lý do đánh giá...",
      inputAttributes: { maxlength: 500 },
      showCancelButton: true,
      confirmButtonText: "Xác nhận",
      cancelButtonText: "Hủy",
      confirmButtonColor: "#212529",
      inputValidator: (value) =>
        !value?.trim() ? "Vui lòng nhập lý do đánh giá" : undefined,
    });
    if (!result.isConfirmed) return false;
    reason = result.value.trim();
  } else if (
    !(await showConfirm(
      "Bỏ đánh dấu kém tin cậy?",
      "Độc giả sẽ trở về mức độ tin cậy bình thường.",
    ))
  )
    return false;
  await AdminService.updateDocGiaTrust(reader.MaDocGia, poor, reason);
  showToast(poor ? "Đã đánh dấu kém tin cậy." : "Đã bỏ đánh dấu kém tin cậy.");
  return true;
}

// Xác nhận khóa hoặc mở khóa tài khoản và thông báo số phiếu đã từ chối.
export async function changeAccountStatus(reader) {
  // Xác định thao tác mở khóa dựa trên trạng thái tài khoản.
  const activate = reader.TrangThai === false;
  if (
    !(await showConfirm(
      activate ? "Mở khóa tài khoản?" : "Khóa tài khoản?",
      activate
        ? "Độc giả có thể đăng nhập trở lại. Mức độ tin cậy không thay đổi."
        : "Tất cả phiếu chờ duyệt sẽ bị từ chối và sách được hoàn về kho. Các phiếu đang mượn vẫn giữ nguyên.",
    ))
  )
    return false;
  const result = await AdminService.toggleDocGiaStatus(
    reader.MaDocGia,
    activate,
  );
  showToast(
    activate
      ? "Đã mở khóa tài khoản."
      : `Đã khóa tài khoản, từ chối ${result.SoPhieuTuChoi || 0} phiếu.`,
  );
  return true;
}
