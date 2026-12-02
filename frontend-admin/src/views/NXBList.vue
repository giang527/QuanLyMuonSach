<template>
  <div class="card shadow-sm">
    <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center py-3 gap-2">
      <h5 class="mb-0 fw-bold">DANH SÁCH NHÀ XUẤT BẢN</h5>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <!-- Ô tìm kiếm theo Mã NXB hoặc Tên NXB -->
        <div class="input-group input-group-sm" style="width: 250px">
          <span class="input-group-text bg-white text-muted">
            <i class="fas fa-search"></i>
          </span>
          <input
            type="text"
            class="form-control"
            v-model="searchQuery"
            placeholder="Mã hoặc tên NXB..."
          />
          <button
            v-if="searchQuery"
            class="btn btn-outline-secondary"
            type="button"
            @click="searchQuery = ''"
            title="Xóa từ khóa"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>

        <router-link to="/nhaxuatban/add" class="btn btn-dark btn-sm">
          <i class="fas fa-plus me-1"></i>Thêm Nhà Xuất Bản
        </router-link>
      </div>
    </div>

    <div class="card-body table-responsive">
      <table class="table table-bordered table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th class="text-center">Mã</th>
            <th>Tên Nhà Xuất Bản</th>
            <th>Địa chỉ</th>
            <th class="text-center" style="width: 130px">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="nxb in filteredNXBList" :key="nxb.MaNXB">
            <td class="fw-bold text-center">{{ nxb.MaNXB }}</td>
            <td>{{ nxb.TenNXB }}</td>
            <td>{{ nxb.DiaChi }}</td>
            <td class="text-center">
              <router-link
                :to="`/nhaxuatban/edit/${nxb.MaNXB}`"
                class="btn btn-sm btn-dark me-2"
              >
                <i class="fas fa-edit"></i>
              </router-link>
              <button
                class="btn btn-sm btn-danger"
                @click="handleDelete(nxb)"
              >
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
          <tr v-if="filteredNXBList.length === 0">
            <td colspan="4" class="text-center text-muted py-4">
              Không tìm thấy Nhà xuất bản nào phù hợp.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import AdminService from "../services/admin.service";
import { showAlert, showConfirm } from "../utils/swal.util";

export default {
  name: "NXBList",
  data() {
    return {
      nxbList: [],
      searchQuery: "",
    };
  },
  computed: {
    // Lọc nhà xuất bản theo mã hoặc tên.
    filteredNXBList() {
      const q = this.searchQuery.trim().toLowerCase();
      if (!q) return this.nxbList;

      return this.nxbList.filter((nxb) => {
        const maNXB = (nxb.MaNXB || "").toLowerCase();
        const tenNXB = (nxb.TenNXB || "").toLowerCase();
        return maNXB.includes(q) || tenNXB.includes(q);
      });
    },
  },
  mounted() {
    this.fetchNXB();
  },
  methods: {
    // Tải danh sách nhà xuất bản từ API.
    async fetchNXB() {
      try {
        this.nxbList = await AdminService.getAllNXB();
      } catch (error) {
        showAlert("Lỗi!", "Lỗi khi tải danh sách NXB", "error");
      }
    },
    // Xác nhận và thực hiện xóa nhà xuất bản.
    async handleDelete(nxb) {
      const confirmed = await showConfirm(
        "Xác nhận xóa NXB?",
        `Bạn có chắc chắn muốn xóa Nhà xuất bản "${nxb.TenNXB}" không?`,
      );
      if (!confirmed) return;

      try {
        await AdminService.deleteNXB(nxb.MaNXB);
        showAlert("Thành công!", `Đã xóa "${nxb.TenNXB}".`, "success");
        this.fetchNXB();
      } catch (error) {
        showAlert(
          "Không thể xóa!",
          error.response?.data?.message || "Lỗi khi xóa NXB",
          "error",
        );
      }
    },
  },
};
</script>