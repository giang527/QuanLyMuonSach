<template>
  <div class="card shadow-sm border-0">
    <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
      <h5 class="mb-0 fw-bold text-dark">SÁCH YÊU THÍCH</h5>
      <span class="small text-muted">{{ books.length }} đầu sách</span>
    </div>
    <div class="card-body">
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <p v-else-if="loading">Đang tải...</p>
      <p v-else-if="!books.length" class="text-muted">Chưa có sách yêu thích đang phục vụ.</p>
      <div class="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3">
        <div v-for="book in books" :key="book.MaSach" class="col"><BookCard :book="book" :favorite="true" open-in-new-tab @toggle="remove(book)" /></div>
      </div>
    </div>
  </div>
</template>
<script>
import BookCard from '../components/BookCard.vue';
import ReaderService from '../services/reader.service';
import { showAlert } from '../utils/swal.util';
export default {
  components: { BookCard },
  data() { return { books: [], loading: true, error: '', busy: false }; },
  // Tải dữ liệu khi mở trang và cập nhật lại khi người dùng quay về tab.
  mounted() { this.load(); window.addEventListener('focus', this.load); },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() { window.removeEventListener('focus', this.load); },
  methods: {
    // Kết hợp danh sách sách đang phục vụ và mã yêu thích để hiển thị.
    async load() {
      try { const [all, ids] = await Promise.all([ReaderService.getAvailableBooks(), ReaderService.getFavorites()]); this.books = all.filter(b => ids.includes(b.MaSach)); this.error = ''; }
      catch (e) { this.error = e.response?.data?.message || 'Không thể tải sách yêu thích'; }
      finally { this.loading = false; }
    },
    // Bỏ yêu thích và cập nhật danh sách theo kết quả API.
    async remove(book) {
      if (this.busy) return; this.busy = true;
      try { const result = await ReaderService.toggleFavorite(book.MaSach); this.books = this.books.filter(b => result.YeuThich.includes(b.MaSach)); }
      catch (e) { showAlert('Lỗi!', e.response?.data?.message || 'Không thể cập nhật yêu thích', 'error'); }
      finally { this.busy = false; }
    },
  },
};
</script>
