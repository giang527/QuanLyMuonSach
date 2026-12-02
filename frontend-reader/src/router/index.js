import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import BorrowHistory from "../views/BorrowHistory.vue";
import ProfileView from "../views/ProfileView.vue";
import LoginView from "../views/LoginView.vue";
import RegisterView from "../views/RegisterView.vue";
import NotFoundView from "../views/NotFoundView.vue";
import BookDetail from "../views/BookDetail.vue";
import FavoritesView from "../views/FavoritesView.vue";
import PaymentView from "../views/PaymentView.vue";

const routes = [
  { path: "/sach/:maSach", name: "book.detail", component: BookDetail },
  {
    path: "/yeu-thich",
    name: "favorites",
    component: FavoritesView,
    meta: { requiresAuth: true },
  },
  {
    path: "/thanh-toan",
    name: "payment",
    component: PaymentView,
    meta: { requiresAuth: true },
  },
  // Trang chủ cho phép xem & tìm kiếm tự do không cần đăng nhập
  { path: "/", name: "home", component: HomeView },

  // Trang lịch sử mượn bắt buộc phải đăng nhập
  {
    path: "/lich-su-muon",
    name: "history",
    component: BorrowHistory,
    meta: { requiresAuth: true },
  },

  // Trang hồ sơ cá nhân & đổi mật khẩu
  {
    path: "/ho-so",
    name: "profile",
    component: ProfileView,
    meta: { requiresAuth: true },
  },

  {
    path: "/login",
    name: "login",
    component: LoginView,
    meta: { guestOnly: true },
  },
  {
    path: "/register",
    name: "register",
    component: RegisterView,
    meta: { guestOnly: true },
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

// Kiểm soát điều hướng theo trạng thái phiên đăng nhập của độc giả.
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem("reader_token");

  // Chuyển khách đến trang đăng nhập và lưu đường dẫn đích.
  if (to.meta.requiresAuth && !token) {
    return next({
      path: "/login",
      query: { redirect: to.fullPath },
    });
  }

  // Chuyển phiên đã đăng nhập về trang chủ khi truy cập trang dành cho khách.
  if (to.meta.guestOnly && token) {
    return next("/");
  }

  next();
});

export default router;