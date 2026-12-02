<template>
  <div class="card shadow-sm">
    <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
      <h5 class="mb-0 fw-bold">QUẢN LÝ NHÂN VIÊN</h5>
      <router-link to="/nhanvien/add" class="btn btn-dark btn-sm">
        <i class="fas fa-user-plus me-1"></i>Thêm Nhân Viên
      </router-link>
    </div>
    <div class="card-body table-responsive">
      <table class="table table-bordered table-hover align-middle">
        <thead class="table-light">
          <tr>
            <th class="text-center">MSNV</th>
            <th>Họ tên</th>
            <th class="text-center">Chức vụ</th>
            <th class="text-center">Số điện thoại</th>
            <th>Địa chỉ</th>
            <th class="text-center">Trạng thái</th>
            <th class="text-center">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="nv in nhanVienList" :key="nv.MSNV">
            <td class="fw-bold text-center">{{ nv.MSNV }}</td>
            <td>{{ nv.HoTenNV }}</td>
            <td class="text-center">
              <span :class="['badge', nv.ChucVu === 'Quản lý' ? 'bg-warning text-dark' : 'bg-info text-dark']">
                {{ nv.ChucVu }}
              </span>
            </td>
            <td class="text-center">{{ nv.SoDienThoai }}</td>
            <td>{{ nv.DiaChi }}</td>
            <td class="text-center">
              <span :class="['badge', nv.TrangThai ? 'bg-success' : 'bg-danger']">
                {{ nv.TrangThai ? "Hoạt động" : "Đã khóa" }}
              </span>
            </td>
            <td class="text-center">
              <button
                :class="['btn btn-sm', nv.TrangThai ? 'btn-outline-danger' : 'btn-outline-success']"
                @click="toggleStatus(nv.MSNV)"
              >
                <i :class="['fas', nv.TrangThai ? 'fa-lock' : 'fa-unlock']"></i>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";

export default {
  name: "NhanVienList",
  data() {
    return {
      nhanVienList: [],
    };
  },
  mounted() {
    this.fetchNhanVien();
  },
  methods: {
    // Tải danh sách nhân viên.
    async fetchNhanVien() {
      try {
        this.nhanVienList = await AdminService.getAllNhanVien();
      } catch (error) {
        alert(error.response?.data?.message || "Lỗi tải danh sách nhân viên");
      }
    },
    // Thay đổi trạng thái tài khoản nhân viên và cập nhật danh sách.
    async toggleStatus(msnv) {
      try {
        await AdminService.toggleNhanVienStatus(msnv);
        this.fetchNhanVien();
      } catch (error) {
        alert("Lỗi đổi trạng thái nhân viên");
      }
    },
  },
};
</script>