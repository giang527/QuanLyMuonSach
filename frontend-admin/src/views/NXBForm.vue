<template>
  <div class="row justify-content-center">
    <div class="col-md-6">
      <div class="card shadow-sm">
        <div class="card-header bg-white py-3">
          <h5 class="mb-0 fw-bold">
            {{ isEdit ? `CHỈNH SỬA NHÀ XUẤT BẢN (${$route.params.maNXB})` : "THÊM NHÀ XUẤT BẢN MỚI" }}
          </h5>
        </div>
        <div class="card-body">
          <form @submit.prevent="handleSubmit">
            <div class="mb-3">
              <label class="form-label fw-semibold">Tên Nhà Xuất Bản</label>
              <input type="text" class="form-control" v-model="form.TenNXB" required />
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Địa chỉ</label>
              <input type="text" class="form-control" v-model="form.DiaChi" required />
            </div>
            <div class="d-flex justify-content-end gap-2">
              <router-link to="/nhaxuatban" class="btn btn-outline-dark">Hủy</router-link>
              <button type="submit" class="btn btn-dark">
                Lưu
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
  name: "NXBForm",
  data() {
    return {
      form: {
        TenNXB: "",
        DiaChi: "",
      },
    };
  },
  computed: {
    // Xác định chế độ chỉnh sửa dựa trên mã nhà xuất bản trong URL.
    isEdit() {
      return Boolean(this.$route.params.maNXB);
    },
  },
  // Tải dữ liệu nhà xuất bản khi mở biểu mẫu chỉnh sửa.
  async mounted() {
    if (this.isEdit) {
      try {
        const data = await AdminService.getNXB(this.$route.params.maNXB);
        this.form.TenNXB = data.TenNXB;
        this.form.DiaChi = data.DiaChi;
      } catch (error) {
        alert("Không tìm thấy Nhà Xuất Bản!");
        this.$router.push("/nhaxuatban");
      }
    }
  },
  methods: {
    // Thêm mới hoặc cập nhật nhà xuất bản rồi trở về danh sách.
    async handleSubmit() {
      try {
        if (this.isEdit) {
          await AdminService.updateNXB(this.$route.params.maNXB, this.form);
        } else {
          await AdminService.createNXB(this.form);
        }
        this.$router.push("/nhaxuatban");
      } catch (error) {
        alert(error.response?.data?.message || "Có lỗi xảy ra khi lưu!");
      }
    },
  },
};
</script>