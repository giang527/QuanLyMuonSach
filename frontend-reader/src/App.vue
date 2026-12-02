<template>
  <div class="min-vh-100 bg-light">
    <ReaderHeader />
    <FineAlert />
    <div class="container pb-5">
      <router-view />
    </div>
  </div>
</template>

<script>
// Bố cục chung của giao diện độc giả, kết hợp thanh điều hướng, cảnh báo phí và nội dung route.
import FineAlert from "./components/FineAlert.vue";
import ReaderHeader from "./components/ReaderHeader.vue";

export default {
  name: "App",
  components: {
    ReaderHeader,
    FineAlert,
  },
};
</script>

<style>
/* Đồng bộ màu nền tối của Bootstrap với giao diện hệ thống. */
:root {
  --bs-dark: #000000;
  --bs-dark-rgb: 17, 17, 17;
}

.bg-dark {
  background-color: #000000 !important; 
}

.btn-dark {
  background-color: #000000 !important;
  border-color: #000000 !important;
}

.btn-dark:hover,
.btn-dark:focus {
  background-color: #2b2b2b !important;
  border-color: #2b2b2b !important;
}

.btn-outline-dark {
  color: #000000 !important;
  border-color: #000000 !important;
}

.btn-outline-dark:hover {
  color: #ffffff !important;
  background-color: #000000 !important;
  border-color: #000000 !important;
}
</style>