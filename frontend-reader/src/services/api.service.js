import axios from "axios";
// Cờ đánh dấu ứng dụng đang điều hướng về đăng nhập để ngăn thông báo lỗi trùng.
export let redirectingToLogin = false;

// Khởi tạo Axios client cho nhóm API tương ứng.
const createApiClient = (baseURL) => {
  const instance = axios.create({
    baseURL,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  // Đính kèm JWT độc giả vào các request.
  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem("reader_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  // Xử lý tập trung lỗi tài khoản độc giả bị khóa.
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error.response?.status;
      const message = error.response?.data?.message;
      const token = localStorage.getItem("reader_token");

      // Chỉ xử lý lỗi khóa tài khoản nếu phản hồi thuộc token đang sử dụng.
      if (
        status === 403 &&
        message === "Tài khoản độc giả đã bị khóa hoặc không tồn tại" &&
        token &&
        error.config?.headers?.Authorization === `Bearer ${token}`
      ) {
        redirectingToLogin = true;
        localStorage.removeItem("reader_token");
        localStorage.removeItem("reader_user");

        window.location.replace("/login?locked=1");
      }

      return Promise.reject(error);
    },
  );

  return instance;
};

export default createApiClient;