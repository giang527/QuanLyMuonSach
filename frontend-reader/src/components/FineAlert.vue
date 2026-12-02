<template>
  <div
    v-if="summary && (summary.TongTien > 0 || pending)"
    class="container mb-3"
  >
    <div
      class="alert d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
      :class="pending ? 'alert-warning' : 'alert-danger'"
      role="status"
    >
      <div>
        <strong v-if="pending"
          >Khoản thanh toán {{ money(summary.GiaoDich.TongTien) }} đang chờ xác
          nhận.</strong
        >
        <strong v-else
          >Bạn còn {{ money(summary.TongTien) }} tiền phạt chưa thanh
          toán.</strong
        >
        <div v-if="pending && summary.TongTien > summary.GiaoDich.TongTien">
          Phí mới phát sinh:
          {{ money(summary.TongTien - summary.GiaoDich.TongTien) }}. Tổng nợ:
          {{ money(summary.TongTien) }}.
        </div>
        <div v-if="!pending && summary.GanNhat?.TrangThai === 'TuChoi'">
          Giao dịch gần nhất bị từ chối: {{ summary.GanNhat.LyDoTuChoi }}
        </div>
        <small>
          Bạn chỉ có thể mượn sách mới sau khi thanh toán toàn bộ tiền phạt và
          được nhân viên xác nhận.</small
        >
      </div>
      <router-link
        to="/thanh-toan"
        class="btn btn-sm"
        :class="pending ? 'btn-outline-dark' : 'btn-danger'"
        >{{
          pending
            ? "Xem chi tiết"
            : summary.GanNhat?.TrangThai === "TuChoi"
              ? "Thanh toán lại"
              : "Thanh toán"
        }}</router-link
      >
    </div>
  </div>
</template>
<script>
import ReaderService from "../services/reader.service";
export default {
  data() {
    return { summary: null, timer: null, requestId: 0, lastToken: null };
  },
  computed: {
    // Kiểm tra giao dịch đang chờ xác nhận để chọn nội dung cảnh báo.
    pending() {
      return this.summary?.GiaoDich?.TrangThai === "ChoXacNhan";
    },
  },
  watch: {
    "$route.fullPath"() {
      this.refresh();
    },
  },
  // Kiểm tra định kỳ mỗi 5 giây và khi quay lại tab hoặc dữ liệu phiên thay đổi.
  mounted() {
    this.refresh();
    this.timer = setInterval(this.refresh, 5000);
    window.addEventListener("focus", this.refresh);
    window.addEventListener("storage", this.refresh);
    window.addEventListener("reader-fines-updated", this.refresh);
  },
  // Dừng bộ hẹn giờ và gỡ các trình lắng nghe khi component bị hủy.
  beforeUnmount() {
    clearInterval(this.timer);
    window.removeEventListener("focus", this.refresh);
    window.removeEventListener("storage", this.refresh);
    window.removeEventListener("reader-fines-updated", this.refresh);
  },
  methods: {
    // Định dạng số tiền theo đơn vị đồng.
    money(n) {
      return Number(n).toLocaleString("vi-VN") + " đ";
    },
    // Kiểm tra khoản nợ định kỳ, đồng bộ cảnh báo với phiên đăng nhập hiện tại.
    async refresh() {
      // Gắn mỗi lần tải với token và số thứ tự request để bỏ qua phản hồi cũ.
      const token = localStorage.getItem("reader_token");
      const id = ++this.requestId;
      if (token !== this.lastToken) {
        this.summary = null;
        this.lastToken = token;
      }
      if (!token) {
        this.summary = null;
        return;
      }
      try {
        const data = await ReaderService.getFines();
        if (
          id === this.requestId &&
          token === localStorage.getItem("reader_token")
        )
          this.summary = data;
      } catch (e) {
        if (id === this.requestId && [401, 403].includes(e.response?.status))
          this.summary = null;
      }
    },
  },
};
</script>
