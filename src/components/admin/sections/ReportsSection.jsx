import PropTypes from "prop-types";
import { useMemo, useState } from "react";
import {
  adminOverlay,
  adminShell,
  badgeSoft,
  dangerButton,
  ghostButton,
  headingLabel,
  panelSurface,
  primaryButton,
  secondaryButton,
  surfaceMuted,
} from "../theme";

const STATUS_COLORS = {
  pending: "bg-amber-50 text-amber-700 border border-amber-100",
  resolved: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  dismissed: "bg-slate-100 text-slate-600 border border-slate-200",
};

const formatDate = (value) => {
  if (!value) {
    return "Unknown";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const ReportsSection = ({
  id,
  reports,
  onUpdateReport,
  onArchiveUser,
  onDeleteUser,
}) => {
  const [activeTab, setActiveTab] = useState("pending");
  const [selectedReport, setSelectedReport] = useState(null);

  const tabs = useMemo(
    () => [
      {
        id: "pending",
        label: "Pending",
        count: reports.filter((r) => (r.status || "pending") === "pending")
          .length,
      },
      {
        id: "resolved",
        label: "Resolved",
        count: reports.filter((r) => (r.status || "pending") === "resolved")
          .length,
      },
      { id: "all", label: "All", count: reports.length },
    ],
    [reports]
  );

  const filteredReports = useMemo(() => {
    if (activeTab === "pending") {
      return reports.filter((r) => (r.status || "pending") === "pending");
    }
    if (activeTab === "resolved") {
      return reports.filter((r) => (r.status || "pending") === "resolved");
    }
    return reports;
  }, [activeTab, reports]);

  const handleResolve = (report, status) => {
    if (!onUpdateReport) {
      return;
    }
    onUpdateReport(report, status);
  };

  const handleArchiveUser = (report) => {
    if (!onArchiveUser) {
      return;
    }
    onArchiveUser(report);
  };

  const handleDeleteUser = (report) => {
    if (!onDeleteUser) {
      return;
    }
    const confirmationMessage = `This will permanently delete user ${
      report.reportedUserId || "(unknown)"
    } and all related data. Continue?`;
    if (typeof window === "undefined" || window.confirm(confirmationMessage)) {
      onDeleteUser(report);
    }
  };

  return (
    <section id={id} className={`${panelSurface} space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={headingLabel}>reports</p>
          <h2 className="text-2xl font-semibold text-slate-900">
            Student safety queue
          </h2>
          <p className="text-sm text-slate-500">
            Triage user-provided flags and escalate if needed.
          </p>
        </div>
        <span className={`${badgeSoft} text-emerald-700`}>
          {reports.length} total submissions
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-2xl border px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "border-emerald-200 bg-emerald-50/80 text-emerald-700 shadow-sm"
                : "border-slate-100 bg-white/80 text-slate-500 hover:border-emerald-100 hover:text-emerald-700"
            }`}
          >
            <span className="flex items-center gap-2">
              {tab.label}
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                {tab.count}
              </span>
            </span>
          </button>
        ))}
      </div>

      {filteredReports.length === 0 ? (
        <div
          className={`${surfaceMuted} flex flex-col items-center text-center`}
        >
          <span className="mb-3 text-5xl" aria-hidden>
            🚩
          </span>
          <p className="text-sm font-semibold text-slate-900">
            No reports in this view
          </p>
          <p className="text-xs text-slate-500">
            Reports will appear as they are submitted
          </p>
        </div>
      ) : (
        <div className="overflow-auto rounded-3xl border border-slate-100/80 bg-white/90 shadow-sm">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400">
              <tr>
                <th className="px-5 py-3">Report ID</th>
                <th className="px-5 py-3">Reported User</th>
                <th className="px-5 py-3">Reasons</th>
                <th className="px-5 py-3">Submitted By</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-900">
              {filteredReports.map((report) => (
                <tr
                  key={report.id}
                  className="bg-white transition hover:bg-rose-50/40"
                >
                  <td className="px-5 py-4 font-mono text-xs text-slate-500">
                    {report.reportId || report.id}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">
                      {report.reportedUserId || "Unknown"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {report.customMessage || "No message"}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {report.reasons?.join(", ") || "—"}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {report.reportedByEmail || report.reportedByUserId}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        STATUS_COLORS[report.status] || STATUS_COLORS.pending
                      }`}
                    >
                      {report.status || "pending"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {formatDate(report.createdAt || report.timestamp)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className={`${ghostButton} border px-3 py-1.5 text-xs`}
                      >
                        View details
                      </button>
                      {report.reportedUserId && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleArchiveUser(report)}
                            className={`${secondaryButton} border-amber-100 bg-amber-50/60 px-3 py-1.5 text-xs text-amber-800`}
                          >
                            Archive user
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(report)}
                            className={`${dangerButton} px-3 py-1.5 text-xs`}
                          >
                            Delete user
                          </button>
                        </>
                      )}
                      {(report.status || "pending") === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleResolve(report, "resolved")}
                            className={`${primaryButton} px-3 py-1.5 text-xs`}
                          >
                            Mark resolved
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolve(report, "dismissed")}
                            className={`${secondaryButton} px-3 py-1.5 text-xs`}
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedReport && (
        <div className={adminOverlay}>
          <div className={`${adminShell} max-w-2xl`}>
            <div className="space-y-6 p-6 sm:p-8 text-sm text-slate-900">
              <div className="flex items-start justify-between">
                <div>
                  <p className={headingLabel}>report details</p>
                  <h3 className="text-2xl font-semibold text-slate-900">
                    {selectedReport.reportId || selectedReport.id}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {formatDate(
                      selectedReport.createdAt || selectedReport.timestamp
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 text-xl text-slate-500 transition hover:text-emerald-600"
                >
                  ×
                </button>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className={`${surfaceMuted}`}>
                  <p className={headingLabel}>status</p>
                  <p className="mt-2 font-semibold capitalize">
                    {selectedReport.status || "pending"}
                  </p>
                </div>
                <div className={`${surfaceMuted}`}>
                  <p className={headingLabel}>reported user</p>
                  <p className="mt-2 font-mono text-xs text-slate-500">
                    {selectedReport.reportedUserId}
                  </p>
                </div>
              </div>

              <div className={`${surfaceMuted}`}>
                <p className={headingLabel}>submitted by</p>
                <p className="mt-2 text-sm">
                  {selectedReport.reportedByEmail ||
                    selectedReport.reportedByUserId}
                </p>
              </div>
              <div className={`${surfaceMuted}`}>
                <p className={headingLabel}>reasons</p>
                <p className="mt-2 text-sm">
                  {selectedReport.reasons?.join(", ") || "No reason provided"}
                </p>
              </div>
              <div className={`${surfaceMuted}`}>
                <p className={headingLabel}>additional message</p>
                <p className="mt-2 whitespace-pre-line text-sm">
                  {selectedReport.customMessage || "No additional message"}
                </p>
              </div>

              {selectedReport.reportedUserId && (
                <div className="flex flex-wrap gap-3 border-t border-emerald-50/70 pt-4">
                  <button
                    type="button"
                    onClick={() => handleArchiveUser(selectedReport)}
                    className={`${secondaryButton} px-4 py-2 text-xs`}
                  >
                    Archive reported user
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(selectedReport)}
                    className={`${dangerButton} px-4 py-2 text-xs`}
                  >
                    Delete reported user
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

ReportsSection.propTypes = {
  id: PropTypes.string.isRequired,
  reports: PropTypes.arrayOf(PropTypes.object).isRequired,
  onUpdateReport: PropTypes.func,
  onArchiveUser: PropTypes.func,
  onDeleteUser: PropTypes.func,
};

ReportsSection.defaultProps = {
  onUpdateReport: undefined,
  onArchiveUser: undefined,
  onDeleteUser: undefined,
};

export default ReportsSection;
