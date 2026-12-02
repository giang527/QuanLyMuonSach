import axios from "axios";

// Khởi tạo Axios client cho nhóm API tương ứng.
const createApiClient = (baseURL) => {
  const instance = axios.create({
    baseURL,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  // Đính kèm JWT Token từ localStorage vào Header
  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem("admin_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return instance;
};

export default createApiClient;
