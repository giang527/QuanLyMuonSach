import { createRouter, createWebHistory } from "vue-router";
import Swal from "sweetalert2";
import LoginView from "../views/LoginView.vue";
import MuonSachList from "../views/MuonSachList.vue";
import SachList from "../views/SachList.vue";
import SachForm from "../views/SachForm.vue";
import NXBList from "../views/NXBList.vue";
import NXBForm from "../views/NXBForm.vue";
import DanhMucList from "../views/DanhMucList.vue";
import DanhMucForm from "../views/DanhMucForm.vue";
import DocGiaList from "../views/DocGiaList.vue";
import DocGiaHistory from "../views/DocGiaHistory.vue";
import NhanVienList from "../views/NhanVienList.vue";
import NhanVienForm from "../views/NhanVienForm.vue";
import NotFoundView from "../views/NotFoundView.vue";
import PaymentList from "../views/PaymentList.vue";
const routes = [
  {
    path: "/thanh-toan",
    name: "payment.list",
    component: PaymentList,
    meta: { requiresAuth: true },
  },
  { path: "/", redirect: "/muon-sach" },
  {
    path: "/login",
    name: "login",
    component: LoginView,
    meta: { guestOnly: true },
  },

  // Quản lý mượn trả sách
  {
    path: "/muon-sach",
    name: "muonsach.list",
    component: MuonSachList,
    meta: { requiresAuth: true },
  },

  // Các route danh sách, thêm và chỉnh sửa sách.
  {
    path: "/sach",
    name: "sach.list",
    component: SachList,
    meta: { requiresAuth: true },
  },
  {
    path: "/sach/add",
    name: "sach.add",
    component: SachForm,
    meta: { requiresAuth: true },
  },
  {
    path: "/sach/edit/:maSach",
    name: "sach.edit",
    component: SachForm,
    meta: { requiresAuth: true },
  },

  // Các route danh sách, thêm và chỉnh sửa nhà xuất bản.
  {
    path: "/nhaxuatban",
    name: "nxb.list",
    component: NXBList,
    meta: { requiresAuth: true },
  },
  {
    path: "/nhaxuatban/add",
    name: "nxb.add",
    component: NXBForm,
    meta: { requiresAuth: true },
  },
  {
    path: "/nhaxuatban/edit/:maNXB",
    name: "nxb.edit",
    component: NXBForm,
    meta: { requiresAuth: true },
  },

  // Quản lý Độc giả
  {
    path: "/docgia",
    name: "docgia.list",
    component: DocGiaList,
    meta: { requiresAuth: true },
  },

  {
    path: "/docgia/:maDocGia/lich-su",
    name: "docgia.history",
    component: DocGiaHistory,
    meta: { requiresAuth: true },
  },

  // Quản lý Nhân viên (Chỉ dành cho Quản lý)
  {
    path: "/nhanvien",
    name: "nhanvien.list",
    component: NhanVienList,
    meta: { requiresAuth: true, requiresManager: true },
  },
  {
    path: "/nhanvien/add",
    name: "nhanvien.add",
    component: NhanVienForm,
    meta: { requiresAuth: true, requiresManager: true },
  },

  {
    path: "/danhmuc",
    name: "danhmuc.list",
    component: DanhMucList,
    meta: { requiresAuth: true },
  },
  {
    path: "/danhmuc/add",
    name: "danhmuc.add",
    component: DanhMucForm,
    meta: { requiresAuth: true },
  },
  {
    path: "/danhmuc/edit/:id",
    name: "danhmuc.edit",
    component: DanhMucForm,
    meta: { requiresAuth: true },
  },
  {
    // Route dự phòng cho đường dẫn không khớp các route đã khai báo.
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: NotFoundView,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Kiểm tra đăng nhập & phân quyền trước khi vào mỗi trang
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem("admin_token");
  const rawUser = localStorage.getItem("admin_user");
  const user = rawUser ? JSON.parse(rawUser) : null;

  if (to.meta.requiresAuth && !token) {
    return next("/login");
  }
  if (to.meta.guestOnly && token) {
    return next("/muon-sach");
  }
  // Chỉ cho phép tài khoản có chức vụ Quản lý truy cập các trang quản lý nhân viên.
  if (to.meta.requiresManager && user?.ChucVu !== "Quản lý") {
    Swal.fire({
      icon: "warning",
      title: "Từ chối truy cập!",
      text: "Chức năng này chỉ dành cho Quản lý!",
      confirmButtonText: "Đã hiểu",
      confirmButtonColor: "#212529",
    });
    return next("/muon-sach");
  }
  next();
});

export default router;
