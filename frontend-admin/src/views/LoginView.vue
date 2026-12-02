<template>
  <div class="row justify-content-center align-items-center" style="min-height: 80vh">
    <div class="col-md-5 col-lg-4">
      <div class="card shadow">
        <div class="card-header bg-dark text-white text-center py-3">
          <h5 class="mb-0"><i class="fas fa-lock me-2"></i>ĐĂNG NHẬP NHÂN VIÊN</h5>
        </div>
        <div class="card-body p-4">
          <div v-if="errorMessage" class="alert alert-danger py-2">{{ errorMessage }}</div>

          <form @submit.prevent="submitLogin">
            <div class="mb-3">
              <label class="form-label fw-semibold">Số điện thoại</label>
              <input
                type="text"
                class="form-control"
                v-model="form.SoDienThoai"
                placeholder="Nhập số điện thoại"
                required
              />
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Mật khẩu</label>
              <input
                type="password"
                class="form-control"
                v-model="form.Password"
                placeholder="Nhập mật khẩu"
                required
              />
            </div>
            <button type="submit" class="btn btn-dark w-100" :disabled="loading">
              {{ loading ? "Đang xử lý..." : "Đăng nhập" }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";

export default {
  name: "LoginView",
  data() {
    return {
      form: {
        SoDienThoai: "",
        Password: "",
      },
      errorMessage: "",
      loading: false,
    };
  },
  methods: {
    // Xác thực tài khoản nhân viên, lưu phiên đăng nhập và điều hướng.
    async submitLogin() {
      this.errorMessage = "";
      this.loading = true;
      try {
        const response = await AdminService.login(this.form);
        // Lưu Token và thông tin Nhân viên vào localStorage
        localStorage.setItem("admin_token", response.token);
        localStorage.setItem("admin_user", JSON.stringify(response.user));
        this.$router.push("/muon-sach");
      } catch (error) {
        this.errorMessage = error.response?.data?.message || "Đăng nhập thất bại!";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>