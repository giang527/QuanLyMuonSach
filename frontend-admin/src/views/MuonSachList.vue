<template>
  <div class="card shadow-sm">
    <div
      class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center py-3 gap-2"
    >
      <h5 class="mb-0 fw-bold">QUẢN LÝ MƯỢN / TRẢ SÁCH</h5>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <!-- Ô tìm kiếm theo Tên/SĐT/Mã độc giả hoặc Mã/Tên sách -->
        <div class="input-group input-group-sm" style="width: 280px">
          <span class="input-group-text bg-white text-muted">
            <i class="fas fa-search"></i>
          </span>
          <input
            type="text"
            class="form-control"
            v-model="searchQuery"
            placeholder="Tên/SĐT độc giả, mã/tên sách..."
          />
          <button
            v-if="searchQuery"
            class="btn btn-outline-secondary"
            type="button"
            @click="searchQuery = ''"
            title="Xóa từ khóa"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>

        <!-- Nút bấm lọc nhanh các phiếu đang Quá hạn -->
        <button
          v-if="overdueCount > 0"
          type="button"
          class="btn btn-sm fw-semibold"
          :class="
            filterStatus === 'QuaHan' ? 'btn-danger' : 'btn-outline-danger'
          "
          @click="filterStatus = filterStatus === 'QuaHan' ? '' : 'QuaHan'"
        >
          Quá hạn ({{ overdueCount }})
        </button>

        <!-- Lọc theo trạng thái -->
        <select
          class="form-select form-select-sm"
          style="width: auto"
          v-model="filterStatus"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ChoDuyet">Chờ duyệt</option>
          <option value="DangMuon">Đang mượn</option>
          <option value="QuaHan">Đang quá hạn ({{ overdueCount }})</option>
          <option value="DaTra">Đã trả</option>
          <option value="TuChoi">Đã từ chối</option>
          <option value="DaHuy">Đã hủy</option>
          <option value="LamHong">Làm hỏng sách</option>
          <option value="LamMat">Làm mất sách</option>
        </select>

        <button
          class="btn btn-sm btn-outline-dark"
          @click="fetchData"
          title="Làm mới"
        >
          <i class="fas fa-sync"></i>
        </button>
      </div>
    </div>

    <div class="card-body table-responsive">
      <table class="table table-bordered table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th>Phiếu / Độc giả</th>
            <th>Sách mượn</th>
            <th class="text-center">Ngày đăng ký</th>
            <th class="text-center">Hạn trả</th>
            <th class="text-center">NV xử lý</th>
            <th class="text-center">Trạng thái</th>
            <th class="text-center">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in filteredList"
            :key="item._id"
            :class="{ 'table-danger': isOverdue(item) }"
          >
            <td>
              <div class="small fw-bold text-muted">
                {{ item.MaPhieuMuon || item._id }}
              </div>
              <router-link
                :to="{ name: 'docgia.history', params: { maDocGia: item.MaDocGia } }"
                target="_blank" rel="noopener noreferrer" class="fw-bold text-dark"
                title="Xem lịch sử độc giả (tab mới)"
              >{{ item.ThongTinDocGia?.HoLot }} {{ item.ThongTinDocGia?.Ten }}</router-link>
              <div class="small">
                {{ item.MaDocGia }} - {{ item.ThongTinDocGia?.Dienthoai }}
              </div>
              <span v-if="item.ThongTinDocGia?.KemTinCay === true" class="badge bg-warning text-dark mt-1">
                <i class="fas fa-exclamation-triangle me-1"></i>Kém tin cậy
              </span>
            </td>
            <td>
              <strong>{{ item.ThongTinSach?.TenSach }}</strong>
              <div class="small">Mã: {{ item.MaSach }}</div>
            </td>
            <td class="text-center">
              {{ formatDate(item.NgayDangKy || item.NgayMuon) }}
            </td>
            <td class="text-center">
              <div v-if="item.NgayTra">
                <span :class="{ 'text-danger fw-bold': isOverdue(item) }">
                  {{ formatDate(item.NgayTra) }}
                </span>
                <div
                  v-if="item.DaGiaHan"
                  class="small text-success fw-semibold"
                >
                  (Đã gia hạn)
                </div>
              </div>
              <span v-else>---</span>
            </td>
            <td class="text-center">
              {{
                item.ThongTinNhanVien
                  ? `${item.ThongTinNhanVien.HoTenNV} (${item.MSNV})`
                  : "---"
              }}
            </td>
            <td class="text-center">
              <span
                v-if="item.TrangThai === 'ChoDuyet'"
                class="badge bg-warning text-dark"
                >Chờ duyệt</span
              >
              <template v-else-if="item.TrangThai === 'DangMuon'">
                <span class="badge bg-primary">Đang mượn</span>
                <div v-if="isOverdue(item)" class="mt-1">
                  <span class="badge bg-danger">
                    Quá hạn {{ getOverdueDays(item) }} ngày
                  </span>
                </div>
              </template>
              <span
                v-else-if="item.TrangThai === 'DaTra'"
                class="badge bg-success"
                >Đã trả</span
              >
              <span v-else-if="item.TrangThai === 'DaHuy'" class="badge bg-dark"
                >Đã hủy</span
              >
              <template
                v-else-if="['LamHong', 'LamMat'].includes(item.TrangThai)"
              >
                <span class="badge bg-danger">{{
                  item.TrangThai === "LamHong"
                    ? "Làm hỏng sách"
                    : "Làm mất sách"
                }}</span>
                <div class="small mt-1">
                  {{ money(item.TienPhat) }} ·
                  {{ item.DaThanhToan ? "Đã thanh toán" : "Chưa thanh toán" }}
                </div>
                <div class="small text-muted" v-if="item.GhiChuXuLy">
                  {{ item.GhiChuXuLy }}
                </div>
              </template>
              <span v-else class="badge bg-secondary">Từ chối</span>
            </td>
            <td class="text-center">
              <div
                v-if="item.TrangThai === 'ChoDuyet'"
                class="btn-group btn-group-sm"
              >
                <button
                  class="btn btn-success"
                  :disabled="approving"
                  @click="handleApprove(item)"
                >
                  <i class="fas fa-check me-1"></i>Duyệt
                </button>
                <button class="btn btn-danger" @click="handleReject(item._id)">
                  <i class="fas fa-times me-1"></i>Từ chối
                </button>
              </div>
              <div
                v-else-if="item.TrangThai === 'DangMuon'"
                class="d-flex flex-wrap gap-1 justify-content-center"
              >
                <button
                  class="btn btn-sm btn-success"
                  @click="handleReturn(item._id)"
                >
                  Đã trả
                </button>
                <button
                  class="btn btn-sm btn-outline-danger"
                  @click="handleViolation(item, 'LamHong')"
                >
                  Hỏng
                </button>
                <button
                  class="btn btn-sm btn-danger"
                  @click="handleViolation(item, 'LamMat')"
                >
                  Mất
                </button>
              </div>
              <span v-else class="text-muted small">Đã hoàn tất</span>
            </td>
          </tr>
          <tr v-if="filteredList.length === 0">
            <td colspan="7" class="text-center text-muted py-4">
              Không tìm thấy phiếu mượn nào phù hợp.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import Swal from "sweetalert2";
