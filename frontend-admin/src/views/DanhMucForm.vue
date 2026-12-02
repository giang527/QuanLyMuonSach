<template>
  <div class="card shadow-sm mx-auto" style="max-width: 600px">
    <div class="card-header bg-white py-3">
      <h5 class="mb-0 fw-bold">
        {{ isEdit ? `HIỆU CHỈNH DANH MỤC (${form.MaDM})` : "THÊM DANH MỤC SÁCH MỚI" }}
      </h5>
    </div>
    <div class="card-body p-4">
      <form @submit.prevent="handleSubmit">
        <div class="mb-3">
          <label class="form-label fw-semibold">Tên Danh Mục</label>
          <input
            type="text"
            class="form-control"
            v-model="form.TenDM"
            required
          />
        </div>
        <div class="mb-3">
          <label class="form-label fw-semibold">Mô tả</label>
          <textarea
            class="form-control"
            rows="3"
            v-model="form.MoTa"
            placeholder="(không bắt buộc)"
          ></textarea>
        </div>
        <div class="d-flex justify-content-end gap-2 mt-4">
          <router-link to="/danhmuc" class="btn btn-outline-dark">Hủy</router-link>
          <button type="submit" class="btn btn-dark px-4">Lưu</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";
import { showAlert } from "../utils/swal.util";

export default {
  name: "DanhMucForm",
  data() {
    return {
      form: {
        MaDM: "",
        TenDM: "",
        MoTa: "",
      },
      isEdit: false,
    };
  },
  // Nạp dữ liệu danh mục vào biểu mẫu khi chỉnh sửa.
  async mounted() {
    const maDM = this.$route.params.id;
    if (maDM) {
      this.isEdit = true;
      const allDM = await AdminService.getAllDanhMuc();
      const found = allDM.find((item) => item.MaDM === maDM);
      if (found) {
        this.form = {
          MaDM: found.MaDM,
          TenDM: found.TenDM,
          MoTa: found.MoTa || "",
        };
      }
    }
  },
  methods: {
    // Lưu danh mục mới hoặc cập nhật danh mục hiện có.
    async handleSubmit() {
      try {
        if (this.isEdit) {
          await AdminService.updateDanhMuc(this.form.MaDM, this.form);
          await showAlert("Thành công!", "Đã cập nhật danh mục sách.", "success");
        } else {
          await AdminService.createDanhMuc(this.form);
        }
        this.$router.push("/danhmuc");
      } catch (error) {
        showAlert("Lỗi!", error.response?.data?.message || "Lỗi khi lưu danh mục", "error");
      }
    },
  },
};
</script>