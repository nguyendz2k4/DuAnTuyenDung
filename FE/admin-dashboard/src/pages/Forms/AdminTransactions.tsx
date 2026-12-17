import { Fragment, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { FiCheck, FiInbox, FiRefreshCw, FiSearch } from "react-icons/fi";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import PageMeta from "../../components/common/PageMeta";
import { adminTransactions, type HistoryPage, type PackageOrder, type ReviewItem } from "../../services/adminTransactions";

const reasonGroups = { late: "Chuyển muộn", amount: "Sai số tiền", other: "Khác" };
function reasonGroup(reason?: string) {
  return reason === "late" || reason === "amount" ? reason : "other";
}

// Keep exact details on each payment so admins can distinguish duplicates and cancelled orders.
const reasons: Record<string, string> = {
  late: reasonGroups.late, amount: reasonGroups.amount, duplicate: "Đã kích hoạt trước đó",
  cancelled: "Đơn đã hủy hoặc đóng", multiple: "Nhiều lần chuyển", time: "Sai thời gian",
  replaced: "Đã có đơn mới", conflict: "Cần kiểm tra gói đang dùng",
};
const statuses: Record<string, string> = {
  pending: "Chờ thanh toán", review: "Chờ kiểm tra", completed: "Đã thanh toán",
  expired: "Hết hạn", cancelled: "Đã hủy", closed: "Đã đóng",
};
const money = (value?: number | null) => value == null ? "—" : value.toLocaleString("vi-VN") + "đ";
const date = (value?: string | null) => value ? new Date(value).toLocaleString("vi-VN") : "—";
const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-white/5";
const field = "rounded-lg border border-gray-200 bg-white py-2.5 text-sm focus:border-brand-500 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900";
const muted = "text-sm text-gray-500 dark:text-gray-400";

function Buyer({ item }: { item: PackageOrder }) {
  return (
    <div className="min-w-0">
      <div className="break-words font-semibold">{item.companyName || "Nhà tuyển dụng"}</div>
      <div className={muted}>Tài khoản {item.userId ?? "—"} · Đơn #{item.transactionId} · {item.packageName || "Gói dịch vụ"}</div>
    </div>
  );
}

function ReviewCard({ item, busy, onAct }: {
  item: ReviewItem;
  busy: boolean;
  onAct: (item: ReviewItem, action: "confirm" | "close") => void;
}) {
  const legacy = !item.receiptId && !item.orderCode && item.status === "pending";
  const canConfirm = legacy || (item.receiptId && item.status === "review" &&
    item.reviewReason === "late" && item.amount === item.receivedAmount);
  return (
    <article className="rounded-xl border border-gray-200 p-4 dark:border-gray-700 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Buyer item={item} />
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
          {legacy ? "Đơn cũ chờ xác nhận" : reasons[item.reviewReason || ""] || "Cần đối soát"}
        </span>
      </div>
      <dl className="my-4 grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4 text-sm dark:bg-white/5 xl:grid-cols-4">
        <div><dt className={muted}>Cần thanh toán</dt><dd className="font-semibold">{money(item.amount)}</dd></div>
        <div><dt className={muted}>Thực nhận</dt><dd className="font-semibold">{money(item.receivedAmount)}</dd></div>
        <div><dt className={muted}>Hạn thanh toán</dt><dd>{date(item.expiresAt)}</dd></div>
        <div><dt className={muted}>Thời điểm nhận</dt><dd>{date(item.receivedAt)}</dd></div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 break-all text-sm">
          {item.orderCode && <p className="font-mono">SEVQR {item.orderCode}</p>}
          {item.receiptId && <p className={muted}>Mã SePay {item.receiptId}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {item.receiptId && <button type="button" disabled={busy} className={button}
            onClick={() => onAct(item, "close")}>Đóng đối soát</button>}
          {canConfirm && <button type="button" disabled={busy} onClick={() => onAct(item, "confirm")}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">
            <FiCheck aria-hidden /> Xác nhận và kích hoạt
          </button>}
        </div>
      </div>
    </article>
  );
}

function History({ search, status, page, setPage, reload }: {
  search: string; status: string; page: number; setPage: (page: number) => void; reload: number;
}) {
  const [result, setResult] = useState<HistoryPage | null>(null);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setExpanded(null);
    setResult(null);
    const timer = setTimeout(async () => {
      try {
        const { data } = await adminTransactions.history(search, status, page, controller.signal);
        if (!controller.signal.aborted) setResult(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        const code = isAxiosError(err) ? err.response?.status : undefined;
        if (code === 404) setError("Backend chưa có API lịch sử. Hãy chạy lại phiên bản backend mới nhất.");
        else if (code === 403) setError("Chỉ quản trị viên có quyền xem lịch sử giao dịch.");
        else if (!code) setError("Mất kết nối với máy chủ. Kiểm tra kết nối và thử lại.");
        else setError("Máy chủ gặp lỗi khi đọc giao dịch (HTTP " + code + ").");
      }
    }, search ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search, status, page, reload]);

  if (error) return <p role="alert" className="py-6 text-red-600">{error}</p>;
  if (!result) return <p role="status" className={muted}>Đang tải lịch sử…</p>;
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  return (
    <>
      <p className={muted}>{result.total} giao dịch</p>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
        <table className="w-full min-w-[750px] text-left text-sm">
          <thead className="bg-gray-50 text-gray-600 dark:bg-white/5 dark:text-gray-300">
            <tr>
              {["Mã đơn", "Nhà tuyển dụng", "Gói", "Số tiền", "Ngày tạo", "Trạng thái"].map(label =>
                <th key={label} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">{label}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {result.items.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                {search || status ? "Không có giao dịch phù hợp." : "Chưa có giao dịch trả phí."}
              </td></tr>
            )}
            {result.items.map(item => {
              const open = expanded === item.transactionId;
              const color = item.status === "completed"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                : item.status === "review" || item.status === "pending"
                ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                : "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300";
              return (
                <Fragment key={item.transactionId}>
                  <tr className="hover:bg-gray-50 dark:hover:bg-white/5">
                    <td className="px-4 py-4">
                      <span className="font-medium">#{item.transactionId}</span>
                      {item.orderCode && <div className="font-mono text-xs text-gray-500 dark:text-gray-400">{item.orderCode}</div>}
                      {item.receipts.length > 0 && (
                        <button type="button" aria-expanded={open}
                          onClick={() => setExpanded(open ? null : item.transactionId)}
                          className="mt-1 block whitespace-nowrap text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
                          {open ? "Thu gọn" : "Xem biên lai"}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium">{item.companyName || "Nhà tuyển dụng"}</div>
                      {item.userId != null && <div className="text-xs text-gray-500 dark:text-gray-400">Tài khoản #{item.userId}</div>}
                    </td>
                    <td className="px-4 py-4">{item.packageName || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold tabular-nums">{money(item.amount)}</td>
                    <td className="px-4 py-4 tabular-nums">{date(item.createdAt)}</td>
                    <td className="px-4 py-4">
                      <span className={"inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium " + color}>
                        {statuses[item.status] || item.status}
                      </span>
                    </td>
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={6} className="space-y-2 bg-gray-50 px-4 py-3 dark:bg-white/5">
                        {item.activatedAt && <p>Kích hoạt lúc {date(item.activatedAt)}</p>}
                        {item.receipts.map(receipt => (
                          <div key={receipt.id}>
                            <p>{date(receipt.receivedAt)} · {money(receipt.amount)} · {receipt.applied ? "Đã dùng để kích hoạt" : receipt.reviewedAt ? "Đã đóng đối soát" : "Chờ kiểm tra"}</p>
                            <p className={muted}>Mã SePay {receipt.id}</p>
                            {receipt.reviewReason && <p>{reasons[receipt.reviewReason] || "Cần đối soát"}</p>}
                            {receipt.reviewedAt && <p>Admin #{receipt.reviewedBy} xử lý lúc {date(receipt.reviewedAt)}</p>}
                          </div>
                        ))}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 && <div className="flex items-center justify-end gap-3 text-sm">
        <button type="button" className={button} disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
        Trang {page}/{pages}
        <button type="button" className={button} disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</button>
      </div>}
    </>
  );
}

export default function AdminTransactions() {
  const [history, setHistory] = useState(false);
  const [queue, setQueue] = useState<ReviewItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setQueue(null);
    setFailed(false);
    adminTransactions.queue(controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setQueue(data);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [reload]);

  const changeView = (next: boolean) => {
    setHistory(next);
    setFilter("");
    setSearch("");
    setPage(1);
    setFeedback(null);
    if (!next) setReload(value => value + 1);
  };

  const act = async (item: ReviewItem, action: "confirm" | "close") => {
    const label = `đơn #${item.transactionId} của ${item.companyName || "tài khoản " + item.userId}`;
    const confirm = action === "confirm";
    const question = confirm
      ? `Bạn đã đối chiếu đủ ${money(item.amount)} và muốn kích hoạt gói ${item.packageName || "dịch vụ"} cho ${label}?`
      : `Bạn đã xử lý khoản ${money(item.receivedAmount)} cho ${label}? Đóng đối soát không kích hoạt gói và không tự hoàn tiền.`;
    if (busy || !window.confirm(question)) return;
    setBusy(true);
    setFeedback(null);
    try {
      await adminTransactions[action](item);
      setFeedback({ error: false, message: confirm ? `Đã kích hoạt gói cho ${label}.` : `Đã đóng đối soát cho ${label}.` });
    } catch (error) {
      const message = isAxiosError(error) && error.response?.data?.message;
      setFeedback({ error: true, message: message || "Không thể xác nhận kết quả. Hãy kiểm tra lại trạng thái đơn." });
    } finally {
      setReload(value => value + 1);
      setBusy(false);
    }
  };

  const keyword = search.trim().toLowerCase();
  const filtered = queue?.filter(item =>
    (!filter || reasonGroup(item.reviewReason) === filter) &&
    [item.companyName, item.packageName, item.orderCode, item.receiptId, "#" + item.transactionId, item.userId]
      .some(value => String(value ?? "").toLowerCase().includes(keyword))
  );
  const filters = history ? statuses : reasonGroups;
  const tabClass = (active: boolean) => `border-b-2 px-1 py-3 text-sm font-semibold ${active
    ? "border-brand-500 text-brand-600 dark:text-brand-400" : "border-transparent text-gray-500 dark:text-gray-400"}`;

  return (
    <>
      <PageMeta title="Quản lý giao dịch" description="Đối soát và tra cứu thanh toán gói dịch vụ của nhà tuyển dụng" />
      <PageBreadcrumb pageTitle="Quản lý giao dịch" />
      <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-4 text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-5">
            <button type="button" aria-pressed={!history} disabled={busy} className={tabClass(!history)} onClick={() => changeView(false)}>
              Cần kiểm tra {queue && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">{queue.length}</span>}
            </button>
            <button type="button" aria-pressed={history} disabled={busy} className={tabClass(history)} onClick={() => changeView(true)}>Lịch sử thanh toán</button>
          </div>
          <button type="button" disabled={busy} className={button + " mb-2"} onClick={() => { setFeedback(null); setReload(value => value + 1); }}>
            <FiRefreshCw aria-hidden /> Làm mới
          </button>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <FiSearch aria-hidden className="absolute left-3 top-3 text-gray-400" />
            <input type="search" className={field + " w-full pl-10 pr-3"} maxLength={120}
              aria-label="Tìm giao dịch" placeholder="Công ty, tài khoản, gói, mã đơn hoặc mã SePay"
              value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </label>
          <select className={field + " px-3 sm:w-64"} aria-label={history ? "Trạng thái" : "Lý do kiểm tra"}
            value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}>
            <option value="">{history ? "Tất cả trạng thái" : "Tất cả lý do"}</option>
            {Object.entries(filters).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-red-600" : "text-emerald-600"}>{feedback.message}</p>}
        {history ? <History search={search.trim()} status={filter} page={page} setPage={setPage} reload={reload} />
          : failed ? <p role="alert" className="text-red-600">Không thể tải giao dịch. Hãy bấm Làm mới để thử lại.</p>
          : !filtered ? <p role="status" className={muted}>Đang tải giao dịch…</p>
          : filtered.length === 0 ? (
            <div className="py-12 text-center">
              <FiInbox aria-hidden className="mx-auto mb-3 text-3xl text-gray-400" />
              <p className="font-semibold">{queue?.length ? "Không tìm thấy giao dịch phù hợp" : "Không có giao dịch cần kiểm tra"}</p>
              {queue?.length ? <button type="button" className="mt-2 text-sm text-brand-500" onClick={() => { setSearch(""); setFilter(""); }}>Xóa bộ lọc</button>
                : <p className={muted}>Bạn có thể xem các đơn trả phí trong Lịch sử thanh toán.</p>}
            </div>
          ) : (
            <>
              <p className={muted}>Đối chiếu biên lai trước khi kích hoạt. Đóng đối soát không tự hoàn tiền.</p>
              {filtered.map(item => <ReviewCard key={item.receiptId || item.transactionId} item={item} busy={busy} onAct={act} />)}
            </>
          )}
      </section>
    </>
  );
}
