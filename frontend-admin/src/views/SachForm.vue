<template>
  <div class="card shadow-sm mx-auto" style="max-width: 850px">
    <div class="card-header bg-dark text-white py-3">
      <h5 class="mb-0 fw-bold">
        {{ isEdit ? `HIỆU CHỈNH SÁCH (${form.MaSach})` : "THÊM SÁCH MỚI" }}
      </h5>
    </div>
    <div class="card-body p-4">
      <form @submit.prevent="handleSubmit" class="row g-3">
        <!-- Cột trái: Các trường thông tin -->
        <div class="col-md-8">
          <div class="row g-3">
            <div class="col-md-8">
              <label class="form-label fw-semibold">Tên Sách</label>
              <input type="text" class="form-control" v-model="form.TenSach" required />
            </div>

            <div class="col-md-4">
              <label class="form-label fw-semibold">Tác giả</label>
              <input type="text" class="form-control" v-model="form.TacGia" required />
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold">Danh Mục Sách</label>
              <select class="form-select" v-model="form.MaDM" required>
                <option value="" disabled>-- Chọn Danh Mục --</option>
                <option v-for="dm in danhMucList" :key="dm.MaDM" :value="dm.MaDM">
                  {{ dm.TenDM }} ({{ dm.MaDM }})
                </option>
              </select>
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold">Nhà Xuất Bản</label>
              <select class="form-select" v-model="form.MaNXB" required>
                <option value="" disabled>-- Chọn Nhà Xuất Bản --</option>
                <option v-for="nxb in nxbList" :key="nxb.MaNXB" :value="nxb.MaNXB">
                  {{ nxb.TenNXB }} ({{ nxb.MaNXB }})
                </option>
              </select>
            </div>

            <div class="col-md-4">
              <label class="form-label fw-semibold">Giá bìa (VNĐ)</label>
              <input type="number" class="form-control" v-model.number="form.DonGia" min="0" step="1" required />
            </div>

            <div class="col-md-4">
              <label class="form-label fw-semibold">Số quyển khả dụng</label>
              <input type="number" class="form-control" v-model.number="form.SoQuyen" min="0" step="1" required />
            </div>

            <div class="col-md-4">
              <label class="form-label fw-semibold">Năm xuất bản</label>
              <input type="number" class="form-control" v-model.number="form.NamXuatBan" min="1900" max="2100" required />
            </div>

            <div class="col-12">
              <label class="form-label fw-semibold">Mô tả</label>
              <textarea class="form-control" rows="4" v-model="form.MoTa" />
            </div>
            <div class="col-md-12">
              <label class="form-label fw-semibold">Link ảnh bìa sách (URL)</label>
              <input
                type="url"
                class="form-control"
                v-model="form.HinhAnh"
                @input="imageError = false"
                placeholder="https://example.com/anh-bia-sach.jpg"
              />
            </div>
          </div>
        </div>

        <!-- Khu vực xem trước ảnh bìa từ URL -->
        <div class="col-md-4 d-flex flex-column align-items-center justify-content-center border-start">
          <span class="small text-muted mb-2 fw-semibold">Xem trước ảnh bìa</span>
          <div
            class="border rounded bg-white d-flex align-items-center justify-content-center overflow-hidden shadow-sm"
            style="width: 180px; height: 180px"
          >
            <img
              v-if="hasValidImage"
              :src="form.HinhAnh.trim()"
              alt="Preview"
              class="w-100 h-100"
              style="object-fit: contain"
              @error="imageError = true"
            />
          </div>
        </div>

        <div class="col-12 d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
          <router-link to="/sach" class="btn btn-outline-dark">Hủy</router-link>
          <button type="submit" class="btn btn-dark px-4" :disabled="loading || saving || (isEdit && !form.MaSach)">Lưu</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";
import { showAlert, showToast } from "../utils/swal.util";

// Khởi tạo dữ liệu mặc định cho biểu mẫu thêm sách.
function createEmptyForm() {
  return {
    MaSach: "",
    TenSach: "",
    TacGia: "",
    MaDM: "",
    MaNXB: "",
    DonGia: 50000,
    SoQuyen: 5,
    NamXuatBan: new Date().getFullYear(),
    HinhAnh: "",
    MoTa: "",
  };
}

export default {
  name: "SachForm",
  data() {
    return {
      nxbList: [],
      danhMucList: [],
      form: createEmptyForm(),
      isEdit: false,
      saving: false,
      loading: true,
      // Số quyển khả dụng tại thời điểm bắt đầu chỉnh sửa.
      initialStock: null,
      // Ghi nhận lỗi khi trình duyệt tải ảnh xem trước.
      imageError: false,
    };
  },
  computed: {
    // Xác định có thể hiển thị ảnh xem trước từ URL đã nhập.
    hasValidImage() {
      return Boolean(this.form.HinhAnh && this.form.HinhAnh.trim() !== "" && !this.imageError);
    },
  },
  // Tải dữ liệu lựa chọn và thông tin sách khi chỉnh sửa.
  async mounted() {
    // Tải độc lập danh mục và nhà xuất bản để lỗi của một API không ảnh hưởng dữ liệu còn lại.
    try {
      this.nxbList = await AdminService.getAllNXB();
    } catch (e) {
      this.nxbList = [];
    }

    try {
      this.danhMucList = await AdminService.getAllDanhMuc();
    } catch (e) {
      this.danhMucList = [];
    }

    // Lấy mã sách từ tham số định tuyến để xác định chế độ chỉnh sửa.
    const maSach = this.$route.params.id || this.$route.params.maSach;

    if (maSach) {
      this.isEdit = true;
      try {
        const found = await AdminService.getSach(maSach);
        if (found) {
          this.initialStock = found.SoQuyen ?? 0;
          this.form = {
            MaSach: found.MaSach,
            TenSach: found.TenSach || "",
            TacGia: found.TacGia || "",
            MaDM: found.MaDM || "",
            MaNXB: found.MaNXB || "",
            DonGia: found.DonGia ?? 0,
            SoQuyen: found.SoQuyen ?? 0,
            NamXuatBan: found.NamXuatBan || new Date().getFullYear(),
            HinhAnh: found.HinhAnh || "",
            MoTa: found.MoTa || "",
          };
        } else {
          showAlert("Không tìm thấy!", `Không tìm thấy sách có mã ${maSach}`, "warning");
        }
      } catch (error) {
        await showAlert("Lỗi!", "Không thể tải thông tin chi tiết sách", "error");
        this.$router.push("/sach");
      }
    }
    this.loading = false;
  },
  methods: {
    // Lưu thông tin sách, gửi số lượng ban đầu khi chỉnh sửa để kiểm tra xung đột.
    async handleSubmit() {
      if (this.loading || this.saving) return;
      this.saving = true;
      try {
        if (this.isEdit) {
          await AdminService.updateSach(this.form.MaSach, { ...this.form, SoQuyenBanDau: this.initialStock });
          await showAlert("Thành công!", "Đã cập nhật thông tin sách.", "success");
          this.$router.push("/sach");
        } else {
          await AdminService.createSach(this.form);
          this.form = createEmptyForm();
          this.initialStock = null;
          this.imageError = false;
          showToast("Đã thêm sách mới.");
        }
      } catch (error) {
        showAlert("Lỗi!", error.response?.data?.message || "Lỗi khi lưu thông tin sách", "error");
      } finally { this.saving = false; }
    },
  },
};
</script>