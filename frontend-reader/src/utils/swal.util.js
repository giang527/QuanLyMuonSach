import Swal from "sweetalert2";
import { redirectingToLogin } from "../services/api.service";

// Hiển thị hộp thoại thông báo.
export const showAlert = (title, text, icon = "info") => {
  // Bỏ qua hộp thoại lỗi khi phiên bị khóa và ứng dụng đang chuyển trang.
  if (redirectingToLogin) return;

  return Swal.fire({
    icon,
    title,
    text,
    confirmButtonText: "Đóng",
    confirmButtonColor: "#6c757d",
  });
};

// Hiển thị hộp thoại xác nhận và trả về kết quả lựa chọn.
export const showConfirm = async (title, text, confirmText = "Đồng ý") => {
  const result = await Swal.fire({
    icon: "question",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Hủy bỏ",
    confirmButtonColor: "#189542",
    cancelButtonColor: "#6c757d",
  });
  return result.isConfirmed;
};

// Hiển thị thông báo ngắn không chặn thao tác.
export const showToast = (title, icon = "success") => {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
  });
};
