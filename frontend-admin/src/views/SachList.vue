<template>
  <div class="card shadow-sm">
    <!-- Header: Tiêu đề bên trái & Toàn bộ Tìm kiếm / Lọc / Nút bấm bên phải -->
    <div
      class="card-header bg-white d-flex flex-nowrap justify-content-between align-items-center py-3 gap-2 stock-header"
    >
      <h5 class="mb-0 fw-bold text-nowrap flex-shrink-0">QUẢN LÝ KHO SÁCH</h5>

      <div class="d-flex flex-nowrap align-items-center gap-2 stock-toolbar">
        <!-- Ô tìm kiếm theo Mã/Tên sách, Tác giả, NXB, Danh mục -->
        <div class="input-group input-group-sm stock-search">
          <span class="input-group-text bg-white text-muted">
            <i class="fas fa-search"></i>
          </span>
          <input
            type="text"
            class="form-control"
            v-model="searchQuery"
            placeholder="Mã, tên sách, tác giả..."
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

        <!-- Lọc theo Danh mục -->
        <select
          class="form-select form-select-sm stock-filter"
          v-model="filterDM"
        >
          <option value="">Tất cả Danh mục</option>
          <option v-for="dm in categoryList" :key="dm.MaDM" :value="dm.MaDM">
            {{ dm.TenDM }}
          </option>
        </select>

        <!-- Lọc theo Nhà xuất bản -->
        <select
          class="form-select form-select-sm stock-filter"
          v-model="filterNXB"
        >
          <option value="">Tất cả NXB</option>
          <option
            v-for="nxb in publisherList"
            :key="nxb.MaNXB"
            :value="nxb.MaNXB"
          >
            {{ nxb.TenNXB }}
          </option>
        </select>

        <!-- Lọc theo Trạng thái -->
        <select
          class="form-select form-select-sm stock-filter"
          v-model="filterStatus"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang phục vụ</option>
          <option value="inactive">Ngừng phục vụ</option>
        </select>

        <!-- Sắp xếp theo Đơn giá -->
        <select
          class="form-select form-select-sm stock-filter"
          v-model="sortPrice"
        >
          <option value="default">Giá: Mặc định</option>
          <option value="price_desc">Giá: Cao → Thấp</option>
          <option value="price_asc">Giá: Thấp → Cao</option>
        </select>

        <!-- Giữ chỗ cho nút đặt lại để thanh công cụ không đổi kích thước -->
        <button
          :class="{ invisible: !hasActiveFilter }"
          :disabled="!hasActiveFilter"
          class="btn btn-sm btn-outline-secondary flex-shrink-0"
          type="button"
          @click="resetFilters"
          title="Đặt lại bộ lọc"
        >
          <i class="fas fa-undo"></i>
        </button>

        <!-- Nút Làm mới & Thêm Sách Mới -->
        <button
          class="btn btn-sm btn-outline-dark flex-shrink-0"
          @click="fetchSach"
          title="Làm mới"
        >
          <i class="fas fa-sync"></i>
        </button>
        <router-link
          to="/sach/add"
          class="btn btn-dark btn-sm text-nowrap flex-shrink-0"
        >
          <i class="fas fa-plus me-1"></i>Thêm Sách Mới
        </router-link>
      </div>
    </div>

    <!-- Bảng danh sách Sách -->
    <div class="card-body table-responsive">
      <table class="table table-bordered table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th class="text-center">Mã</th>
            <th class="text-center" style="width: 70px">Ảnh</th>
            <th>Tên Sách</th>
            <th class="text-center">Danh mục</th>
            <th class="text-center">Tác giả</th>
            <th class="text-center">NXB</th>
            <th class="text-center">Giá bìa</th>
            <th class="text-center">Số quyển</th>
            <th class="text-center">Trạng thái</th>
            <th class="text-center" style="width: 130px">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in filteredSachList" :key="s.MaSach">
            <td class="fw-bold text-center">{{ s.MaSach }}</td>
            <td class="text-center">
              <img
                :src="getBookCover(s)"
                :alt="s.TenSach"
                class="rounded border shadow-sm"
                style="width: 45px; height: 62px; object-fit: cover"
                @error="(e) => handleImageError(e, s)"
              />
            </td>
            <td>
              <strong>{{ s.TenSach }}</strong>
              <span class="text-muted small ms-1">({{ s.NamXuatBan }})</span>
            </td>
            <td class="text-center">
              <span
                v-if="s.ThongTinDanhMuc?.TenDM || s.MaDM"
                class="badge bg-light text-dark border"
              >
                {{ s.ThongTinDanhMuc?.TenDM || s.MaDM }}
              </span>
              <span v-else class="text-muted small">---</span>
            </td>
            <td class="text-center">{{ s.TacGia }}</td>
            <td class="text-center">{{ s.ThongTinNXB?.TenNXB || s.MaNXB }}</td>
            <td class="text-center fw-semibold">
              {{ Number(s.DonGia).toLocaleString("vi-VN") }} đ
            </td>
            <td class="text-center">
              <span :class="['badge', s.SoQuyen > 0 ? 'bg-dark' : 'bg-danger']">
                {{ s.SoQuyen }}
              </span>
            </td>
            <td class="text-center">
              <span
                :class="['badge', s.TrangThai ? 'bg-success' : 'bg-secondary']"
              >
                {{ s.TrangThai ? "Đang phục vụ" : "Ngừng phục vụ" }}
              </span>
            </td>
            <td class="text-center text-nowrap">
              <router-link
                :to="`/sach/edit/${s.MaSach}`"
                class="btn btn-sm btn-dark me-1"
              >
                <i class="fas fa-edit"></i>
              </router-link>

              <button
                :class="[
                  'btn btn-sm',
                  s.TrangThai ? 'btn-outline-danger' : 'btn-outline-success',
                ]"
                @click="handleToggleStatus(s.MaSach)"
              >
                <i
                  :class="['fas', s.TrangThai ? 'fa-eye-slash' : 'fa-eye']"
                ></i>
              </button>
            </td>
          </tr>
          <tr v-if="filteredSachList.length === 0">
            <td colspan="10" class="text-center text-muted py-4">
              Không tìm thấy cuốn sách nào phù hợp với điều kiện lọc.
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

