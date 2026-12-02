<template>
  <div class="card shadow-sm border-0">
    <div
      class="card-header bg-white d-flex justify-content-between align-items-center py-3 gap-2"
    >
      <h5 class="mb-0 fw-bold text-dark">THANH TOÁN TIỀN PHẠT</h5>
      <button
        class="btn btn-sm btn-outline-dark"
        :disabled="busy"
        @click="load"
        title="Kiểm tra trạng thái"
        aria-label="Kiểm tra trạng thái"
      >
        <i class="fas fa-sync"></i>
      </button>
    </div>
    <div class="card-body">
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div v-if="!summary && !error" class="text-muted">Đang tải...</div>
      <template v-if="summary">
        <div class="card mb-4">
          <div class="card-body">
            <div
              class="d-flex justify-content-between align-items-center flex-wrap"
            >
              <h5>Tổng nợ hiện tại</h5>
              <strong class="fs-4 text-danger">{{
                money(summary.TongTien)
              }}</strong>
            </div>
            <div
              v-if="!summary.TongTien && !payment"
              class="alert alert-success mb-0"
            >
              Bạn không có khoản phí nào cần thanh toán
            </div>
            <template v-if="payment">
              <hr />
              <div
                class="alert"
                :class="pending ? 'alert-warning' : 'alert-info'"
              >
                <strong>{{
                  pending
                    ? "Đang chờ nhân viên xác nhận"
                    : "Giao dịch đang chờ chuyển khoản"
                }}</strong
                ><br />
                Mã giao dịch: {{ payment.MaThanhToan }} ·
                {{ methodName(payment.PhuongThuc) }} ·
                {{ date(payment.NgayGuiXacNhan || payment.NgayTao) }}
              </div>
              <h6>Các khoản thuộc giao dịch {{ payment.MaThanhToan }}</h6>
              <div
                v-for="f in payment.DanhSachPhieuMuon"
                :key="f._id"
                class="border-bottom py-2 d-flex justify-content-between gap-3"
              >
                <div>
                  <strong>{{ f.TenSach }}</strong>
                  <div class="small text-muted">
                    {{ f.MaPhieuMuon }} · {{ violation(f.TrangThai) }} · Mượn:
                    {{ date(f.NgayMuon) }} · Vi phạm: {{ date(f.NgayKetThuc) }}
                  </div>
                </div>
                <strong>{{ money(f.TienPhat) }}</strong>
              </div>
              <div class="text-end fw-bold my-3">
                Tổng giao dịch: {{ money(payment.TongTien) }}
              </div>
              <div v-if="pending" class="alert alert-warning mb-0">
                Không chuyển khoản thêm. Bạn chưa thể mượn sách mới cho đến khi
                nhân viên xác nhận và không còn khoản phí nào khác.
              </div>
              <div
                v-else-if="payment.PhuongThuc === 'ChuyenKhoan'"
                class="row g-3 align-items-center"
              >
                <div class="col-md-5 text-center">
                  <div class="d-inline-block" v-if="!qrError">
                    <img
                      :src="qrUrl"
                      alt="VietQR chuyển khoản"
                      class="img-fluid border rounded"
                      style="max-width: 280px; width: 100%"
                      @error="qrError = true"
                    />
                  </div>
                  <div v-else class="text-muted">
                    Không tải được ảnh QR. Kiểm tra Internet hoặc cấu hình tài
                    khoản.
                  </div>
                </div>
                <div class="col-md-7">
                  <p>
                    Ngân hàng: <strong>{{ payment.NganHang.bankId }}</strong>
                  </p>
                  <p>
                    Chủ tài khoản:
                    <strong>{{ payment.NganHang.accountName }}</strong>
                  </p>
                  <p>
                    Số tài khoản:
                    <strong>{{ payment.NganHang.accountNo }}</strong>
                  </p>
                  <p>
                    Số tiền: <strong>{{ money(payment.TongTien) }}</strong>
                  </p>
                  <p>
                    Nội dung: <strong>{{ payment.MaThanhToan }}</strong>
                  </p>
                  <button
                    class="btn btn-dark me-2 mb-2"
                    :disabled="busy"
                    @click="submit"
                  >
                    Tôi đã chuyển khoản
                  </button>
                  <button
                    class="btn btn-outline-secondary mb-2"
                    :disabled="busy"
                    @click="cancel"
                  >
                    Hủy giao dịch
                  </button>
                  <p class="small text-muted">
                    Chỉ hủy khi chắc chắn chưa chuyển tiền.
                  </p>
                </div>
              </div>
              <div v-if="newFines.length" class="mt-4">
                <h6>Khoản phí mới phát sinh</h6>
                <div
                  v-for="f in newFines"
                  :key="f._id"
                  class="d-flex justify-content-between border-bottom py-2"
                >
                  <div>
                    {{ f.TenSach }}
                    <small class="text-muted"
                      >{{ f.MaPhieuMuon }} · {{ violation(f.TrangThai) }} ·
                      Mượn: {{ date(f.NgayMuon) }} · Vi phạm:
                      {{ date(f.NgayKetThuc) }}</small
                    >
                  </div>
                  <strong>{{ money(f.TienPhat) }}</strong>
                </div>
                <p class="text-muted small mt-2">
                  Vui lòng đợi giao dịch hiện tại được xử lý trước khi thanh
                  toán khoản mới.
                </p>
              </div>
            </template>
            <template v-else-if="summary.TongTien > 0">
              <div
                v-if="summary.GanNhat?.TrangThai === 'TuChoi'"
                class="alert alert-danger"
              >
                Giao dịch {{ summary.GanNhat.MaThanhToan }} bị từ chối:
                {{ summary.GanNhat.LyDoTuChoi }}. Kiểm tra lại giao dịch ngân
                hàng trước khi chuyển tiền lần nữa.
              </div>
              <div
                v-for="f in summary.DanhSach"
                :key="f._id"
                class="border-bottom py-3 d-flex justify-content-between gap-3"
              >
                <div>
                  <strong>{{ f.TenSach }}</strong>
                  <div class="small text-muted">
                    {{ f.MaPhieuMuon }} · {{ violation(f.TrangThai) }} · Mượn:
                    {{ date(f.NgayMuon) }} · Vi phạm: {{ date(f.NgayKetThuc) }}
                  </div>
                </div>
                <strong>{{ money(f.TienPhat) }}</strong>
              </div>
              <h6 class="mt-4">Phương thức thanh toán toàn bộ</h6>
              <div class="form-check">
                <input
                  class="form-check-input"
                  type="radio"
                  id="qr"
                  value="qr"
                  v-model="method"
                /><label class="form-check-label" for="qr"
                  >Chuyển khoản VietQR</label
                >
              </div>
              <div class="form-check">
                <input
                  class="form-check-input"
                  type="radio"
                  id="cash"
                  value="cash"
                  v-model="method"
                /><label class="form-check-label" for="cash"
                  >Thanh toán trực tiếp tại thư viện</label
                >
              </div>
              <button
                v-if="method === 'qr'"
                class="btn btn-dark mt-3"
                :disabled="busy"
                @click="create"
              >
                Tạo mã QR
              </button>
              <div v-else class="alert alert-info mt-3 mb-0">
                Đến quầy thư viện, cung cấp mã độc giả
                <strong>{{ summary.DanhSach[0]?.MaDocGia }}</strong> và thanh
                toán {{ money(summary.TongTien) }}. Nhân viên sẽ xác nhận trên
                hệ thống.
              </div>
            </template>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <h5>Lịch sử thanh toán</h5>
            <div class="table-responsive">
              <table class="table table-bordered table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th class="text-center">Mã giao dịch</th>
                    <th class="text-center">Ngày tạo</th>
                    <th class="text-center">Phương thức</th>
                    <th class="text-center">Số tiền</th>
                    <th class="text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in history" :key="p._id">
                    <td class="text-center fw-bold">
                      {{ p.MaThanhToan }}
                      <div class="small text-muted fw-normal">
                        {{
                          p.DanhSachPhieuMuon.map((f) => f.MaPhieuMuon).join(
                            ", ",
                          )
                        }}
                      </div>
                    </td>
                    <td class="text-center">{{ date(p.NgayTao) }}</td>
                    <td class="text-center">{{ methodName(p.PhuongThuc) }}</td>
                    <td class="text-center">{{ money(p.TongTien) }}</td>
                    <td  class="text-center">
                      <span class="badge" :class="statusClass(p.TrangThai)">{{
                        status(p.TrangThai)
                      }}</span>
                      <div v-if="p.LyDoTuChoi" class="small text-danger">
                        Lý do: {{ p.LyDoTuChoi }}
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!history.length">
                    <td colspan="5" class="text-muted text-center">
                      Chưa có giao dịch.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
