<template>
  <div
    class="d-flex flex-column justify-content-center align-items-center text-center"
    style="min-height: 65vh"
  >
    <h1 class="display-1 fw-bold">404</h1>

    <h4 class="fw-semibold">Không tìm thấy trang</h4>

    <p class="text-muted mb-4">
      Trang bạn đang tìm kiếm không tồn tại hoặc đã bị di chuyển.
    </p>

    <router-link to="/" class="btn btn-dark px-4">
      Quay về trang chủ
    </router-link>
  </div>
</template>

<script>
// Component hiển thị khi không tìm thấy đường dẫn giao diện quản trị.
export default {
  name: "NotFoundView",
};
</script>