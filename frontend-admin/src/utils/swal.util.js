import Swal from "sweetalert2";

// Hiển thị hộp thoại thông báo.
export const showAlert = (title, text, icon = "info") => {
  return Swal.fire({
    icon, // 'success' | 'error' | 'warning' | 'info'
    title,
    text,
    confirmButtonText: "Đóng",
    confirmButtonColor: "#6c757d",
  });
};

// Hiển thị hộp thoại xác nhận và trả về kết quả lựa chọn.
export const showConfirm = async (title, text) => {
  const result = await Swal.fire({
    icon: "question",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: "Đồng ý",
    cancelButtonText: "Hủy bỏ",
    confirmButtonColor: "#dc3545",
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
