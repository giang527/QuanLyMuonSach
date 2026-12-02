<template>
  <div class="row justify-content-center align-items-center" style="min-height: 75vh">
    <div class="col-md-5 col-lg-4">
      <div class="card shadow border-0">
        <div class="card-header bg-dark text-white text-center py-3">
          <h5 class="mb-0 fw-bold">ĐĂNG NHẬP</h5>
        </div>

        <div class="card-body p-4">
          <!-- Thông báo lỗi đăng nhập -->
          <div v-if="loginError" class="alert alert-danger py-2 small">
            {{ loginError }}
          </div>

          <form @submit.prevent="handleLogin">
            <div class="mb-3">
              <label class="form-label fw-semibold">Số điện thoại</label>
              <input
                type="text"
                class="form-control"
                v-model="form.Dienthoai"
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

            <button
              type="submit"
              class="btn btn-dark w-100 fw-semibold"
              :disabled="loading"
            >
              {{ loading ? "Đang xử lý..." : "Đăng nhập" }}
            </button>
          </form>

          <hr class="my-3" />

          <div class="text-center small">
            Chưa có tài khoản độc giả?
            <router-link
              to="/register"
              class="fw-semibold text-decoration-none"
            >
              Đăng ký tài khoản mới
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ReaderService from "../services/reader.service";

export default {
  name: "LoginView",
  data() {
    return {
      form: {
        Dienthoai: "",
        Password: "",
      },
      loading: false,
      loginError: "",
    };
  },

  // Hiển thị lý do đăng xuất khi được chuyển về trang đăng nhập do tài khoản bị khóa.
  mounted() {
    if (this.$route.query.locked === "1") {
      this.loginError = "Tài khoản của bạn đã bị khóa.";
    }
  },

  methods: {
    // Xác thực tài khoản độc giả, lưu phiên đăng nhập và xử lý trang đích.
    async handleLogin() {
      this.loading = true;
      this.loginError = "";

      try {
        const res = await ReaderService.login(this.form);

        localStorage.setItem("reader_token", res.token);
        localStorage.setItem("reader_user", JSON.stringify(res.user));

        // Khôi phục đường dẫn trước khi đăng nhập và giữ tham số mượn sách nếu có.
        const redirectPath = this.$route.query.redirect || "/";
        const borrowCode = this.$route.query.borrow;

        if (borrowCode) {
          this.$router.push({
            path: redirectPath,
            query: { borrow: borrowCode },
          });
        } else {
          this.$router.push(redirectPath);
        }
      } catch (error) {
        this.loginError =
          error.response?.data?.message ||
          "Không thể đăng nhập. Vui lòng thử lại.";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>