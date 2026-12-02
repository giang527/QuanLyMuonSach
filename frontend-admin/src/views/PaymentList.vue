<template>
  <div class="card shadow-sm">
    <div
      class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center py-3 gap-2"
    >
      <h5 class="mb-0 fw-bold">QUẢN LÝ THANH TOÁN</h5>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <div class="input-group input-group-sm" style="width: 280px">
          <span class="input-group-text bg-white text-muted"
            ><i class="fas fa-search"></i
          ></span>
          <input
            type="text"
            class="form-control"
            v-model="query"
            placeholder="Mã độc giả, tên, mã giao dịch..."
          />
          <button
            v-if="query"
            type="button"
            class="btn btn-outline-secondary"
            @click="query = ''"
            title="Xóa từ khóa"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>
        <select
          v-if="tab === 'history'"
          class="form-select form-select-sm w-auto"
          v-model="filter"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ChoXacNhan">Chờ xác nhận</option>
          <option value="ChoThanhToan">Chờ thanh toán</option>
          <option value="DaThanhToan">Đã thanh toán</option>
          <option value="TuChoi">Từ chối</option>
          <option value="DaHuy">Đã hủy</option>
        </select>
        <button
          class="btn btn-sm btn-outline-dark"
          :disabled="busy"
          @click="load"
          title="Làm mới"
          aria-label="Làm mới"
        >
          <i class="fas fa-sync"></i>
        </button>
      </div>
    </div>
    <div class="card-body">
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div class="d-flex flex-wrap gap-2 mb-3 pb-3 border-bottom">
        <button
          type="button"
          class="btn btn-sm fw-semibold"
          :class="tab === 'debt' ? 'btn-dark' : 'btn-outline-dark'"
          :aria-pressed="tab === 'debt'"
          @click="tab = 'debt'"
        >
          Độc giả còn nợ ({{ debtors.length }})
        </button>
        <button
          type="button"
          class="btn btn-sm fw-semibold"
          :class="tab === 'history' ? 'btn-dark' : 'btn-outline-dark'"
          :aria-pressed="tab === 'history'"
          @click="tab = 'history'"
        >
          Giao dịch
          <span v-if="pendingCount" class="badge bg-warning text-dark ms-1"
            >{{ pendingCount }} chờ xác nhận</span
          >
        </button>
      </div>
      <div v-if="tab === 'debt'" class="table-responsive">
        <table class="table table-bordered table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Độc giả</th>
              <th>Chi tiết khoản phạt</th>
              <th class="text-center">Tổng nợ</th>
              <th class="text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in filteredDebtors" :key="d.MaDocGia">
              <td>
                <strong>{{ d.TenDocGia }}</strong>
                <div class="small text-muted">{{ d.MaDocGia }}</div>
              </td>
              <td>
                <div v-for="f in d.DanhSach" :key="f._id" class="mb-2">
                  <strong>{{ f.MaPhieuMuon }} · {{ f.TenSach }}</strong>
                  <div class="small">
                    {{ violation(f.TrangThai) }} · {{ money(f.TienPhat) }} ·
                    Ngày mượn {{ date(f.NgayMuon) }}
                  </div>
                </div>
              </td>
              <td class="text-center text-danger fw-bold">
                {{ money(d.TongTien) }}
              </td>
              <td class="text-center">
                <button
                  v-if="!d.GiaoDich"
                  class="btn btn-success btn-sm"
                  :disabled="busy"
                  @click="cash(d)"
                >
                  <i class="fas fa-check me-1"></i>Xác nhận thu tiền mặt
                </button>
                <div v-else>
                  <div class="small fw-semibold">
                    {{ d.GiaoDich.MaThanhToan }}
                  </div>
                  <span
                    class="badge"
                    :class="statusClass(d.GiaoDich.TrangThai)"
                    >{{ status(d.GiaoDich.TrangThai) }}</span
                  ><br />
                  <button
                    class="btn btn-outline-dark btn-sm mt-1"
                    @click="
                      tab = 'history';
                      query = d.MaDocGia;
                      filter = '';
                    "
                  >
                    Xem giao dịch
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredDebtors.length">
              <td colspan="4" class="text-center text-muted py-4">
                Không có độc giả phù hợp.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="table-responsive">
        <table class="table table-bordered table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Giao dịch</th>
              <th>Độc giả</th>
              <th class="text-center">Tổng tiền</th>
              <th class="text-center">Trạng thái</th>
              <th class="text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filteredPayments" :key="p._id">
              <td>
                <strong>{{ p.MaThanhToan }}</strong>
                <div class="small text-muted">Tạo: {{ date(p.NgayTao) }}</div>
                <div v-if="p.NgayGuiXacNhan" class="small text-muted">
                  Gửi: {{ date(p.NgayGuiXacNhan) }}
                </div>
              </td>
              <td>
                <strong>{{ p.TenDocGia }}</strong>
                <div class="small text-muted">{{ p.MaDocGia }}</div>
                <details>
                  <summary class="small">
                    {{ p.DanhSachPhieuMuon.length }} khoản phí
                  </summary>
                  <div
                    v-for="f in p.DanhSachPhieuMuon"
                    :key="f._id"
                    class="small"
                  >
                    {{ f.MaPhieuMuon }} · {{ f.TenSach }} ·
                    {{ violation(f.TrangThai) }} · {{ money(f.TienPhat) }}
                  </div>
                </details>
              </td>
              <td class="text-center">
                {{ p.PhuongThuc === "TienMat" ? "Tiền mặt" : "Chuyển khoản" }}
                <div class="fw-bold">{{ money(p.TongTien) }}</div>
              </td>
              <td class="text-center">
                <span class="badge" :class="statusClass(p.TrangThai)">{{
                  status(p.TrangThai)
                }}</span>
                <div v-if="p.LyDoTuChoi" class="small text-danger">
                  {{ p.LyDoTuChoi }}
                </div>
                <div v-if="p.NgayXacNhan" class="small text-muted">
                  {{ date(p.NgayXacNhan) }} · {{ p.MSNV }}
                </div>
              </td>
              <td class="text-center">
                <div
                  v-if="p.TrangThai === 'ChoXacNhan'"
                  class="d-flex flex-wrap gap-1 justify-content-center"
                >
                  <button
                    class="btn btn-success btn-sm"
                    :disabled="busy"
                    @click="confirm(p)"
                  >
                    <i class="fas fa-check me-1"></i>Xác nhận
                  </button>
                  <button
                    v-if="p.PhuongThuc === 'ChuyenKhoan'"
                    class="btn btn-danger btn-sm"
                    :disabled="busy"
                    @click="reject(p)"
                  >
                    <i class="fas fa-times me-1"></i>Từ chối
                  </button>
                </div>
                <span v-else class="small text-muted">—</span>
              </td>
            </tr>
            <tr v-if="!filteredPayments.length">
              <td colspan="5" class="text-muted text-center py-4">
                Không tìm thấy giao dịch.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
