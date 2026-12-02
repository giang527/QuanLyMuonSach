<template>
  <div>
    <!-- Thanh tìm kiếm & Bộ lọc -->
    <div class="card shadow-sm mb-4 border-0">
      <div class="card-body p-4 bg-white rounded">
        <div class="row g-2 align-items-center">
          <!-- Ô nhập từ khóa -->
          <div class="col-lg-4 col-md-12">
            <div class="input-group">
              <span class="input-group-text bg-white text-muted">
                <i class="fas fa-search"></i>
              </span>
              <input
                type="text"
                class="form-control"
                v-model="searchQuery"
                placeholder="Tên sách, tác giả, mã sách..."
              />
            </div>
          </div>

          <!-- Lọc theo Danh mục sách -->
          <div class="col-lg-2 col-md-3">
            <select class="form-select" v-model="selectedDM">
              <option value="">Tất cả Danh mục</option>
              <option v-for="dm in categoryList" :key="dm.MaDM" :value="dm.MaDM">
                {{ dm.TenDM }}
              </option>
            </select>
          </div>

          <!-- Lọc theo Nhà xuất bản -->
          <div class="col-lg-2 col-md-3">
            <select class="form-select" v-model="selectedNXB">
              <option value="">Tất cả NXB</option>
              <option v-for="nxb in publisherList" :key="nxb.MaNXB" :value="nxb.MaNXB">
                {{ nxb.TenNXB }}
              </option>
            </select>
          </div>

          <!-- Lọc tình trạng còn sách -->
          <div class="col-lg-2 col-md-3">
            <select class="form-select" v-model="stockFilter">
              <option value="all">Tất cả tình trạng</option>
              <option value="available">Còn sách mượn</option>
              <option value="out">Tạm hết sách</option>
            </select>
          </div>

          <!-- Sắp xếp -->
          <div class="col-lg-2 col-md-3">
            <select class="form-select" v-model="sortBy">
              <option value="default">Sắp xếp: Mặc định</option>
              <option value="name_asc">Tên sách: A → Z</option>
              <option value="name_desc">Tên sách: Z → A</option>
              <option value="year_desc">Năm XB: Mới nhất</option>
              <option value="year_asc">Năm XB: Cũ nhất</option>
            </select>
          </div>
        </div>

        <!-- Dòng hiển thị số lượng kết quả, Nút xóa bộ lọc -->
        <div class="d-flex flex-wrap justify-content-between align-items-center mt-3 pt-3 border-top small gap-2">
          <div>
            Hiển thị <strong>{{ filteredBooks.length }}</strong> / {{ books.length }} đầu sách đang phục vụ
          </div>

          <div class="d-flex align-items-center gap-3">
            <button
              v-if="searchQuery || selectedDM || selectedNXB || stockFilter !== 'all' || sortBy !== 'default'"
              class="btn btn-sm btn-link text-dark text-decoration-none p-0 fw-semibold"
              @click="resetFilters"
            >
              <i class="fas fa-undo me-1"></i>Đặt lại bộ lọc
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3">
      <div class="col" v-for="book in paginatedBooks" :key="book.MaSach">
        <BookCard :book="book" :favorite="favoriteIds.includes(book.MaSach)" @toggle="handleToggleFavorite(book)" />
      </div>
    </div>
    <p v-if="!filteredBooks.length" class="text-center py-5 text-muted">Không tìm thấy sách phù hợp.</p>
    <nav v-if="totalPages > 1" class="mt-4" aria-label="Phân trang sách">
      <ul class="pagination justify-content-center flex-wrap">
        <li class="page-item" :class="{disabled: currentPage === 1}"><button class="page-link" :disabled="currentPage === 1" @click="currentPage--">Trước</button></li>
        <li v-for="page in totalPages" :key="page" class="page-item" :class="{active: currentPage === page}"><button class="page-link" @click="currentPage = page">{{ page }}</button></li>
        <li class="page-item" :class="{disabled: currentPage === totalPages}"><button class="page-link" :disabled="currentPage === totalPages" @click="currentPage++">Sau</button></li>
      </ul>
    </nav>
  </div>
</template>

<script>
import ReaderService from "../services/reader.service";
import BookCard from "../components/BookCard.vue";
import { showAlert, showConfirm } from "../utils/swal.util";