import AdminService from "../services/admin.service";
import { showAlert, showConfirm, showToast } from "../utils/swal.util";

export default {
  name: "MuonSachList",
  data() {
    return {
      list: [],
      filterStatus: "",
      searchQuery: "",
      // Ngăn gửi nhiều yêu cầu duyệt đồng thời.
      approving: false,
    };
  },
  computed: {
    // Đếm số phiếu đang mượn đã quá hạn.
    overdueCount() {
      return this.list.filter((item) => this.isOverdue(item)).length;
    },
    // Lọc phiếu mượn theo trạng thái và từ khóa.
    filteredList() {
      const q = this.searchQuery.trim().toLowerCase();

      return this.list.filter((item) => {
        // Lọc theo trạng thái hoặc tình trạng quá hạn được tính từ hạn trả.
        let matchStatus = true;
        if (this.filterStatus === "QuaHan") {
          matchStatus = this.isOverdue(item);
        } else if (this.filterStatus) {
          matchStatus = item.TrangThai === this.filterStatus;
        }

        // Kết hợp điều kiện trạng thái với từ khóa tìm kiếm.
        if (!q) return matchStatus;

        const fullName =
          `${item.ThongTinDocGia?.HoLot || ""} ${item.ThongTinDocGia?.Ten || ""}`
            .trim()
            .toLowerCase();
        const phone = (item.ThongTinDocGia?.Dienthoai || "").toLowerCase();
        const maDocGia = (item.MaDocGia || "").toLowerCase();
        const maSach = (item.MaSach || "").toLowerCase();
        const tenSach = (item.ThongTinSach?.TenSach || "").toLowerCase();

        const matchSearch =
          fullName.includes(q) ||
          phone.includes(q) ||
          maDocGia.includes(q) ||
          maSach.includes(q) ||
          tenSach.includes(q) ||
          (item.MaPhieuMuon || "").toLowerCase().includes(q);

        return matchStatus && matchSearch;
      });
    },
  },
  // Tải dữ liệu khi mở trang và cập nhật lại khi người dùng quay về tab.
  mounted() {
    this.fetchData();
    window.addEventListener("focus", this.fetchData);
  },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() { window.removeEventListener("focus", this.fetchData); },
  methods: {
    // Định dạng số tiền theo đơn vị đồng.
    money(n) {
      return Number(n || 0).toLocaleString("vi-VN") + " đ";
    },
    // Hiển thị mức phí dự kiến, lấy ghi chú và gửi yêu cầu xử lý vi phạm.
    async handleViolation(item, type) {
      const name = type === "LamHong" ? "làm hỏng" : "làm mất";
      // Tính phí dự kiến để hiển thị trong hộp thoại xác nhận.
      const amount = Math.round(
        Number(item.GiaBiaLucMuon || 0) * (type === "LamMat" ? 1.2 : 1),
      );
      const result = await Swal.fire({
        title: `Xác nhận ${name} sách?`,
        text: `Phí bồi thường: ${this.money(amount)}. Không hoàn sách vào kho. Phiếu sẽ được khóa.`,
        input: "textarea",
        inputPlaceholder: "Ghi chú (không bắt buộc)",
        showCancelButton: true,
        confirmButtonText: "Xác nhận",
        cancelButtonText: "Hủy",
        confirmButtonColor: "#212529",
      });
      if (!result.isConfirmed) return;
      try {
        await AdminService.resolveViolation(item._id, type, result.value || "");
        showToast("Đã ghi nhận vi phạm và tiền phạt.");
      } catch (error) {
        await showAlert(
          "Lỗi!",
          error.response?.data?.message || "Không thể xử lý vi phạm",
          "error",
        );
      } finally {
        this.fetchData();
      }
    },
    // Tải danh sách phiếu mượn từ API.
    async fetchData() {
      try {
        this.list = await AdminService.getAllMuonSach();
      } catch (error) {
        showAlert(
          "Lỗi!",
          error.response?.data?.message || "Lỗi tải danh sách mượn sách",
          "error",
        );
      }
    },
    // Định dạng ngày để hiển thị.
    formatDate(dateStr) {
      if (!dateStr) return "";
      return new Date(dateStr).toLocaleDateString("vi-VN");
    },
    // Tính số ngày quá hạn theo ngày lịch Việt Nam, không tính theo giờ.
    getOverdueDays(item) {
      if (item.TrangThai !== "DangMuon" || !item.NgayTra) return 0;
      const day = (value) =>
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Ho_Chi_Minh",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date(value));
      const today = new Date(day(new Date()) + "T00:00:00Z");
      const dueDate = new Date(day(item.NgayTra) + "T00:00:00Z");

      const diffTime = today - dueDate;
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 0;
    },
    // Xác định phiếu đang mượn đã quá hạn.
    isOverdue(item) {
      return this.getOverdueDays(item) > 0;
    },
    // Lấy đánh giá mới nhất, yêu cầu xác nhận cảnh báo khi cần rồi duyệt phiếu.
    async handleApprove(item) {
      if (this.approving) return;
      this.approving = true;
      try {
        const { DocGia, ThongKe } = await AdminService.getDocGiaHistory(item.MaDocGia);
        // Lưu nội dung đánh giá đã xác nhận để backend đối chiếu trước khi duyệt.
        let acknowledgedNote;
        if (DocGia.KemTinCay === true) {
          const result = await Swal.fire({
            icon: "warning", title: "Độc giả kém tin cậy",
            text: `Trả trễ: ${ThongKe.TraTre} | Đang quá hạn: ${ThongKe.DangQuaHan} | Làm hỏng: ${ThongKe.LamHong} | Làm mất: ${ThongKe.LamMat}. Lý do: ${DocGia.GhiChuTinCay || "—"}. Bạn vẫn muốn duyệt?`,
            showCancelButton: true, confirmButtonText: "Vẫn duyệt", cancelButtonText: "Hủy", confirmButtonColor: "#198754",
          });
          if (!result.isConfirmed) return;
          acknowledgedNote = DocGia.GhiChuTinCay || "";
        }
        await AdminService.approveMuonSach(item._id, acknowledgedNote);
        showToast("Đã duyệt phiếu mượn sách.");
      } catch (error) {
        await showAlert("Lỗi!", error.response?.data?.message || "Lỗi khi duyệt phiếu", "error");
      } finally {
        this.approving = false;
        this.fetchData();
      }
    },
    // Xác nhận và gửi yêu cầu từ chối phiếu mượn.
    async handleReject(id) {
      const confirmed = await showConfirm(
        "Từ chối phiếu mượn?",
        "Bạn có chắc muốn từ chối phiếu mượn này?",
      );
      if (!confirmed) return;

      try {
        await AdminService.rejectMuonSach(id);
        showToast("Đã từ chối phiếu mượn sách.");
        this.fetchData();
      } catch (error) {
        showAlert(
          "Lỗi!",
          error.response?.data?.message || "Lỗi khi từ chối phiếu",
          "error",
        );
      }
    },
    // Xác nhận và ghi nhận việc trả sách.
    async handleReturn(id) {
      const confirmed = await showConfirm(
        "Xác nhận trả sách?",
        "Xác nhận độc giả đã trả cuốn sách này?",
      );
      if (!confirmed) return;

      try {
        await AdminService.returnMuonSach(id);
        showToast("Đã ghi nhận trả sách.");
        this.fetchData();
      } catch (error) {
        showAlert(
          "Lỗi!",
          error.response?.data?.message || "Lỗi khi xác nhận trả sách",
          "error",
        );
      }
    },
  },
};
</script>
