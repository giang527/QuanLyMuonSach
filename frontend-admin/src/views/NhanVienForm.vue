<template>
  <div class="row justify-content-center">
    <div class="col-md-6">
      <div class="card shadow-sm">
        <div class="card-header bg-white py-3">
          <h5 class="mb-0 fw-bold">THÊM NHÂN VIÊN MỚI</h5>
        </div>
        <div class="card-body">
          <form @submit.prevent="handleSubmit">
            <div class="mb-3">
              <label class="form-label fw-semibold">Họ và Tên Nhân viên</label>
              <input type="text" class="form-control" v-model="form.HoTenNV" required />
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Số điện thoại</label>
              <input type="text" class="form-control" v-model="form.SoDienThoai" required />
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Mật khẩu khởi tạo</label>
              <input type="password" class="form-control" v-model="form.Password" required />
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Địa chỉ</label>
              <input type="text" class="form-control" v-model="form.DiaChi" required />
            </div>
            <div class="d-flex justify-content-end gap-2">
              <router-link to="/nhanvien" class="btn btn-outline-dark">Hủy</router-link>
              <button type="submit" class="btn btn-dark">
                Tạo tài khoản Nhân viên
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";

export default {
  name: "NhanVienAdd",
  data() {
    return {
      form: {
        HoTenNV: "",
        SoDienThoai: "",
        Password: "",
        DiaChi: "",
      },
    };
  },
  methods: {
    // Gửi thông tin tạo tài khoản nhân viên và trở về danh sách.
    async handleSubmit() {
      try {
        await AdminService.createNhanVien(this.form);
        this.$router.push("/nhanvien");
      } catch (error) {
        alert(error.response?.data?.message || "Lỗi khi thêm nhân viên");
      }
    },
  },
};
</script>