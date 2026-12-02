<template>
  <div>
    <router-link to="/" class="btn btn-outline-dark mb-3">← Quay lại</router-link>
    <div v-if="loading" class="text-muted">Đang tải sách...</div>
    <div v-else-if="error" class="alert alert-danger">{{ error }}</div>
    <div v-else-if="book" class="card border-0 shadow-sm p-4">
      <div class="row g-4">
        <div class="col-md-4 text-center bg-light rounded p-3">
          <img v-if="book.HinhAnh && !imageError" :src="book.HinhAnh" :alt="book.TenSach" class="img-fluid" style="max-height: 380px; object-fit: contain" @error="imageError = true" />
          <div v-else class="py-5 text-muted"><i class="fas fa-book fa-5x"></i></div>
        </div>
        <div class="col-md-8">
          <h2>{{ book.TenSach }}</h2>
          <p class="text-muted mb-1">{{ book.TacGia }}</p>
          <p class="mb-1">Danh mục: {{ book.ThongTinDanhMuc?.TenDM || book.MaDM }}</p>
          <p>{{ book.ThongTinNXB?.TenNXB || book.MaNXB }} ({{ book.NamXuatBan }})</p>
          <p class="fs-4 fw-bold">{{ Number(book.DonGia).toLocaleString('vi-VN') }} đ <small class="text-muted fs-6 fw-normal">Giá bìa</small></p>
          <p><span class="badge" :class="book.SoQuyen > 0 ? 'bg-success' : 'bg-danger'">{{ book.SoQuyen > 0 ? 'Còn sách (' + book.SoQuyen + ' quyển)' : 'Tạm hết' }}</span></p>
          <div class="d-flex gap-2 mb-4">
            <button v-if="book.SoQuyen > 0" class="btn btn-dark" :disabled="busy" @click="borrow">Mượn sách</button>
            <button class="btn btn-outline-dark" :disabled="busy" :aria-pressed="favorite" @click="toggleFavorite"><i :class="[favorite ? 'fas text-danger' : 'far', 'fa-heart']"></i> {{ favorite ? 'Đã yêu thích' : 'Yêu thích' }}</button>
          </div>
          <h5>Mô tả</h5><p style="white-space: pre-wrap">{{ book.MoTa || 'Chưa có mô tả.' }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import ReaderService from "../services/reader.service";
import { showAlert, showConfirm, showToast } from "../utils/swal.util";
export default {
  data() { return { book: null, favorite: false, loading: true, error: "", busy: false, imageError: false }; },
  watch: { '$route.params.maSach'() { this.load(); } },
  // Tải dữ liệu khi mở trang và cập nhật lại khi người dùng quay về tab.
  mounted() { this.load(); window.addEventListener('focus', this.load); },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() { window.removeEventListener('focus', this.load); },
  methods: {
    // Tải thông tin sách và trạng thái yêu thích theo mã trong URL.
    async load() {
      const code = this.$route.params.maSach; if (!code) return;
      this.error = "";
      try {
        this.book = await ReaderService.getBookDetail(code); this.imageError = false;
        this.favorite = localStorage.getItem('reader_token') ? (await ReaderService.getFavorites()).includes(code) : false;
      } catch (e) { this.error = e.response?.data?.message || 'Không thể tải thông tin sách'; }
      finally { this.loading = false; }
    },
    // Kiểm tra phiên đăng nhập và giữ lại đường dẫn hiện tại khi chuyển sang đăng nhập.
    async requireLogin() {
      if (localStorage.getItem('reader_token')) return true;
      if (await showConfirm('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để tiếp tục.')) this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } });
      return false;
    },
    // Thêm hoặc bỏ yêu thích của đầu sách đang xem.
    async toggleFavorite() {
      if (this.busy || !await this.requireLogin()) return;
      this.busy = true;
      try { this.favorite = (await ReaderService.toggleFavorite(this.book.MaSach)).YeuThich.includes(this.book.MaSach); }
      catch (e) { showAlert('Lỗi!', e.response?.data?.message || 'Không thể cập nhật yêu thích', 'error'); }
      finally { this.busy = false; }
    },
    // Xác nhận yêu cầu mượn, gửi đến backend và cập nhật dữ liệu sau thao tác.
    async borrow() {
  if (this.busy || !await this.requireLogin()) return;

  if (!await showConfirm(
    'Đăng ký mượn sách?',
    `Bạn muốn mượn "${this.book.TenSach}"? Vui lòng đến thư viện nhận sách sau khi được duyệt.`
  )) return;

  this.busy = true;

  try {
    await ReaderService.borrowBook(this.book.MaSach);
    showToast("Đã gửi yêu cầu mượn sách.");
  } catch (e) {
    await showAlert(
      'Không thể mượn',
      e.response?.data?.message || 'Lỗi đăng ký mượn sách',
      'error'
    );
  } finally {
    this.busy = false;
    await this.load();
    window.dispatchEvent(new Event('reader-fines-updated'));
  }
},
  },
};
</script>
