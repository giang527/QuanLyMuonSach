<template>
  <div class="card h-100 shadow-sm border-0 overflow-hidden position-relative">
    <router-link :to="{ name: 'book.detail', params: { maSach: book.MaSach } }" :target="openInNewTab ? '_blank' : undefined" :rel="openInNewTab ? 'noopener noreferrer' : undefined" class="text-dark text-decoration-none">
      <div class="bg-light text-center border-bottom" style="height: 220px">
        <img v-if="book.HinhAnh && !imageError" :src="book.HinhAnh" :alt="book.TenSach" class="w-100 h-100 p-2" style="object-fit: contain" @error="imageError = true" />
        <div v-else class="h-100 d-flex align-items-center justify-content-center text-muted"><i class="fas fa-book fa-4x"></i></div>
      </div>
      <div class="card-body text-center fw-semibold">{{ book.TenSach }}</div>
    </router-link>
    <button type="button" class="btn btn-light rounded-circle shadow-sm position-absolute top-0 start-0 m-2" :aria-label="favorite ? 'Bỏ yêu thích' : 'Thêm yêu thích'" :title="favorite ? 'Bỏ yêu thích' : 'Thêm yêu thích'" :aria-pressed="favorite" @click="$emit('toggle')">
      <i :class="[favorite ? 'fas text-danger' : 'far text-secondary', 'fa-heart']"></i>
    </button>
    <span v-if="book.SoQuyen <= 0" class="badge bg-danger position-absolute top-0 end-0 m-2">Tạm hết</span>
  </div>
</template>
<script>
export default {
  props: { book: { type: Object, required: true }, favorite: Boolean, openInNewTab: Boolean },
  emits: ["toggle"],
  // Theo dõi lỗi tải ảnh để hiển thị biểu tượng thay thế.
  data() { return { imageError: false }; },
  // Thử tải lại ảnh khi URL bìa sách thay đổi.
  watch: { 'book.HinhAnh'() { this.imageError = false; } },
};
</script>
