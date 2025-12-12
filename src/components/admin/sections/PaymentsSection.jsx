import PropTypes from "prop-types";
import { badgeSoft, headingLabel, panelSurface, surfaceMuted } from "../theme";

const statusColor = {
  pending: "bg-amber-50 text-amber-700 border border-amber-100",
  completed: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  failed: "bg-rose-50 text-rose-700 border border-rose-100",
  refunded: "bg-sky-50 text-sky-700 border border-sky-100",
};

const toNumber = (value) => {
  const numeric = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
};

const formatPeso = (value) => {
  const numeric = toNumber(value);
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(numeric);
};

const formatDate = (timestamp) => {
  if (!timestamp) return "N/A";
  const date = new Date(timestamp);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const PaymentsSection = ({ id, payments }) => {
  const stats = {
    total: payments.reduce((sum, p) => sum + toNumber(p.amount), 0),
    completed: payments
      .filter((p) => p.status === "completed")
      .reduce((sum, p) => sum + toNumber(p.amount), 0),
    pending: payments
      .filter((p) => p.status === "pending")
      .reduce((sum, p) => sum + toNumber(p.amount), 0),
    count: payments.length,
  };

  return (
    <section id={id} className={`${panelSurface} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={headingLabel}>payments</p>
          <h2 className="text-2xl font-semibold text-slate-900">
            Wallet reconciliation
          </h2>
          <p className="text-sm text-slate-500">
            Monitor payout flow and processing states.
          </p>
        </div>
        <div className="flex gap-4 text-xs">
          <div className={`${surfaceMuted} text-center`}>
            <p className="text-lg font-semibold text-slate-900">
              {formatPeso(stats.total)}
            </p>
            <p className="text-slate-500">Total volume</p>
          </div>
          <div className={`${surfaceMuted} text-center`}>
            <p className="text-lg font-semibold text-emerald-700">
              {formatPeso(stats.completed)}
            </p>
            <p className="text-slate-500">Released</p>
          </div>
          <div className={`${surfaceMuted} text-center`}>
            <p className="text-lg font-semibold text-amber-600">
              {formatPeso(stats.pending)}
            </p>
            <p className="text-slate-500">Pending</p>
          </div>
        </div>
      </div>

      {payments.length === 0 ? (
        <div
          className={`${surfaceMuted} flex flex-col items-center text-center`}
        >
          <span className="mb-3 text-5xl" aria-hidden>
            💳
          </span>
          <p className="text-sm font-semibold text-slate-900">
            No payments available
          </p>
          <p className="text-xs text-slate-500">
            Payment data will appear here once processed
          </p>
        </div>
      ) : (
        <div className="overflow-auto rounded-3xl border border-slate-100/80 bg-white/90 shadow-sm">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400">
              <tr>
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Order Details</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Method</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-900">
              {payments.map((payment) => (
                <tr
                  key={payment.id}
                  className="bg-white transition hover:bg-emerald-50/40"
                >
                  <td className="px-5 py-4">
                    <p className="font-mono text-xs text-slate-500">
                      {payment.reference ||
                        payment.id?.substring(0, 12) ||
                        "N/A"}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">
                      {payment.student || payment.userName || "Unknown"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {payment.userEmail || payment.userId || "N/A"}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-xs text-slate-600">
                      {payment.orderDetails ||
                        payment.description ||
                        "Order payment"}
                    </p>
                    <p className="text-xs text-slate-400">
                      Order: {payment.orderId?.substring(0, 8) || "N/A"}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-lg font-semibold text-slate-900">
                      {formatPeso(payment.amount)}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-xs capitalize text-slate-500">
                      {payment.method || payment.paymentMethod || "Cash"}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        statusColor[payment.status] || statusColor.pending
                      }`}
                    >
                      {payment.status || "pending"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {formatDate(payment.processedAt || payment.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

PaymentsSection.propTypes = {
  id: PropTypes.string.isRequired,
  payments: PropTypes.arrayOf(PropTypes.object).isRequired,
};

export default PaymentsSection;
