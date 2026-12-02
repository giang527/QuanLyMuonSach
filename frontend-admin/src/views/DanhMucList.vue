<template>
  <div class="card shadow-sm">
    <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center py-3 gap-2">
      <h5 class="mb-0 fw-bold">DANH SÁCH DANH MỤC</h5>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <!-- Ô tìm kiếm theo Mã hoặc Tên Danh mục -->
        <div class="input-group input-group-sm" style="width: 250px">
          <span class="input-group-text bg-white text-muted">
            <i class="fas fa-search"></i>
          </span>
          <input
            type="text"
            class="form-control"
            v-model="searchQuery"
            placeholder="Tìm mã hoặc tên danh mục..."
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

        <router-link to="/danhmuc/add" class="btn btn-dark btn-sm">
          <i class="fas fa-plus me-1"></i>Thêm Danh Mục
        </router-link>
      </div>
    </div>

    <div class="card-body table-responsive">
      <table class="table table-bordered table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th class="text-center" style="width: 140px">Mã</th>
            <th>Tên Danh Mục</th>
            <th>Mô tả</th>
            <th class="text-center" style="width: 130px">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="dm in filteredDanhMucList" :key="dm.MaDM">
            <td class="fw-bold text-center">{{ dm.MaDM }}</td>
            <td class="fw-semibold">{{ dm.TenDM }}</td>
            <td>{{ dm.MoTa || "---" }}</td>
            <td class="text-center">
              <router-link
                :to="`/danhmuc/edit/${dm.MaDM}`"
                class="btn btn-sm btn-dark me-2"
              >
                <i class="fas fa-edit"></i>
              </router-link>
              <button
                class="btn btn-sm btn-danger"
                @click="handleDelete(dm)"
              >
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
          <tr v-if="filteredDanhMucList.length === 0">
            <td colspan="4" class="text-center text-muted py-4">
              Không tìm thấy danh mục sách nào phù hợp.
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
  name: "DanhMucList",
  data() {
    return {
      danhMucList: [],
      searchQuery: "",
    };
  },
  computed: {
    // Lọc danh mục theo mã hoặc tên, không phân biệt hoa thường.
    filteredDanhMucList() {
      const q = this.searchQuery.trim().toLowerCase();
      if (!q) return this.danhMucList;

      return this.danhMucList.filter((dm) => {
        const maDM = (dm.MaDM || "").toLowerCase();
        const tenDM = (dm.TenDM || "").toLowerCase();
        return maDM.includes(q) || tenDM.includes(q);
      });
    },
  },
  mounted() {
    this.fetchDanhMuc();
  },
  methods: {
    // Tải danh sách danh mục từ API.
    async fetchDanhMuc() {
      try {
        this.danhMucList = await AdminService.getAllDanhMuc();
      } catch (error) {
        showAlert("Lỗi!", "Lỗi khi tải danh sách danh mục", "error");
      }
    },
    // Xác nhận xóa danh mục và cập nhật danh sách sau khi thành công.
    async handleDelete(dm) {
      const confirmed = await showConfirm(
        "Xác nhận xóa Danh mục?",
        `Bạn có chắc chắn muốn xóa danh mục "${dm.TenDM}" không?`
      );
      if (!confirmed) return;

      try {
        await AdminService.deleteDanhMuc(dm.MaDM);
        showAlert("Thành công!", `Đã xóa danh mục "${dm.TenDM}".`, "success");
        this.fetchDanhMuc();
      } catch (error) {
        showAlert(
          "Không thể xóa!",
          error.response?.data?.message || "Lỗi khi xóa danh mục",
          "error"
        );
      }
    },
  },
};
</script>