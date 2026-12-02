<template>
  <div class="row g-4">
    <!-- Cột trái: Thông tin cá nhân -->
    <div class="col-lg-7">
      <div class="card shadow-sm border-0 h-100">
        <div class="card-header bg-dark text-white py-3 d-flex justify-content-between align-items-center">
          <h5 class="mb-0 fw-bold">
            <i class="fas fa-id-card me-2"></i>THÔNG TIN CÁ NHÂN
          </h5>
          <span class="badge bg-light text-dark">Mã độc giả: {{ profileForm.MaDocGia }}</span>
        </div>
        <div class="card-body p-4">
          <form @submit.prevent="handleUpdateProfile" class="row g-3">
            <div class="col-md-7">
              <label class="form-label fw-semibold">Họ lót</label>
              <input type="text" class="form-control" v-model="profileForm.HoLot" required />
            </div>
            <div class="col-md-5">
              <label class="form-label fw-semibold">Tên</label>
              <input type="text" class="form-control" v-model="profileForm.Ten" required />
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold">Ngày sinh</label>
              <input type="date" class="form-control" v-model="profileForm.NgaySinh" required />
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold">Phái</label>
              <select class="form-select" v-model="profileForm.Phai" required>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>

            <div class="col-md-12">
              <label class="form-label fw-semibold">Số điện thoại (Dùng để đăng nhập)</label>
              <input type="text" class="form-control" v-model="profileForm.Dienthoai" required />
            </div>

            <div class="col-md-12">
              <label class="form-label fw-semibold">Địa chỉ</label>
              <input type="text" class="form-control" v-model="profileForm.DiaChi" required />
            </div>

            <div class="col-12 text-end mt-4">
              <button type="submit" class="btn btn-dark px-4 fw-semibold" :disabled="savingProfile">
                <i class="fas fa-save me-1"></i>
                {{ savingProfile ? "Đang lưu..." : "Lưu thay đổi" }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Cột phải: Đổi mật khẩu -->
    <div class="col-lg-5">
      <div class="card shadow-sm border-0 h-100">
        <div class="card-header bg-dark text-white py-3">
          <h5 class="mb-0 fw-bold">
            <i class="fas fa-key me-2"></i>ĐỔI MẬT KHẨU
          </h5>
        </div>
        <div class="card-body p-4">
          <form @submit.prevent="handleChangePassword">
            <div class="mb-3">
              <label class="form-label fw-semibold">Mật khẩu hiện tại</label>
              <input
                type="password"
                class="form-control"
                v-model="passwordForm.oldPassword"
                placeholder="Nhập mật khẩu đang dùng"
                required
              />
            </div>

            <div class="mb-3">
              <label class="form-label fw-semibold">Mật khẩu mới</label>
              <input
                type="password"
                class="form-control"
                v-model="passwordForm.newPassword"
                placeholder="Nhập mật khẩu mới"
                required
              />
            </div>

            <div class="mb-4">
              <label class="form-label fw-semibold">Xác nhận mật khẩu mới</label>
              <input
                type="password"
                class="form-control"
                v-model="passwordForm.confirmPassword"
                placeholder="Nhập lại mật khẩu mới"
                required
              />
            </div>

            <button type="submit" class="btn btn-outline-dark w-100 fw-semibold" :disabled="savingPassword">
              <i class="fas fa-lock me-1"></i>
              {{ savingPassword ? "Đang xử lý..." : "Cập nhật mật khẩu" }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ReaderService from "../services/reader.service";
import { showAlert, showToast } from "../utils/swal.util";

export default {
  name: "ProfileView",
  data() {
    return {
      profileForm: {
        MaDocGia: "",
        HoLot: "",
        Ten: "",
        NgaySinh: "",
        Phai: "Nam",
        Dienthoai: "",
        DiaChi: "",
      },
      passwordForm: {
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      },
      savingProfile: false,
      savingPassword: false,
    };
  },
  mounted() {
    this.fetchProfile();
  },
  methods: {
    // Tải hồ sơ và chuyển ngày sinh về định dạng của ô nhập ngày.
    async fetchProfile() {
      try {
        const data = await ReaderService.getProfile();
        this.profileForm = {
          MaDocGia: data.MaDocGia || "",
          HoLot: data.HoLot || "",
          Ten: data.Ten || "",
          NgaySinh: data.NgaySinh ? new Date(data.NgaySinh).toISOString().split("T")[0] : "",
          Phai: data.Phai || "Nam",
          Dienthoai: data.Dienthoai || "",
          DiaChi: data.DiaChi || "",
        };
      } catch (error) {
        showAlert("Lỗi!", "Không thể tải thông tin hồ sơ cá nhân", "error");
      }
    },

    // Lưu thông tin cá nhân và đồng bộ thông tin tài khoản trong trình duyệt.
    async handleUpdateProfile() {
      this.savingProfile = true;
      try {
        const updatedUser = await ReaderService.updateProfile(this.profileForm);
        // Cập nhật lại localStorage và phát sự kiện để ReaderHeader cập nhật tên ngay lập tức
        localStorage.setItem("reader_user", JSON.stringify(updatedUser));
        window.dispatchEvent(new Event("reader-user-updated"));

        showToast("Đã cập nhật thông tin cá nhân.");
      } catch (error) {
        showAlert(
          "Không thể cập nhật!",
          error.response?.data?.message || "Lỗi khi lưu thông tin cá nhân",
          "error"
        );
      } finally {
        this.savingProfile = false;
      }
    },

    // Kiểm tra xác nhận mật khẩu mới rồi gửi yêu cầu đổi mật khẩu.
    async handleChangePassword() {
      if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
        return showAlert("Lỗi xác nhận!", "Mật khẩu mới và xác nhận mật khẩu không khớp!", "warning");
      }
      if (this.passwordForm.newPassword === this.passwordForm.oldPassword) {
        return showAlert("Lưu ý!", "Mật khẩu mới phải khác mật khẩu hiện tại!", "warning");
      }

      this.savingPassword = true;
      try {
        await ReaderService.changePassword({
          oldPassword: this.passwordForm.oldPassword,
          newPassword: this.passwordForm.newPassword,
        });

        this.passwordForm.oldPassword = "";
        this.passwordForm.newPassword = "";
        this.passwordForm.confirmPassword = "";

        showToast("Đã thay đổi mật khẩu.");
      } catch (error) {
        showAlert(
          "Đổi mật khẩu thất bại!",
          error.response?.data?.message || "Mật khẩu hiện tại không đúng",
          "error"
        );
      } finally {
        this.savingPassword = false;
      }
    },
  },
};
</script>