export default {
  name: "HomeView",
  components: { BookCard },
  data() {
    return {
      books: [],
      favoriteIds: [],
      currentPage: 1,
      // Ngăn gửi lặp yêu cầu thay đổi yêu thích.
      favoriteBusy: false,
      pageSize: 10,
      searchQuery: "",
      selectedDM: "",
      selectedNXB: "",
      stockFilter: "all",
      sortBy: "default",
    };
  },
  computed: {
    // Tính tổng số trang từ danh sách đã lọc.
    totalPages() { return Math.max(1, Math.ceil(this.filteredBooks.length / this.pageSize)); },
    // Lấy nhóm sách thuộc trang hiện tại.
    paginatedBooks() { const start = (this.currentPage - 1) * this.pageSize; return this.filteredBooks.slice(start, start + this.pageSize); },
    // Tạo danh sách danh mục không trùng mã từ dữ liệu sách.
    categoryList() {
      const map = new Map();
      this.books.forEach((b) => {
        if (b.MaDM && !map.has(b.MaDM)) {
          map.set(b.MaDM, {
            MaDM: b.MaDM,
            TenDM: b.ThongTinDanhMuc?.TenDM || b.MaDM,
          });
        }
      });
      return Array.from(map.values());
    },

    // Tạo danh sách nhà xuất bản không trùng mã từ dữ liệu sách.
    publisherList() {
      const map = new Map();
      this.books.forEach((b) => {
        if (b.MaNXB && !map.has(b.MaNXB)) {
          map.set(b.MaNXB, {
            MaNXB: b.MaNXB,
            TenNXB: b.ThongTinNXB?.TenNXB || b.MaNXB,
          });
        }
      });
      return Array.from(map.values());
    },

    // Kết hợp tìm kiếm, lọc theo danh mục, nhà xuất bản, tồn kho và sắp xếp.
    filteredBooks() {
      const q = this.searchQuery.trim().toLowerCase();

      let result = this.books.filter((b) => {
        const matchQuery =
          !q ||
          b.TenSach?.toLowerCase().includes(q) ||
          b.TacGia?.toLowerCase().includes(q) ||
          b.ThongTinNXB?.TenNXB?.toLowerCase().includes(q) ||
          b.ThongTinDanhMuc?.TenDM?.toLowerCase().includes(q) ||
          b.MaSach?.toLowerCase().includes(q);

        const matchDM = !this.selectedDM || b.MaDM === this.selectedDM;
        const matchNXB = !this.selectedNXB || b.MaNXB === this.selectedNXB;

        const matchStock =
          this.stockFilter === "all" ||
          (this.stockFilter === "available" && b.SoQuyen > 0) ||
          (this.stockFilter === "out" && b.SoQuyen <= 0);

        return matchQuery && matchDM && matchNXB && matchStock;
      });

      if (this.sortBy === "name_asc") {
        result.sort((a, b) => (a.TenSach || "").localeCompare(b.TenSach || "", "vi"));
      } else if (this.sortBy === "name_desc") {
        result.sort((a, b) => (b.TenSach || "").localeCompare(a.TenSach || "", "vi"));
      } else if (this.sortBy === "year_desc") {
        result.sort((a, b) => Number(b.NamXuatBan || 0) - Number(a.NamXuatBan || 0));
      } else if (this.sortBy === "year_asc") {
        result.sort((a, b) => Number(a.NamXuatBan || 0) - Number(b.NamXuatBan || 0));
      }

      return result;
    },
  },
  // Đưa phân trang về vị trí hợp lệ khi tiêu chí tra cứu thay đổi.
  watch: {
    searchQuery() { this.currentPage = 1; }, selectedDM() { this.currentPage = 1; },
    selectedNXB() { this.currentPage = 1; }, stockFilter() { this.currentPage = 1; }, sortBy() { this.currentPage = 1; },
    totalPages(value) { this.currentPage = Math.min(this.currentPage, value); },
  },
  // Tải dữ liệu khi mở trang và cập nhật lại khi người dùng quay về tab.
  mounted() { this.refresh(); window.addEventListener("focus", this.refresh); },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() { window.removeEventListener("focus", this.refresh); },
  methods: {
    // Tải danh sách sách và danh sách yêu thích nếu đã đăng nhập.
    async refresh() {
      try {
        this.books = await ReaderService.getAvailableBooks();
        this.favoriteIds = localStorage.getItem("reader_token") ? await ReaderService.getFavorites() : [];
      } catch (error) { showAlert("Lỗi!", error.response?.data?.message || "Không thể tải sách", "error"); }
    },
    // Yêu cầu đăng nhập nếu cần rồi cập nhật danh sách yêu thích.
    async handleToggleFavorite(book) {
      if (this.favoriteBusy) return;
      if (!localStorage.getItem("reader_token")) {
        if (await showConfirm("Yêu cầu đăng nhập", "Đăng nhập để lưu sách yêu thích?")) this.$router.push({ path: "/login", query: { redirect: this.$route.fullPath } });
        return;
      }
      this.favoriteBusy = true;
      try { this.favoriteIds = (await ReaderService.toggleFavorite(book.MaSach)).YeuThich || []; }
      catch (error) { showAlert("Lỗi!", error.response?.data?.message || "Không thể cập nhật yêu thích", "error"); }
      finally { this.favoriteBusy = false; }
    },
    // Đưa các bộ lọc về giá trị mặc định.
    resetFilters() { this.searchQuery = ""; this.selectedDM = ""; this.selectedNXB = ""; this.stockFilter = "all"; this.sortBy = "default"; this.currentPage = 1; },
  },
};
</script>


<style scoped>
.pagination {
  --bs-pagination-color: #000;
  --bs-pagination-bg: #fff;
  --bs-pagination-border-color: #dee2e6;
  --bs-pagination-hover-color: #000;
  --bs-pagination-hover-bg: #e9ecef;
  --bs-pagination-hover-border-color: #adb5bd;
  --bs-pagination-focus-color: #000;
  --bs-pagination-focus-bg: #e9ecef;
  --bs-pagination-focus-box-shadow: 0 0 0 0.2rem rgba(0, 0, 0, 0.15);
  --bs-pagination-active-color: #fff;
  --bs-pagination-active-bg: #000;
  --bs-pagination-active-border-color: #000;
  --bs-pagination-disabled-color: #6c757d;
  --bs-pagination-disabled-bg: #f8f9fa;
}
</style>
