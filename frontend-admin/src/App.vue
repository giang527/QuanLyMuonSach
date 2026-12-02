<template>
  <div class="min-vh-100 bg-light">
    <AppHeader />
    <main :class="isLoginPage ? 'container py-5' : 'admin-main-content'">
      <router-view />
    </main>
  </div>
</template>

<script>
import AppHeader from "./components/AppHeader.vue";

export default {
  name: "App",
  components: {
    AppHeader,
  },
  computed: {
    // Xác định trang đăng nhập để điều chỉnh bố cục quản trị.
    isLoginPage() {
      return this.$route.path === "/login";
    },
  },
};
</script>

<style>
.admin-main-content {
  margin-left: 250px;
  padding-top: 84px !important;
}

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