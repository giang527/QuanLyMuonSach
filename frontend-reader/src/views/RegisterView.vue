<template>
  <div class="row justify-content-center">
    <div class="col-md-7 col-lg-6">
      <div class="card shadow border-0">
        <div class="card-header bg-dark text-white text-center py-3">
          <h5 class="mb-0 fw-bold">ĐĂNG KÝ TÀI KHOẢN</h5>
        </div>
        <div class="card-body p-4">
          <form @submit.prevent="handleRegister" class="row g-3">
            <div class="col-md-7">
              <label class="form-label fw-semibold">Họ</label>
              <input type="text" class="form-control" v-model="form.HoLot" placeholder="VD: Nguyễn Văn" required />
            </div>
            <div class="col-md-5">
              <label class="form-label fw-semibold">Tên</label>
              <input type="text" class="form-control" v-model="form.Ten" placeholder="VD: An" required />
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold">Ngày sinh</label>
              <input type="date" class="form-control" v-model="form.NgaySinh" required />
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold">Phái</label>
              <select class="form-select" v-model="form.Phai" required>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold">Số điện thoại</label>
              <input type="text" class="form-control" v-model="form.Dienthoai" required />
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold">Mật khẩu</label>
              <input type="password" class="form-control" v-model="form.Password" required />
            </div>
            <div class="col-12">
              <label class="form-label fw-semibold">Địa chỉ</label>
              <input type="text" class="form-control" v-model="form.DiaChi" required />
            </div>
            <div class="col-12 mt-4">
              <button type="submit" class="btn btn-dark w-100 fw-semibold">
                Đăng ký
              </button>
            </div>
          </form>
          <hr class="my-3" />
          <div class="text-center small">
            Đã có tài khoản độc giả?
            <router-link to="/login" class="fw-semibold text-decoration-none">
              Đăng nhập
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ReaderService from "../services/reader.service";
import { showAlert } from "../utils/swal.util";

export default {
  name: "RegisterView",
  data() {
    return {
      form: {
        HoLot: "",
        Ten: "",
        NgaySinh: "2004-01-01",
        Phai: "Nam",
        Dienthoai: "",
        Password: "",
        DiaChi: "",
      },
    };
  },
  methods: {
    // Gửi thông tin đăng ký và chuyển sang trang đăng nhập khi thành công.
    async handleRegister() {
      try {
        const newReader = await ReaderService.register(this.form);
        await showAlert(
          "Đăng ký thành công!",
          `Vui lòng đăng nhập`,
          "success"
        );
        this.$router.push("/login");
      } catch (error) {
        showAlert(
          "Đăng ký thất bại!",
          error.response?.data?.message || "Không thể đăng ký tài khoản",
          "error"
        );
      }
    },
  },
};
</script>