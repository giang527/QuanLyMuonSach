<template>
  <nav class="navbar navbar-expand-lg navbar-dark shadow-sm mb-4 py-2 reader-navbar">
    <div class="container">
      <router-link class="navbar-brand fw-bold" to="/">
        <i class="fas fa-book-open me-2"></i>THƯ VIỆN TRỰC TUYẾN
      </router-link>

      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#readerNav">
        <span class="navbar-toggler-icon"></span>
      </button>

      <div class="collapse navbar-collapse" id="readerNav">
        <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-1">
          <li class="nav-item">
            <router-link class="nav-link px-3" active-class="active" to="/">
              <i class="fas fa-search me-1"></i>Tra cứu
            </router-link>
          </li>
          <li class="nav-item" v-if="user">
            <router-link class="nav-link px-3" active-class="active" to="/lich-su-muon">
              <i class="fas fa-history me-1"></i>Lịch sử mượn
            </router-link>
          </li>
          <li class="nav-item" v-if="user">
            <router-link class="nav-link px-3" active-class="active" to="/yeu-thich"><i class="fas fa-heart me-1"></i>Yêu thích</router-link>
          </li>
          <li class="nav-item" v-if="user">
            <router-link class="nav-link px-3" active-class="active" to="/thanh-toan"><i class="fas fa-credit-card me-1"></i>Thanh toán</router-link>
          </li>
        </ul>

        <!-- Nếu ĐÃ đăng nhập -->
        <div v-if="user" class="d-flex align-items-center text-white">
          <span class="me-3">
            Xin chào,
            <router-link
              to="/ho-so"
              class="profile-link text-white text-decoration-none px-2 py-1 rounded"
              title="Bấm để xem và chỉnh sửa hồ sơ cá nhân"
            >
              <i class="fas fa-user-circle me-1"></i>
              <strong>{{ user.HoLot }} {{ user.Ten }}</strong>
            </router-link>
          </span>
          <button class="btn btn-outline-light btn-sm" @click="handleLogout">
            <i class="fas fa-sign-out-alt me-1"></i>Đăng xuất
          </button>
        </div>

        <!-- Nếu CHƯA đăng nhập -->
        <div v-else class="d-flex gap-2">
          <router-link to="/login" class="btn btn-light btn-sm fw-semibold text-dark">
            <i class="fas fa-sign-in-alt me-1"></i>Đăng nhập
          </router-link>
          <router-link to="/register" class="btn btn-outline-light btn-sm">
            <i class="fas fa-user-plus me-1"></i>Đăng ký
          </router-link>
        </div>
      </div>
    </div>
  </nav>
</template>

<script>
export default {
  name: "ReaderHeader",
  data() {
    return {
      user: null,
    };
  },
  watch: {
    $route() {
      this.loadUserFromStorage();
    },
  },
  mounted() {
    this.loadUserFromStorage();
    // Lắng nghe sự kiện khi người dùng cập nhật tên mới ở trang Hồ sơ
    window.addEventListener("reader-user-updated", this.loadUserFromStorage);
  },
  beforeUnmount() {
    window.removeEventListener("reader-user-updated", this.loadUserFromStorage);
  },
  methods: {
    // Đọc thông tin tài khoản từ bộ nhớ trình duyệt.
    loadUserFromStorage() {
      const rawUser = localStorage.getItem("reader_user");
      this.user = rawUser ? JSON.parse(rawUser) : null;
    },
    // Xóa thông tin phiên đăng nhập và điều hướng sau khi đăng xuất.
    handleLogout() {
      localStorage.removeItem("reader_token");
      localStorage.removeItem("reader_user");
      this.user = null;
      this.$router.push("/login");
    },
  },
};
</script>

<style scoped>
.reader-navbar {
  background-color: #111111 !important;
}
.navbar-nav .nav-link {
  color: rgba(255, 255, 255, 0.85) !important;
  font-weight: 500;
  border-radius: 6px;
  transition: all 0.2s ease-in-out;
}
.navbar-nav .nav-link:hover {
  color: #ffffff !important;
  background-color: rgba(255, 255, 255, 0.15);
}
.navbar-nav .nav-link.active {
  color: black !important;
  font-weight: 700;
  background-color: white;
}
.profile-link {
  transition: all 0.2s ease-in-out;
}
.profile-link:hover,
.profile-link.router-link-active {
  background-color: rgba(255, 255, 255, 0.2);
  text-decoration: underline !important;
}
</style>