export default {
  name: "SachList",
  data() {
    return {
      sachList: [],
      searchQuery: "",
      filterDM: "",
      filterNXB: "",
      filterStatus: "all",
      sortPrice: "default",
    };
  },
  computed: {
    // Tạo danh sách danh mục không trùng mã từ dữ liệu sách.
    categoryList() {
      const map = new Map();
      this.sachList.forEach((s) => {
        if (s.MaDM && !map.has(s.MaDM)) {
          map.set(s.MaDM, {
            MaDM: s.MaDM,
            TenDM: s.ThongTinDanhMuc?.TenDM || s.MaDM,
          });
        }
      });
      return Array.from(map.values());
    },

    // Tạo danh sách nhà xuất bản không trùng mã từ dữ liệu sách.
    publisherList() {
      const map = new Map();
      this.sachList.forEach((s) => {
        if (s.MaNXB && !map.has(s.MaNXB)) {
          map.set(s.MaNXB, {
            MaNXB: s.MaNXB,
            TenNXB: s.ThongTinNXB?.TenNXB || s.MaNXB,
          });
        }
      });
      return Array.from(map.values());
    },

    // Xác định có tiêu chí lọc hoặc sắp xếp đang được áp dụng.
    hasActiveFilter() {
      return (
        this.searchQuery.trim() !== "" ||
        this.filterDM !== "" ||
        this.filterNXB !== "" ||
        this.filterStatus !== "all" ||
        this.sortPrice !== "default"
      );
    },

    // Kết hợp bộ lọc sách và sắp xếp theo giá bìa.
    filteredSachList() {
      const q = this.searchQuery.trim().toLowerCase();

      let result = this.sachList.filter((s) => {
        const maSach = (s.MaSach || "").toLowerCase();
        const tenSach = (s.TenSach || "").toLowerCase();
        const tacGia = (s.TacGia || "").toLowerCase();
        const tenNXB = (s.ThongTinNXB?.TenNXB || s.MaNXB || "").toLowerCase();
        const tenDM = (s.ThongTinDanhMuc?.TenDM || s.MaDM || "").toLowerCase();

        const matchQuery =
          !q ||
          maSach.includes(q) ||
          tenSach.includes(q) ||
          tacGia.includes(q) ||
          tenNXB.includes(q) ||
          tenDM.includes(q);

        const matchDM = !this.filterDM || s.MaDM === this.filterDM;
        const matchNXB = !this.filterNXB || s.MaNXB === this.filterNXB;

        const matchStatus =
          this.filterStatus === "all" ||
          (this.filterStatus === "active" && s.TrangThai === true) ||
          (this.filterStatus === "inactive" && s.TrangThai === false);

        return matchQuery && matchDM && matchNXB && matchStatus;
      });

      if (this.sortPrice === "price_desc") {
        result.sort((a, b) => Number(b.DonGia || 0) - Number(a.DonGia || 0));
      } else if (this.sortPrice === "price_asc") {
        result.sort((a, b) => Number(a.DonGia || 0) - Number(b.DonGia || 0));
      }

      return result;
    },
  },
  mounted() {
    this.fetchSach();
  },
  methods: {
    // Tải danh sách sách phục vụ quản lý.
    async fetchSach() {
      try {
        this.sachList = await AdminService.getAllSach();
      } catch (error) {
        showAlert("Lỗi!", "Không thể tải danh sách sách", "error");
      }
    },
    // Trả về URL ảnh bìa hoặc ảnh thay thế chứa mã sách.
    getBookCover(book) {
      if (book.HinhAnh && book.HinhAnh.trim() !== "") {
        return book.HinhAnh;
      }
      const text = encodeURIComponent(book.MaSach || "Sach");
      return `https://placehold.co/120x168/212529/ffffff?text=${text}`;
    },
    // Thay ảnh bìa bị lỗi bằng ảnh chứa mã sách.
    handleImageError(e, book) {
      const text = encodeURIComponent(book.MaSach || "Sach");
      e.target.src = `https://placehold.co/120x168/6c757d/ffffff?text=${text}`;
    },
    // Đưa các bộ lọc về giá trị mặc định.
    resetFilters() {
      this.searchQuery = "";
      this.filterDM = "";
      this.filterNXB = "";
      this.filterStatus = "all";
      this.sortPrice = "default";
    },
    // Đổi trạng thái phục vụ của đầu sách và tải lại danh sách.
    async handleToggleStatus(maSach) {
      try {
        await AdminService.toggleSachStatus(maSach);
        this.fetchSach();
      } catch (error) {
        showAlert(
          "Không thể đổi trạng thái!",
          error.response?.data?.message || "Lỗi đổi trạng thái sách",
          "error",
        );
      }
    },
  },
};
</script>

<style scoped>
.stock-header {
  overflow-x: auto;
}
.stock-toolbar {
  flex: 0 1 950px;
  min-width: 720px;
  justify-content: flex-end;
}
.stock-search {
  flex: 1.5 1 200px;
  min-width: 130px;
  width: auto;
}
.stock-filter {
  flex: 1 1 125px;
  min-width: 85px;
  width: auto;
  text-overflow: ellipsis;
}
</style>
