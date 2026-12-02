import createApiClient from "./api.service";

class AdminService {
  // Khởi tạo Axios client cho nhóm API tương ứng.
  constructor(baseUrl = "/api/admin") {
    this.api = createApiClient(baseUrl);
  }

  // Xác thực
  async login(credentials) {
    return (await this.api.post("/login", credentials)).data;
  }

  // Nhà xuất bản
  async getAllNXB() {
    return (await this.api.get("/nhaxuatban")).data;
  }
  async getNXB(maNXB) {
    return (await this.api.get(`/nhaxuatban/${maNXB}`)).data;
  }
  async createNXB(data) {
    return (await this.api.post("/nhaxuatban", data)).data;
  }
  async updateNXB(maNXB, data) {
    return (await this.api.put(`/nhaxuatban/${maNXB}`, data)).data;
  }
  async deleteNXB(maNXB) {
    return (await this.api.delete(`/nhaxuatban/${maNXB}`)).data;
  }

  // Sách
  async getAllSach() {
    return (await this.api.get("/sach")).data;
  }
  async getSach(maSach) {
    return (await this.api.get(`/sach/${maSach}`)).data;
  }
  async createSach(data) {
    return (await this.api.post("/sach", data)).data;
  }
  async updateSach(maSach, data) {
    return (await this.api.put(`/sach/${maSach}`, data)).data;
  }
  async toggleSachStatus(maSach) {
    return (await this.api.patch(`/sach/${maSach}/status`)).data;
  }

  // Độc giả
  async getAllDocGia() {
    return (await this.api.get("/docgia")).data;
  }
  // Khóa hoặc mở khóa tài khoản độc giả.
  async toggleDocGiaStatus(maDocGia, TrangThai) {
    return (await this.api.patch(`/docgia/${maDocGia}/status`, { TrangThai }))
      .data;
  }
  async getDocGiaHistory(maDocGia) {
    return (
      await this.api.get(`/docgia/${encodeURIComponent(maDocGia)}/lich-su`)
    ).data;
  }
  // Cập nhật đánh giá độ tin cậy và lý do đánh giá.
  async updateDocGiaTrust(maDocGia, KemTinCay, GhiChuTinCay = "") {
    return (
      await this.api.patch(`/docgia/${encodeURIComponent(maDocGia)}/tin-cay`, {
        KemTinCay,
        GhiChuTinCay,
      })
    ).data;
  }

  // Nhân viên (Chỉ Quản lý)
  async getAllNhanVien() {
    return (await this.api.get("/nhanvien")).data;
  }
  async createNhanVien(data) {
    return (await this.api.post("/nhanvien", data)).data;
  }
  async toggleNhanVienStatus(msnv) {
    return (await this.api.patch(`/nhanvien/${msnv}/status`)).data;
  }

  // Theo dõi mượn trả sách
  async getAllMuonSach() {
    return (await this.api.get("/muon-sach")).data;
  }
  // Duyệt phiếu mượn kèm nội dung đánh giá đã xác nhận nếu có.
  async approveMuonSach(id, XacNhanGhiChuTinCay) {
    return (
      await this.api.patch(`/muon-sach/${id}/duyet`, { XacNhanGhiChuTinCay })
    ).data;
  }
  async rejectMuonSach(id) {
    return (await this.api.patch(`/muon-sach/${id}/tu-choi`)).data;
  }
  async returnMuonSach(id) {
    return (await this.api.patch(`/muon-sach/${id}/tra-sach`)).data;
  }

  // Gửi yêu cầu xử lý làm hỏng hoặc mất sách cùng ghi chú.
  async resolveViolation(id, type, GhiChuXuLy = "") {
    return (
      await this.api.patch(
        `/muon-sach/${id}/${type === "LamHong" ? "lam-hong" : "lam-mat"}`,
        { GhiChuXuLy },
      )
    ).data;
  }
  // Tra cứu khoản nợ và quản lý các giao dịch thanh toán.
  async getDebtors() {
    return (await this.api.get("/tien-phat")).data;
  }
  async getPayments() {
    return (await this.api.get("/thanh-toan")).data;
  }
  // Ghi nhận thanh toán tiền mặt theo tổng tiền đã đối chiếu.
  async cashPayment(MaDocGia, TongTien) {
    return (await this.api.post("/thanh-toan/tien-mat", { MaDocGia, TongTien }))
      .data;
  }
  async confirmPayment(id) {
    return (await this.api.patch(`/thanh-toan/${id}/xac-nhan`)).data;
  }
  async rejectPayment(id, LyDoTuChoi) {
    return (await this.api.patch(`/thanh-toan/${id}/tu-choi`, { LyDoTuChoi }))
      .data;
  }

  // Quản lý Danh mục sách
  async getAllDanhMuc() {
    return (await this.api.get("/danhmuc")).data;
  }
  async createDanhMuc(data) {
    return (await this.api.post("/danhmuc", data)).data;
  }
  async updateDanhMuc(maDM, data) {
    return (await this.api.put(`/danhmuc/${maDM}`, data)).data;
  }
  async deleteDanhMuc(maDM) {
    return (await this.api.delete(`/danhmuc/${maDM}`)).data;
  }
}

export default new AdminService();