<script>
import AdminService from "../services/admin.service";
import { showAlert, showConfirm, showToast } from "../utils/swal.util";
import Swal from "sweetalert2";
export default {
  data() {
    return {
      tab: "debt",
      query: "",
      filter: "",
      debtors: [],
      payments: [],
      error: "",
      busy: false,
    };
  },
  computed: {
    // Đếm giao dịch đang chờ xác nhận.
    pendingCount() {
      return this.payments.filter((p) => p.TrangThai === "ChoXacNhan").length;
    },
    // Lọc danh sách độc giả còn nợ theo mã, tên hoặc mã giao dịch.
    filteredDebtors() {
      const q = this.query.trim().toLowerCase();
      return this.debtors.filter((d) =>
        `${d.MaDocGia} ${d.TenDocGia} ${d.GiaoDich?.MaThanhToan || ""}`
          .toLowerCase()
          .includes(q),
      );
    },
    // Lọc giao dịch theo trạng thái và từ khóa.
    filteredPayments() {
      const q = this.query.trim().toLowerCase();
      return this.payments.filter(
        (p) =>
          (!this.filter || p.TrangThai === this.filter) &&
          `${p.MaThanhToan} ${p.MaDocGia} ${p.TenDocGia}`
            .toLowerCase()
            .includes(q),
      );
    },
  },
  mounted() {
    this.load();
  },
  methods: {
    // Định dạng số tiền theo đơn vị đồng.
    money(n) {
      return Number(n).toLocaleString("vi-VN") + " đ";
    },
    // Định dạng thời gian để hiển thị.
    date(d) {
      return d ? new Date(d).toLocaleString("vi-VN") : "—";
    },
    // Chuyển mã vi phạm thành tên hiển thị.
    violation(s) {
      return s === "LamMat" ? "Làm mất sách" : "Làm hỏng sách";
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
    // Tải đồng thời danh sách độc giả nợ phí và giao dịch.
    async load() {
      try {
        [this.debtors, this.payments] = await Promise.all([
          AdminService.getDebtors(),
          AdminService.getPayments(),
        ]);
        this.error = "";
      } catch (e) {
        this.error = e.response?.data?.message || "Không thể tải thanh toán";
      }
    },
    // Thực hiện thao tác thanh toán, ngăn gửi lặp và tải lại dữ liệu.
    async action(work) {
      if (this.busy) return;
      this.busy = true;
      try {
        await work();
        showToast('Đã cập nhật giao dịch.');
      } catch (e) {
        await showAlert(
          "Lỗi!",
          e.response?.data?.message || "Không thể xử lý",
          "error",
        );
      } finally {
        await this.load();
        this.busy = false;
      }
    },
    // Xác nhận đã nhận tiền mặt và gửi tổng tiền đối chiếu lên backend.
    async cash(d) {
      if (
        await showConfirm(
          "Xác nhận thu tiền mặt?",
          `Chỉ xác nhận nếu đã nhận ${this.money(d.TongTien)} từ ${d.MaDocGia}.`,
        )
      )
        await this.action(() =>
          AdminService.cashPayment(d.MaDocGia, d.TongTien),
        );
    },
    // Xác nhận giao dịch sau khi nhân viên đối chiếu khoản tiền đã nhận.
    async confirm(p) {
      if (
        await showConfirm(
          "Xác nhận thanh toán?",
          `Đã đối chiếu giao dịch ${p.MaThanhToan} và nhận đủ ${this.money(p.TongTien)}?`,
        )
      )
        await this.action(() => AdminService.confirmPayment(p._id));
    },
    // Yêu cầu nhập lý do trước khi từ chối giao dịch.
    async reject(p) {
      const r = await Swal.fire({
        title: "Lý do từ chối",
        input: "textarea",
        showCancelButton: true,
        confirmButtonText: "Từ chối",
        cancelButtonText: "Hủy",
        confirmButtonColor: "#212529",
        inputValidator: (v) => (!v?.trim() ? "Vui lòng nhập lý do" : undefined),
      });
      if (r.isConfirmed)
        await this.action(() => AdminService.rejectPayment(p._id, r.value));
    },
  },
};
</script>
