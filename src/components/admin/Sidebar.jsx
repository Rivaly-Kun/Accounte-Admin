import PropTypes from "prop-types";
import { badgeSoft, headingLabel, secondaryButton } from "./theme";

const Sidebar = ({ navItems, activeNav, onSelect, onLogout }) => {
  const handleSelect = (item) => {
    if (onSelect) {
      onSelect(item.id);
    }
  };

  return (
    <aside className="flex w-72 flex-col border-r border-slate-100/80 bg-linear-to-b from-white/90 via-emerald-50/40 to-white/70 px-4 pt-6 backdrop-blur-xl">
      <div className="rounded-3xl bg-white/90 p-4 text-left shadow-md shadow-emerald-200/40 ring-1 ring-emerald-50">
        <div className="flex items-center gap-4">
          <div className="relative h-12 w-12 overflow-hidden rounded-2xl bg-white/60 shadow-lg shadow-emerald-500/20">
            <img
              src="/imgs/Acc-removebg.png"
              alt="Accountè mark"
              className="h-full w-full object-cover"
            />
            <span className="absolute -right-1 -bottom-1 rounded-full bg-white px-1 text-[10px] font-semibold text-emerald-600 shadow">
              24
            </span>
          </div>
          <div>
            <p className={headingLabel}>accountè admin</p>
            <p className="text-lg font-semibold text-slate-900">
              Command Center
            </p>
            <p className="text-xs text-slate-500">
              Monitor, approve, orchestrate
            </p>
          </div>
        </div>
      </div>

      <nav className="mt-6 flex-1 space-y-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item)}
            className={`group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              activeNav === item.id
                ? "bg-slate-900 text-white shadow-lg shadow-slate-900/30"
                : "text-slate-500 hover:bg-white/80 hover:text-slate-900"
            }`}
            aria-pressed={activeNav === item.id}
            aria-current={activeNav === item.id ? "page" : undefined}
          >
            <span className="text-xl" aria-hidden>
              {item.icon}
            </span>
            <div className="flex-1 text-left">
              <p>{item.label}</p>
              {item.description && (
                <p className="text-[11px] font-normal text-slate-400">
                  {item.description}
                </p>
              )}
            </div>
            {item.badge && (
              <span className={`${badgeSoft} bg-white/20 text-white/90`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div className="mt-4 rounded-3xl bg-white/90 p-4 shadow-inner shadow-emerald-100/60 ring-1 ring-emerald-50">
        <div className="mb-3">
          <p className={headingLabel}>session</p>
          <p className="text-sm text-slate-500">
            You are logged in as super admin
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className={`${secondaryButton} w-full justify-between`}
        >
          <span className="flex items-center gap-3 text-slate-700">
            <span aria-hidden>↩</span>
            Log out
          </span>
          <span className="text-xs font-semibold text-slate-400">Shift+L</span>
        </button>
      </div>
    </aside>
  );
};

Sidebar.propTypes = {
  navItems: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      icon: PropTypes.node.isRequired,
      description: PropTypes.string,
    })
  ).isRequired,
  activeNav: PropTypes.string.isRequired,
  onSelect: PropTypes.func,
  onLogout: PropTypes.func,
};

export default Sidebar;
