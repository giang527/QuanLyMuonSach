<template>
  <div class="card shadow-sm">
    <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center py-3 gap-2">
      <h5 class="mb-0 fw-bold">QUẢN LÝ TÀI KHOẢN ĐỘC GIẢ</h5>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <!-- Ô tìm kiếm theo Mã ĐG, Họ tên, SĐT -->
        <div class="input-group input-group-sm" style="width: 260px">
          <span class="input-group-text bg-white text-muted">
            <i class="fas fa-search"></i>
          </span>
          <input
            type="text"
            class="form-control"
            v-model="searchQuery"
            placeholder="Mã ĐG, họ tên, số điện thoại..."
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

        <!-- Lọc theo Trạng thái -->
        <select class="form-select form-select-sm" style="width: auto" v-model="filterStatus">
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="locked">Đã khóa</option>
        </select>

        <select class="form-select form-select-sm w-auto" v-model="filterTrust">
          <option value="all">Tất cả mức độ tin cậy</option>
          <option value="normal">Bình thường</option>
          <option value="poor">Kém tin cậy</option>
        </select>

        <!-- Nút đặt lại bộ lọc (chỉ hiện khi đang lọc) -->
        <button
          v-if="searchQuery || filterStatus !== 'all' || filterTrust !== 'all'"
          class="btn btn-sm btn-outline-secondary"
          type="button"
          @click="resetFilters"
          title="Đặt lại bộ lọc"
        >
          <i class="fas fa-undo"></i>
        </button>

        <!-- Nút Làm mới -->
        <button class="btn btn-sm btn-outline-dark" @click="fetchDocGia" title="Làm mới">
          <i class="fas fa-sync"></i>
        </button>
      </div>
    </div>

    <div class="card-body table-responsive">
      <table class="table table-bordered table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th class="text-center">Mã</th>
            <th>Họ và Tên</th>
            <th class="text-center">Ngày sinh</th>
            <th class="text-center">Phái</th>
            <th class="text-center">Điện thoại</th>
            <th>Địa chỉ</th>
            <th class="text-center">Mức độ tin cậy</th>
            <th class="text-center">Trạng thái</th>
            <th class="text-center">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="dg in filteredDocGiaList" :key="dg.MaDocGia">
            <td class="fw-bold text-center">{{ dg.MaDocGia }}</td>
            <td>{{ dg.HoLot }} {{ dg.Ten }}</td>
            <td class="text-center">{{ new Date(dg.NgaySinh).toLocaleDateString("vi-VN") }}</td>
            <td class="text-center">{{ dg.Phai }}</td>
            <td class="text-center">{{ dg.Dienthoai }}</td>
            <td>{{ dg.DiaChi }}</td>
            <td class="text-center">
              <span class="badge" :class="dg.KemTinCay === true ? 'bg-warning text-dark' : 'bg-success'">
                {{ dg.KemTinCay === true ? 'Kém tin cậy' : 'Bình thường' }}
              </span>
            </td>
            <td class="text-center">
              <span :class="['badge', dg.TrangThai ? 'bg-success' : 'bg-danger']">
                {{ dg.TrangThai ? "Hoạt động" : "Đã khóa" }}
              </span>
            </td>
            <td class="text-center text-nowrap">
              <router-link :to="{ name: 'docgia.history', params: { maDocGia: dg.MaDocGia } }" class="btn btn-sm btn-outline-dark me-1" title="Xem lịch sử">
                <i class="fas fa-history"></i>
              </router-link>
              <button class="btn btn-sm me-1" :class="dg.KemTinCay === true ? 'btn-warning' : 'btn-outline-dark'" :disabled="busy" @click="toggleTrust(dg)" :title="dg.KemTinCay === true ? 'Bỏ đánh dấu' : 'Đánh dấu kém tin cậy'">
                <i class="fas fa-flag"></i>
              </button>
              <button
                :disabled="busy"
                :title="dg.TrangThai ? 'Khóa tài khoản' : 'Mở khóa tài khoản'"
                :class="['btn btn-sm', dg.TrangThai ? 'btn-outline-danger' : 'btn-outline-success']"
                @click="toggleStatus(dg)"
              >
                <i :class="['fas', dg.TrangThai ? 'fa-lock' : 'fa-unlock']"></i>
              </button>
            </td>
          </tr>
          <tr v-if="filteredDocGiaList.length === 0">
            <td colspan="9" class="text-center text-muted py-4">
              Không tìm thấy độc giả nào phù hợp.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";
import { showAlert } from "../utils/swal.util";
import { changeTrust, changeAccountStatus } from "../utils/docgia.util";

export default {
  name: "DocGiaList",
  data() {
    return {
      docGiaList: [],
      searchQuery: "",
      filterStatus: "all",
      filterTrust: "all",
      busy: false,
    };
  },
  computed: {
    // Kết hợp bộ lọc từ khóa, trạng thái tài khoản và độ tin cậy.
    filteredDocGiaList() {
      const q = this.searchQuery.trim().toLowerCase();

      return this.docGiaList.filter((dg) => {
        const maDG = (dg.MaDocGia || "").toLowerCase();
        const fullName = `${dg.HoLot || ""} ${dg.Ten || ""}`.trim().toLowerCase();
        const phone = (dg.Dienthoai || "").toLowerCase();

        const matchQuery =
          !q || maDG.includes(q) || fullName.includes(q) || phone.includes(q);

        const matchStatus =
          this.filterStatus === "all" ||
          (this.filterStatus === "active" && dg.TrangThai === true) ||
          (this.filterStatus === "locked" && dg.TrangThai === false);

        // Độc giả chưa có trường KemTinCay cũng được xem là có độ tin cậy bình thường.
        const matchTrust = this.filterTrust === "all" || (this.filterTrust === "poor" ? dg.KemTinCay === true : dg.KemTinCay !== true);
        return matchQuery && matchStatus && matchTrust;
      });
    },
  },
  // Tải dữ liệu khi mở trang và cập nhật lại khi người dùng quay về tab.
  mounted() {
    this.fetchDocGia();
    window.addEventListener("focus", this.fetchDocGia);
  },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() { window.removeEventListener("focus", this.fetchDocGia); },
  methods: {
    // Tải danh sách độc giả từ API.
    async fetchDocGia() {
      try {
        this.docGiaList = await AdminService.getAllDocGia();
      } catch (error) {
        showAlert("Lỗi!", "Lỗi khi tải danh sách độc giả", "error");
      }
    },
    // Đưa các bộ lọc về giá trị mặc định.
    resetFilters() {
      this.searchQuery = "";
      this.filterStatus = "all";
      this.filterTrust = "all";
    },
    // Thực hiện thao tác cập nhật độc giả, ngăn thao tác đồng thời và tải lại danh sách.
    async runChange(work) {
      if (this.busy) return;
      this.busy = true;
      try { if (await work()) await this.fetchDocGia(); }
      catch (error) {
        showAlert("Lỗi!", error.response?.data?.message || "Không thể cập nhật độc giả", "error");
        await this.fetchDocGia();
      } finally { this.busy = false; }
    },
    // Thay đổi đánh giá độ tin cậy của độc giả.
    toggleTrust(dg) { return this.runChange(() => changeTrust(dg)); },
    // Khóa hoặc mở khóa tài khoản độc giả.
    toggleStatus(dg) { return this.runChange(() => changeAccountStatus(dg)); },
  },
};
</script>