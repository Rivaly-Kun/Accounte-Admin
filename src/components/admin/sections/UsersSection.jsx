import PropTypes from "prop-types";
import { useState } from "react";

const UsersSection = ({
  id,
  users,
  onUpdateStatus,
  onToggleVerification,
  onDeleteUser,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Filter users based on search term and active tab
  const filteredUsers = users.filter((user) => {
    const userName = (user.name || "").toLowerCase();
    const userEmail = (user.email || "").toLowerCase();
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      userName.includes(searchLower) || userEmail.includes(searchLower);

    if (activeTab === "all") return matchesSearch;
    if (activeTab === "active")
      return matchesSearch && user.status === "active";
    if (activeTab === "suspended")
      return matchesSearch && user.status === "suspended";
    if (activeTab === "archived")
      return matchesSearch && user.status === "archived";
    return matchesSearch;
  });

  const tabCounts = {
    all: users.length,
    active: users.filter((u) => u.status === "active").length,
    suspended: users.filter((u) => u.status === "suspended").length,
    archived: users.filter((u) => u.status === "archived").length,
  };

  const tabs = [
    { id: "all", label: "All Users", count: tabCounts.all },
    { id: "active", label: "Active", count: tabCounts.active },
    { id: "suspended", label: "Suspended", count: tabCounts.suspended },
    { id: "archived", label: "Archived", count: tabCounts.archived },
  ];

  return (
    <section
      id={id}
      className="space-y-4 rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-[#f0e2d3]/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c69b86]">
            Users
          </p>
          <h2 className="text-2xl font-black text-[#3b1115]">
            Community roster
          </h2>
        </div>
        <button
          type="button"
          className="rounded-xl border border-[#f1e0d0] px-4 py-2 text-sm font-semibold text-[#7d4a43] transition hover:border-[#4a0617] hover:text-[#4a0617]"
        >
          Export .CSV
        </button>
      </div>

      {/* Search Bar */}
      <div className="rounded-xl border border-[#f1e0d0] bg-white p-3">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-[#f0e2d3] bg-white px-4 py-2 text-sm text-[#3b1115] placeholder-[#b08978] transition focus:border-[#4a0617] focus:outline-none focus:ring-2 focus:ring-[#4a0617]/20"
        />
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#f1e0d0] pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "bg-[#4a0617] text-white"
                : "border border-[#f1e0d0] text-[#7d4a43] hover:border-[#4a0617] hover:text-[#4a0617]"
            }`}
          >
            {tab.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === tab.id
                  ? "bg-white text-[#4a0617]"
                  : "bg-[#f0e2d3] text-[#7d4a43]"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {filteredUsers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#f1e0d0] bg-white p-12 text-center">
          <span className="mb-3 text-5xl" aria-hidden>
            👥
          </span>
          <p className="text-sm font-semibold text-[#3b1115]">
            {users.length === 0 ? "No users available" : "No matching users"}
          </p>
          <p className="text-xs text-[#b08978]">
            {users.length === 0
              ? "User data will appear here once available"
              : "Try adjusting your search filters"}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#f1e0d0]">
          <table className="min-w-full divide-y divide-[#f1e0d0]">
            <thead className="bg-[#fdf6ef] text-left text-xs font-semibold uppercase tracking-[0.3em] text-[#c69b86]">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Program</th>
                <th className="px-5 py-3">Listings</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f7ebe0] text-sm text-[#3b1115]">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="bg-white/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold">
                      {user.name || "Unknown User"}
                    </p>
                    <p className="text-xs text-[#b08978]">
                      {user.email ||
                        `ID: ${user.studentId || user.id?.substring(0, 8)}`}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p>{user.program || "Not specified"}</p>
                    <p className="text-xs text-[#b08978]">
                      {user.department || "General"}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold">{user.itemsSold || 0} sold</p>
                    <p className="text-xs text-[#b08978]">
                      {user.itemsListed || 0} active
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        user.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : user.status === "suspended"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      <span aria-hidden>
                        {user.status === "active"
                          ? "🟢"
                          : user.status === "suspended"
                          ? "🟡"
                          : "⚫"}
                      </span>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2 text-xs font-semibold">
                      {user.status !== "archived" && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStatus(
                              user,
                              user.status === "active" ? "suspended" : "active"
                            )
                          }
                          className="rounded-full border border-[#f1e0d0] px-3 py-1 text-[#7d4a43] transition hover:border-[#4a0617] hover:text-[#4a0617]"
                        >
                          {user.status === "active" ? "Suspend" : "Activate"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStatus(
                            user,
                            user.status === "archived" ? "active" : "archived"
                          )
                        }
                        className={`rounded-full border px-3 py-1 transition ${
                          user.status === "archived"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-800"
                        }`}
                      >
                        {user.status === "archived" ? "Unarchive" : "Archive"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Are you sure you want to delete ${user.name}? This action cannot be undone.`
                            )
                          ) {
                            onDeleteUser(user);
                          }
                        }}
                        className="rounded-full border border-red-300 px-3 py-1 text-red-600 transition hover:border-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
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

UsersSection.propTypes = {
  id: PropTypes.string.isRequired,
  users: PropTypes.arrayOf(PropTypes.object).isRequired,
  onUpdateStatus: PropTypes.func.isRequired,
  onToggleVerification: PropTypes.func.isRequired,
  onDeleteUser: PropTypes.func.isRequired,
};

export default UsersSection;
