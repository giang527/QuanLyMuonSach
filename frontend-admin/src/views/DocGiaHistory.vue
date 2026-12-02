<template>
  <div class="card shadow-sm">
    <div
      class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center py-3 gap-2"
    >
      <h5 class="mb-0 fw-bold">LỊCH SỬ MƯỢN SÁCH CỦA ĐỘC GIẢ</h5>
      <div class="d-flex gap-2">
        <router-link to="/docgia" class="btn btn-sm btn-outline-dark"
          >← Quay lại</router-link
        >
        <button
          class="btn btn-sm btn-outline-dark"
          @click="load"
          title="Làm mới"
          :disabled="busy || loading"
        >
          <i class="fas fa-sync"></i>
        </button>
      </div>
    </div>
    <div class="card-body">
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div v-if="loading && !reader" class="text-muted">
        Đang tải lịch sử...
      </div>
      <template v-if="reader">
        <div
          class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3"
        >
          <div>
            <h5 class="fw-bold mb-1">{{ reader.HoLot }} {{ reader.Ten }}</h5>
            <div class="text-muted small">
              {{ reader.MaDocGia }} · {{ reader.Dienthoai }}
            </div>
            <span
              class="badge me-1 mt-2"
              :class="
                reader.KemTinCay === true
                  ? 'bg-warning text-dark'
                  : 'bg-success'
              "
              >{{
                reader.KemTinCay === true ? "Kém tin cậy" : "Bình thường"
              }}</span
            >
            <span
              class="badge mt-2"
              :class="reader.TrangThai ? 'bg-success' : 'bg-danger'"
              >{{ reader.TrangThai ? "Hoạt động" : "Đã khóa" }}</span
            >
          </div>
          <div class="d-flex flex-wrap gap-2">
            <button
              class="btn btn-sm btn-outline-dark"
              :disabled="busy || loading"
              @click="change('trust')"
            >
              <i class="fas fa-flag me-1"></i
              >{{
                reader.KemTinCay === true
                  ? "Bỏ đánh dấu kém tin cậy"
                  : "Đánh dấu kém tin cậy"
              }}
            </button>
            <button
              class="btn btn-sm"
              :class="
                reader.TrangThai ? 'btn-outline-danger' : 'btn-outline-success'
              "
              :disabled="busy || loading"
              @click="change('status')"
            >
              <i
                class="fas me-1"
                :class="reader.TrangThai ? 'fa-lock' : 'fa-unlock'"
              ></i
              >{{ reader.TrangThai ? "Khóa tài khoản" : "Mở khóa tài khoản" }}
            </button>
          </div>
        </div>
        <div v-if="reader.KemTinCay === true" class="alert alert-warning py-2">
          <strong>Lý do đánh giá: </strong>
          <span style="white-space: pre-wrap; overflow-wrap: anywhere">{{
            reader.GhiChuTinCay || "—"
          }}</span>
        </div>
        <div class="row g-2 mb-3">
          <div
            v-for="stat in statCards"
            :key="stat.key"
            class="col-6 col-md-4 col-xl-2"
          >
            <div class="border rounded text-center p-3 h-100">
              <div
                class="fs-4 fw-bold"
                :class="
                  stat.warning && stats[stat.key] > 0
                    ? 'text-danger'
                    : 'text-dark'
                "
              >
                {{ stats[stat.key] || 0 }}
              </div>
              <div class="small">{{ stat.label }}</div>
            </div>
          </div>
        </div>
        <div
          class="d-flex flex-wrap justify-content-between align-items-center gap-2 border-top pt-3 mb-3"
        >
          <h6 class="fw-bold mb-0">CHI TIẾT LỊCH SỬ MƯỢN</h6>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <div class="input-group input-group-sm" style="width: 260px">
              <span class="input-group-text bg-white text-muted"
                ><i class="fas fa-search"></i
              ></span>
              <input
                v-model="query"
                class="form-control"
                placeholder="Mã phiếu, mã/tên sách..."
              />
              <button
                class="btn btn-outline-secondary"
                :class="{ invisible: !query }"
                :disabled="!query"
                @click="query = ''"
                title="Xóa từ khóa"
              >
                <i class="fas fa-times"></i>
              </button>
            </div>
            <select v-model="filter" class="form-select form-select-sm w-auto">
              <option value="">Tất cả trạng thái</option>
              <option
                v-for="opt in filters"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table
            class="table table-bordered table-hover align-middle mb-0 history-table"
          >
            <colgroup>
              <col style="width: 13%" />
              <col style="width: 28%" />
              <col style="width: 13%" />
              <col style="width: 12%" />
              <col style="width: 14%" />
              <col style="width: 20%" />
            </colgroup>
            <thead class="table-light">
              <tr>
                <th>Mã phiếu</th>
                <th>Sách mượn</th>
                <th class="text-center">Ngày đăng ký</th>
                <th class="text-center">Hạn trả</th>
                <th class="text-center">Ngày kết thúc</th>
                <th class="text-center">Kết quả</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in filteredHistory"
                :key="item._id"
                :class="{ 'table-danger': item.KetQua === 'DangQuaHan' }"
              >
                <td class="fw-bold">{{ item.MaPhieuMuon || item._id }}</td>
                <td>
                  <strong>{{
                    item.ThongTinSach?.TenSach || item.MaSach
                  }}</strong>
                  <div class="small text-muted">{{ item.MaSach }}</div>
                </td>
                <td class="text-center">
                  {{ date(item.NgayDangKy || item.NgayMuon) }}
                </td>
                <td class="text-center">
                  {{ date(item.NgayTra) }}
                  <div v-if="item.DaGiaHan" class="small text-success">
                    Đã gia hạn
                  </div>
                </td>
                <td class="text-center">{{ date(item.NgayKetThuc) }}</td>
                <td class="text-center">
                  <span class="badge" :class="badgeClass(item.KetQua)">{{
                    label(item)
                  }}</span>
                  <template
                    v-if="['LamHong', 'LamMat'].includes(item.TrangThai)"
                  >
                    <div class="small mt-1">
                      {{ money(item.TienPhat) }} ·
                      {{
                        item.DaThanhToan ? "Đã thanh toán" : "Chưa thanh toán"
                      }}
                    </div>
                    <div v-if="item.GhiChuXuLy" class="small text-muted">
                      {{ item.GhiChuXuLy }}
                    </div>
                  </template>
                </td>
              </tr>
              <tr v-if="!filteredHistory.length">
                <td colspan="6" class="text-center text-muted py-4">
                  {{
                    history.length
                      ? "Không tìm thấy phiếu phù hợp."
                      : "Độc giả chưa có lịch sử mượn sách."
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";
import { changeTrust, changeAccountStatus } from "../utils/docgia.util";
import { showAlert } from "../utils/swal.util";

export default {
  name: "DocGiaHistory",
  data() {
    return {
      reader: null,
      history: [],
      stats: {},
      query: "",
      filter: "",
      busy: false,
      loading: false,
      error: "",
      // Số thứ tự lần tải, dùng để loại bỏ phản hồi không còn tương ứng với trang hiện tại.
      loadId: 0,
      // Cấu hình các thẻ thống kê và nhóm kết quả cần cảnh báo.
      statCards: [
        { key: "TongPhieu", label: "Tổng phiếu mượn" },
        { key: "TraDungHan", label: "Trả đúng hạn" },
        { key: "TraTre", label: "Trả trễ", warning: true },
        { key: "DangQuaHan", label: "Đang quá hạn", warning: true },
        { key: "LamHong", label: "Làm hỏng sách", warning: true },
        { key: "LamMat", label: "Làm mất sách", warning: true },
      ],
      filters: [
        { value: "ChoDuyet", label: "Chờ duyệt" },
        { value: "DangMuon", label: "Đang mượn" },
        { value: "DangQuaHan", label: "Đang quá hạn" },
        { value: "DaTra", label: "Đã trả" },
        { value: "TraDungHan", label: "Trả đúng hạn" },
        { value: "TraTre", label: "Trả trễ" },
        { value: "DaHuy", label: "Đã hủy" },
        { value: "TuChoi", label: "Từ chối" },
        { value: "LamHong", label: "Làm hỏng sách" },
        { value: "LamMat", label: "Làm mất sách" },
      ],
    };
  },
  computed: {
    // Lọc lịch sử theo kết quả, trạng thái phiếu và từ khóa sách hoặc mã phiếu.
    filteredHistory() {
      const q = this.query.trim().toLowerCase();
      return this.history.filter(
        (item) =>
          (!this.filter ||
            item.KetQua === this.filter ||
            item.TrangThai === this.filter) &&
          `${item.MaPhieuMuon || item._id} ${item.MaSach} ${item.ThongTinSach?.TenSach || ""}`
            .toLowerCase()
            .includes(q),
      );
    },
  },
  watch: {
    "$route.params.maDocGia"() {
      this.reader = null;
      this.history = [];
      this.stats = {};
      this.load();
    },
  },
  // Tải dữ liệu khi mở trang và cập nhật lại khi người dùng quay về tab.
  mounted() {
    this.load();
    window.addEventListener("focus", this.load);
  },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() {
    window.removeEventListener("focus", this.load);
    this.loadId++;
  },
  methods: {
    // Tải hồ sơ, lịch sử và thống kê của độc giả hiện tại.
    async load() {
      const code = this.$route.params.maDocGia;
      if (!code) return;
      // Chỉ lần tải mới nhất được phép cập nhật dữ liệu hiển thị.
      const id = ++this.loadId;
      this.loading = true;
      try {
        const data = await AdminService.getDocGiaHistory(code);
        if (id !== this.loadId) return;
        this.reader = data.DocGia;
        this.history = data.LichSu;
        this.stats = data.ThongKe;
        this.error = "";
      } catch (e) {
        if (id === this.loadId)
          this.error =
            e.response?.data?.message || "Không thể tải lịch sử độc giả";
      } finally {
        if (id === this.loadId) this.loading = false;
      }
    },
    // Thực hiện thay đổi đánh giá hoặc trạng thái tài khoản và tải lại dữ liệu.
    async change(type) {
      if (this.busy || !this.reader) return;
      this.busy = true;
      try {
        if (
          await (type === "trust"
            ? changeTrust(this.reader)
            : changeAccountStatus(this.reader))
        )
          await this.load();
      } catch (e) {
        showAlert(
          "Lỗi!",
          e.response?.data?.message || "Không thể cập nhật độc giả",
          "error",
        );
        await this.load();
      } finally {
        this.busy = false;
      }
    },
    // Định dạng thời gian để hiển thị.
    date(d) {
      return d
        ? new Date(d).toLocaleDateString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
          })
        : "—";
    },
    // Định dạng số tiền theo đơn vị đồng.
    money(n) {
      return Number(n || 0).toLocaleString("vi-VN") + " đ";
    },
    // Hiển thị kết quả phiếu mượn, kèm số ngày trễ nếu có.
    label(item) {
      if (item.KetQua === "TraTre") return `Trả trễ ${item.SoNgayTre} ngày`;
      if (item.KetQua === "DangQuaHan") return `Quá hạn ${item.SoNgayTre} ngày`;
      return (
        this.filters.find((f) => f.value === item.KetQua)?.label ||
        item.TrangThai
      );
    },
    // Ánh xạ kết quả mượn sách sang lớp màu tương ứng.
    badgeClass(s) {
      return (
        {
          ChoDuyet: "bg-warning text-dark",
          DangMuon: "bg-primary",
          DaTra: "bg-success",
          TraDungHan: "bg-success",
          TraTre: "bg-danger",
          DangQuaHan: "bg-danger",
          LamHong: "bg-danger",
          LamMat: "bg-danger",
          DaHuy: "bg-dark",
          TuChoi: "bg-secondary",
        }[s] || "bg-secondary"
      );
    },
  },
};
</script>

<style scoped>
.history-table {
  table-layout: fixed;
  width: 100%;
  min-width: 850px;
}
.history-table td {
  overflow-wrap: anywhere;
}
.history-table .badge {
  white-space: normal;
}
</style>
