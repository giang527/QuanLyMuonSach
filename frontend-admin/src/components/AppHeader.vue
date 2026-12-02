<template>
  <div v-if="user">
    <!-- Thanh điều hướng quản trị cố định bên trái -->
    <aside class="admin-sidebar text-white d-flex flex-column shadow">
      <!-- Logo / Tên hệ thống -->
      <div class="sidebar-brand p-3 border-bottom border-secondary d-flex align-items-center justify-content-center">
        <router-link class="text-white text-decoration-none fw-bold fs-6 text-uppercase" to="/muon-sach">
          QUẢN TRỊ MƯỢN SÁCH
        </router-link>
      </div>

      <!-- Danh sách các trang điều hướng -->
      <ul class="nav nav-pills flex-column p-3 gap-2 flex-grow-1">
        <li class="nav-item">
          <router-link class="nav-link d-flex align-items-center py-2 px-3" active-class="active" to="/muon-sach">
            <span>Duyệt Mượn/Trả</span>
          </router-link>
        </li>
        <li class="nav-item">
          <router-link class="nav-link d-flex align-items-center py-2 px-3" active-class="active" to="/sach">
            <span>Quản lý Sách</span>
          </router-link>
        </li>
        <li class="nav-item">
          <router-link class="nav-link d-flex align-items-center py-2 px-3" active-class="active" to="/danhmuc">
            <span>Danh Mục</span>
          </router-link>
        </li>
        <li class="nav-item">
          <router-link class="nav-link d-flex align-items-center py-2 px-3" active-class="active" to="/nhaxuatban">
            <span>Nhà Xuất Bản</span>
          </router-link>
        </li>
        <li class="nav-item">
          <router-link class="nav-link d-flex align-items-center py-2 px-3" active-class="active" to="/docgia">
            <span>Độc Giả</span>
          </router-link>
        </li>
        <li class="nav-item">
          <router-link class="nav-link d-flex align-items-center py-2 px-3" active-class="active" to="/thanh-toan"><span>Quản lý thanh toán</span></router-link>
        </li>
        <li class="nav-item" v-if="user.ChucVu === 'Quản lý'">
          <router-link class="nav-link d-flex align-items-center py-2 px-3" active-class="active" to="/nhanvien">
            <span>Nhân Viên</span>
          </router-link>
        </li>
      </ul>
    </aside>

    <!-- Thanh thông tin tài khoản và thao tác đăng xuất -->
    <header class="admin-topbar bg-white shadow-sm d-flex justify-content-end align-items-center px-4">
      <!-- Thông tin nhân viên đang đăng nhập -->
      <div class="d-flex align-items-center">
        <span class="me-3 text-dark">
          <strong>{{ user.HoTenNV }}</strong>
          <span class="badge bg-info text-dark ms-1">{{ user.ChucVu }}</span>
        </span>
        <button class="btn btn-outline-dark btn-sm fw-semibold" @click="handleLogout">
          <i class="fas fa-sign-out-alt me-1"></i>Đăng xuất
        </button>
      </div>
    </header>
  </div>
</template>

<script>
export default {
  name: "AppHeader",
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
  },
  methods: {
    // Đọc thông tin tài khoản từ bộ nhớ trình duyệt.
    loadUserFromStorage() {
      const rawUser = localStorage.getItem("admin_user");
      this.user = rawUser ? JSON.parse(rawUser) : null;
    },
    // Xóa thông tin phiên đăng nhập và điều hướng sau khi đăng xuất.
    handleLogout() {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");
      this.user = null;
      this.$router.push("/login");
    },
  },
};
</script>

<style scoped>
/* Thanh điều hướng cố định bên trái */
.admin-sidebar {
  position: fixed;
  top: 0;
  left: 0;
  width: 250px;
  height: 100vh;
  z-index: 1030;
  background-color: #111111 !important;
}

.sidebar-brand {
  height: 60px;
}

/* Topbar cố định phía trên, chừa phần Sidebar 250px bên trái */
.admin-topbar {
  position: fixed;
  top: 0;
  left: 250px;
  right: 0;
  height: 60px;
  z-index: 1020;
}

/* Hiệu ứng các nút điều hướng trên Sidebar */
.nav-pills .nav-link {
  color: rgba(255, 255, 255, 0.8) !important;
  font-weight: 500;
  border-radius: 8px;
  transition: all 0.2s ease-in-out;
}

.nav-pills .nav-link:hover {
  color: #ffffff !important;
  background-color: rgba(255, 255, 255, 0.12);
}

.nav-pills .nav-link.active {
  color: #000000 !important;
  font-weight: 700;
  background-color: #ffffff !important;
}
</style>