<script>
import ReaderService from "../services/reader.service";
import { showAlert, showConfirm } from "../utils/swal.util";
export default {
  data() {
    return {
      summary: null,
      history: [],
      method: "qr",
      busy: false,
      error: "",
      qrError: false,
      timer: null,
      // Số thứ tự request để tránh phản hồi cũ ghi đè dữ liệu mới.
      requestId: 0,
    };
  },
  computed: {
    // Lấy giao dịch đang hoạt động từ dữ liệu tổng hợp.
    payment() {
      return this.summary?.GiaoDich;
    },
    // Kiểm tra giao dịch đang chờ nhân viên xác nhận.
    pending() {
      return this.payment?.TrangThai === "ChoXacNhan";
    },
    // Xác định khoản phí phát sinh chưa có trong giao dịch hiện tại.
    newFines() {
      // Tập mã định danh các phiếu đã thuộc giao dịch đang hoạt động.
      const ids = new Set(
        this.payment?.DanhSachPhieuMuon.map((f) => f._id) || [],
      );
      return (this.summary?.DanhSach || []).filter((f) => !ids.has(f._id));
    },
    // Tạo URL ảnh VietQR từ tài khoản ngân hàng, số tiền và mã giao dịch.
    qrUrl() {
      const p = this.payment;
      if (!p?.NganHang) return "";
      const b = p.NganHang;
      return `https://img.vietqr.io/image/${encodeURIComponent(b.bankId)}-${encodeURIComponent(b.accountNo)}-compact2.svg?amount=${p.TongTien}&addInfo=${encodeURIComponent(p.MaThanhToan)}&accountName=${encodeURIComponent(b.accountName)}`;
    },
  },
  watch: {
    qrUrl() {
      this.qrError = false;
    },
  },
  // Tải dữ liệu khi mở trang, kiểm tra định kỳ và cập nhật khi quay về tab.
  mounted() {
    this.load();
    this.timer = setInterval(() => {
      if (!this.busy) this.load();
    }, 30000);
    window.addEventListener("focus", this.refreshOnFocus);
  },
  // Hủy các đăng ký sự kiện và tài nguyên của component khi rời trang.
  beforeUnmount() {
    clearInterval(this.timer);
    window.removeEventListener("focus", this.refreshOnFocus);
  },
  methods: {
    // Định dạng số tiền theo đơn vị đồng.
    money(n) {
      return Number(n).toLocaleString("vi-VN") + " đ";
    },
    // Định dạng thời gian để hiển thị.
    date(d) {
      return d ? new Date(d).toLocaleDateString("vi-VN") : "—";
    },
    // Chuyển mã vi phạm thành tên hiển thị.
    violation(s) {
      return s === "LamMat" ? "Làm mất sách" : "Làm hỏng sách";
    },
    // Chuyển mã phương thức thanh toán thành tên hiển thị.
    methodName(s) {
      return s === "TienMat" ? "Tiền mặt" : "Chuyển khoản";
    },
    // Chuyển mã trạng thái thành nhãn hiển thị.
    status(s) {
      return (
        {
          ChoThanhToan: "Chờ thanh toán",
          ChoXacNhan: "Chờ xác nhận",
          DaThanhToan: "Đã thanh toán",
          TuChoi: "Từ chối",
          DaHuy: "Đã hủy",
        }[s] || s
      );
    },
    // Ánh xạ trạng thái sang lớp màu tương ứng.
    statusClass(s) {
      return {
        ChoThanhToan: "bg-info text-dark",
        ChoXacNhan: "bg-warning text-dark",
        DaThanhToan: "bg-success",
        TuChoi: "bg-danger",
        DaHuy: "bg-secondary",
      }[s];
    },
    // Tải lại dữ liệu khi quay về tab nếu không có thao tác đang xử lý.
    refreshOnFocus() {
      if (!this.busy) this.load();
    },
    // Tải tổng hợp tiền phạt và lịch sử thanh toán, bỏ qua phản hồi đã cũ.
    async load() {
      const id = ++this.requestId;
      try {
        const [summary, history] = await Promise.all([
          ReaderService.getFines(),
          ReaderService.getPayments(),
        ]);
        if (id !== this.requestId) return;
        this.summary = summary;
        this.history = history;
        this.error = "";
        window.dispatchEvent(new Event("reader-fines-updated"));
      } catch (e) {
        if (id === this.requestId)
          this.error =
            e.response?.data?.message || "Không thể tải thông tin thanh toán";
      }
    },
    // Thực hiện thao tác giao dịch, xử lý lỗi và cập nhật dữ liệu.
    async action(work) {
      if (this.busy) return;
      this.busy = true;
      try {
        await work();
      } catch (e) {
        await showAlert(
          "Lỗi!",
          e.response?.data?.message || "Không thể xử lý giao dịch",
          "error",
        );
      } finally {
        await this.load();
        this.busy = false;
      }
    },
    // Tạo giao dịch chuyển khoản.
    create() {
      return this.action(() => ReaderService.createPayment());
    },
    // Gửi yêu cầu xác nhận sau khi độc giả đã chuyển tiền.
    async submit() {
      const id = this.payment._id;
      if (
        await showConfirm(
          "Gửi yêu cầu xác nhận?",
          "Chỉ gửi sau khi đã chuyển khoản. Sau khi gửi không thể tự hủy.",
        )
      )
        await this.action(() => ReaderService.submitPayment(id));
    },
    // Xác nhận hủy giao dịch chưa chuyển tiền.
    async cancel() {
      const id = this.payment._id;
      if (await showConfirm("Hủy giao dịch?", "Chỉ hủy nếu chưa chuyển tiền."))
        await this.action(() => ReaderService.cancelPayment(id));
    },
  },
};
</script>
