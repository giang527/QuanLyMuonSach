import createApiClient from "./api.service";

class ReaderService {
  // Khởi tạo Axios client cho nhóm API tương ứng.
  constructor(baseUrl = "/api/reader") {
    this.api = createApiClient(baseUrl);
  }

  // Đăng ký và xác thực tài khoản độc giả.
  async register(data) {
    return (await this.api.post("/register", data)).data;
  }

  async login(credentials) {
    return (await this.api.post("/login", credentials)).data;
  }

  // Tra cứu sách đang phục vụ.
  async getAvailableBooks() {
    return (await this.api.get("/sach")).data;
  }

  // Lấy chi tiết đầu sách đang phục vụ.
  async getBookDetail(maSach) { return (await this.api.get(`/sach/${encodeURIComponent(maSach)}`)).data; }
  // Tra cứu tiền phạt và lịch sử giao dịch.
  async getFines() { return (await this.api.get("/tien-phat")).data; }
  async getPayments() { return (await this.api.get("/thanh-toan")).data; }
  // Tạo giao dịch chuyển khoản cho độc giả.
  async createPayment() { return (await this.api.post("/thanh-toan")).data; }
  // Gửi yêu cầu xác nhận đã chuyển khoản.
  async submitPayment(id) { return (await this.api.patch(`/thanh-toan/${id}/gui-xac-nhan`)).data; }
  // Hủy giao dịch chuyển khoản chưa gửi xác nhận.
  async cancelPayment(id) { return (await this.api.patch(`/thanh-toan/${id}/huy`)).data; }
  // Gửi yêu cầu mượn, tra cứu lịch sử, hủy và gia hạn phiếu mượn.
  async borrowBook(MaSach) {
    return (await this.api.post("/muon-sach", { MaSach })).data;
  }

  async getMyBorrowHistory() {
    return (await this.api.get("/lich-su-muon")).data;
  }

  async cancelBorrow(id) {
    return (await this.api.delete(`/muon-sach/${id}`)).data;
  }

  async extendBorrow(id) {
    return (await this.api.put(`/muon-sach/${id}/gia-han`)).data;
  }
  
  // Hồ sơ cá nhân & Đổi mật khẩu
  async getProfile() {
    return (await this.api.get("/profile")).data;
  }

  async updateProfile(data) {
    return (await this.api.put("/profile", data)).data;
  }

  async changePassword(data) {
    return (await this.api.put("/change-password", data)).data;
  }

  // Sách yêu thích
  async getFavorites() {
    return (await this.api.get("/yeu-thich")).data;
  }

  async toggleFavorite(maSach) {
    return (await this.api.post(`/yeu-thich/${maSach}`)).data;
  }
}

export default new ReaderService();