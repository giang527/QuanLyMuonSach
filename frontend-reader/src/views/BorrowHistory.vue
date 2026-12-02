<template>
  <div class="card shadow-sm border-0">
    <div
      class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center py-3 gap-2"
    >
      <h5 class="mb-0 fw-bold text-dark">LỊCH SỬ MƯỢN SÁCH CỦA TÔI</h5>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <!-- Tìm kiếm -->
        <div class="input-group input-group-sm" style="width: 260px">
          <span class="input-group-text bg-white text-muted">
            <i class="fas fa-search"></i>
          </span>

          <input
            type="text"
            class="form-control"
            v-model="searchQuery"
            placeholder="Mã phiếu, mã/tên sách..."
          />

          <button
            :class="{ invisible: !searchQuery }"
            :disabled="!searchQuery"
            class="btn btn-outline-secondary"
            type="button"
            @click="searchQuery = ''"
            title="Xóa từ khóa"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>

        <!-- Lọc trạng thái -->
        <select
          class="form-select form-select-sm w-auto"
          v-model="filterStatus"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ChoDuyet">Chờ duyệt</option>
          <option value="DangMuon">Đang mượn</option>
          <option value="QuaHan">Quá hạn ({{ overdueCount }})</option>
          <option value="DaTra">Đã trả</option>
          <option value="DaHuy">Đã hủy</option>
          <option value="TuChoi">Bị từ chối</option>
          <option value="LamHong">Làm hỏng sách</option>
          <option value="LamMat">Làm mất sách</option>
        </select>

        <!-- Làm mới -->
        <button
          class="btn btn-sm btn-outline-dark"
          @click="fetchHistory"
          title="Làm mới"
        >
          <i class="fas fa-sync"></i>
        </button>
      </div>
    </div>

    <div class="card-body">
      <!-- Banner cảnh báo nổi bật nếu Độc giả đang có sách quá hạn -->
      <div
        v-if="overdueCount > 0"
        class="alert alert-danger d-flex align-items-center mb-3 shadow-sm"
        role="alert"
      >
        <div>
          <strong>Cảnh báo quá hạn:</strong> Bạn đang có
          <strong>{{ overdueCount }}</strong> cuốn sách đã quá hạn trả. Vui lòng
          mang sách đến thư viện để hoàn trả sớm nhất
        </div>
      </div>

      <div class="table-responsive">
        <table class="table table-bordered table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th class="text-center">Mã phiếu / Mã sách</th>
              <th>Tên Sách</th>
              <th class="text-center">Ngày đăng ký</th>
              <th class="text-center">Hạn trả</th>
              <th class="text-center">Trạng thái</th>
              <th class="text-center" style="width: 190px">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in filteredHistoryList"
              :key="item._id"
              :class="{ 'table-danger': isOverdue(item) }"
            >
              <td class="fw-bold text-center">
                {{ item.MaPhieuMuon || item._id }}
                <div class="small text-muted">{{ item.MaSach }}</div>
              </td>
              <td>{{ item.ThongTinSach?.TenSach || "---" }}</td>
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
                    Đã gia hạn (+7 ngày)
                  </div>
                </div>
                <span
                  v-else-if="item.TrangThai === 'ChoDuyet'"
                  class="text-muted"
                  >Chờ duyệt</span
                >
                <span v-else class="text-muted">---</span>
              </td>
              <td class="text-center">
                <span
                  v-if="item.TrangThai === 'ChoDuyet'"
                  class="badge bg-warning text-dark"
                >
                  Chờ duyệt
                </span>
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
                >
                  Đã trả
                </span>
                <span
                  v-else-if="item.TrangThai === 'DaHuy'"
                  class="badge bg-dark"
                >
                  Đã hủy
                </span>
                <template
                  v-else-if="['LamHong', 'LamMat'].includes(item.TrangThai)"
                >
                  <span class="badge bg-danger">{{
                    item.TrangThai === "LamHong"
                      ? "Làm hỏng sách"
                      : "Làm mất sách"
                  }}</span>
                  <div class="small mt-1">
                    {{ Number(item.TienPhat || 0).toLocaleString("vi-VN") }} đ
                  </div>
                  <router-link
                    v-if="!item.DaThanhToan"
                    to="/thanh-toan"
                    class="small text-danger"
                    >Chưa thanh toán</router-link
                  >
                  <div v-else class="small text-success">Đã thanh toán</div>
                </template>
                <span v-else class="badge bg-secondary"> Bị từ chối </span>
              </td>
              <td class="text-center">
                <!-- 1. Nếu đang Chờ duyệt -> Cho phép Hủy yêu cầu -->
                <button
                  v-if="item.TrangThai === 'ChoDuyet'"
                  class="btn btn-sm btn-danger"
                  @click="handleCancel(item)"
                >
                  <i class="fas fa-times-circle me-1"></i>Hủy yêu cầu
                </button>

                <!-- 2. Nếu Đang mượn, chưa quá hạn và chưa gia hạn -> Cho phép Gia hạn (+7 ngày) -->
                <button
                  v-else-if="
                    item.TrangThai === 'DangMuon' &&
                    !item.DaGiaHan &&
                    !isOverdue(item)
                  "
                  class="btn btn-sm btn-dark"
                  @click="handleExtend(item)"
                >
                  Gia hạn (+7 ngày)
                </button>

                <!-- 3. Nếu Đang mượn nhưng đã dùng hết lượt gia hạn -->
                <button
                  v-else-if="item.TrangThai === 'DangMuon' && item.DaGiaHan"
                  class="btn btn-sm btn-outline-secondary"
                  disabled
                >
                  <i class="fas fa-check me-1"></i>Đã gia hạn 1 lần
                </button>

                <!-- 4. Các trường hợp còn lại (Quá hạn, Đã trả, Đã hủy, Từ chối) -->
                <button v-else class="btn btn-sm btn-secondary" disabled>
                  <i class="fas fa-lock me-1"></i>Đã khóa
                </button>
              </td>
            </tr>
            <tr v-if="filteredHistoryList.length === 0">
              <td colspan="6" class="text-center text-muted py-4">
                {{
                  historyList.length === 0
                    ? "Bạn chưa có lịch sử mượn sách nào."
                    : "Không tìm thấy phiếu mượn nào phù hợp."
                }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script>
import ReaderService from "../services/reader.service";
import { showAlert, showConfirm, showToast } from "../utils/swal.util";

export default {
  name: "BorrowHistory",
  data() {
    return {
      historyList: [],
      searchQuery: "",
      filterStatus: "",
    };
  },
  computed: {
    // Đếm số phiếu đang mượn đã quá hạn.
    overdueCount() {
      return this.historyList.filter((item) => this.isOverdue(item)).length;
    },

    // Lọc lịch sử mượn theo mã phiếu, mã hoặc tên sách và trạng thái.
    filteredHistoryList() {
      const q = this.searchQuery.trim().toLowerCase();

      return this.historyList.filter((item) => {
        // Lọc theo trạng thái
        let matchStatus = true;

        if (this.filterStatus === "QuaHan") {
          matchStatus = this.isOverdue(item);
        } else if (this.filterStatus) {
          matchStatus = item.TrangThai === this.filterStatus;
        }

        // Tìm kiếm theo mã phiếu, mã sách, tên sách
        const maPhieu = (item.MaPhieuMuon || "").toLowerCase();
        const maSach = (item.MaSach || "").toLowerCase();
        const tenSach = (item.ThongTinSach?.TenSach || "").toLowerCase();

        const matchSearch =
          !q ||
          maPhieu.includes(q) ||
          maSach.includes(q) ||
          tenSach.includes(q);

        return matchStatus && matchSearch;
      });
    },
  },
  // Tải dữ liệu khi mở trang và cập nhật lại khi người dùng quay về tab.
  mounted() {
    this.fetchHistory();
    window.addEventListener("focus", this.fetchHistory);
  },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() {
    window.removeEventListener("focus", this.fetchHistory);
  },
  methods: {
    // Tải lịch sử mượn sách của độc giả.
    async fetchHistory() {
      try {
        this.historyList = await ReaderService.getMyBorrowHistory();
      } catch (error) {
        showAlert("Lỗi!", "Không thể tải lịch sử mượn sách", "error");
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
    // Xác nhận hủy yêu cầu mượn đang chờ duyệt.
    async handleCancel(item) {
      const bookName = item.ThongTinSach?.TenSach || item.MaSach;

      const confirmed = await showConfirm(
        "Hủy yêu cầu mượn?",
        `Bạn có chắc chắn muốn hủy yêu cầu mượn cuốn "${bookName}" không?`,
        "Đồng ý hủy",
      );

      if (!confirmed) return;

      try {
        await ReaderService.cancelBorrow(item._id);
        showToast("Đã hủy yêu cầu mượn sách.");
        this.fetchHistory();
      } catch (error) {
        showAlert(
          "Không thể hủy!",
          error.response?.data?.message || "Lỗi khi hủy yêu cầu mượn",
          "error",
        );
        this.fetchHistory();
      }
    },
    // Xác nhận gia hạn thêm 7 ngày cho phiếu mượn.
    async handleExtend(item) {
      const bookName = item.ThongTinSach?.TenSach || item.MaSach;
      const confirmed = await showConfirm(
        "Gia hạn mượn sách?",
        `Bạn muốn gia hạn thêm 7 ngày cho cuốn "${bookName}"? (Lưu ý: Mỗi cuốn chỉ được gia hạn tối đa 1 lần)`,
        "Xác nhận gia hạn",
      );
      if (!confirmed) return;

      try {
        await ReaderService.extendBorrow(item._id);
        showToast("Đã gia hạn thêm 7 ngày.");
        this.fetchHistory();
      } catch (error) {
        showAlert(
          "Không thể gia hạn!",
          error.response?.data?.message || "Lỗi khi gia hạn sách",
          "error",
        );
        this.fetchHistory();
      }
    },
  },
};
</script>
