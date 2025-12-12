import PropTypes from "prop-types";
import StatCard from "../../admin/StatCard";
import {
  badgeSoft,
  headingLabel,
  panelSurface,
  primaryButton,
  surfaceMuted,
} from "../theme";

const OverviewSection = ({
  id,
  stats,
  quickActions,
  recentListings,
  lastUpdatedLabel,
  onQuickAction,
}) => (
  <section id={id} className={`${panelSurface} space-y-6`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className={headingLabel}>overview</p>
        <h2 className="text-2xl font-semibold text-slate-900">
          Marketplace pulse
        </h2>
        <p className="text-sm text-slate-500">
          Realtime signal across orders, listings, and approvals.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
        <span className={`${badgeSoft} text-emerald-700`}>
          Auto-sync enabled
        </span>
        <span>{lastUpdatedLabel}</span>
      </div>
    </div>

    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map((card) => (
        <StatCard key={card.label} {...card} />
      ))}
    </div>

    <div className="grid gap-6 lg:grid-cols-3">
      <div className={`${surfaceMuted} space-y-4`}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Quick actions
          </h3>
          <span className={headingLabel}>admin tools</span>
        </div>
        <div className="space-y-3">
          {quickActions.map((action) => (
            <button
              key={action.id ?? action.label}
              type="button"
              onClick={() => onQuickAction?.(action)}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-100/80 bg-white/70 px-4 py-3 text-left text-sm text-slate-900 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:text-emerald-800"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl" aria-hidden>
                  {action.icon}
                </span>
                <div>
                  <p className="font-semibold">{action.label}</p>
                  <p className="text-xs text-slate-500">{action.description}</p>
                </div>
              </div>
              {action.shortcut && (
                <span className="text-xs font-semibold text-emerald-600">
                  {action.shortcut}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2 rounded-2xl border border-slate-100/80 bg-white/90 p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Recent listings
            </h3>
            <p className="text-xs text-slate-500">
              Latest uploads from sellers
            </p>
          </div>
          <button type="button" className={primaryButton}>
            View catalog
          </button>
        </div>
        {recentListings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50/80 p-8 text-center">
            <span className="mb-3 text-5xl" aria-hidden>
              📚
            </span>
            <p className="text-sm font-semibold text-slate-900">
              No recent listings
            </p>
            <p className="text-xs text-slate-500">
              New submissions will populate this stream
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentListings.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-100/80 bg-white/80 px-4 py-3"
              >
                <div className="flex min-w-60 flex-1 items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-2xl">
                    <span aria-hidden>📘</span>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.program}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  <span className="font-semibold text-slate-900">
                    {item.price}
                  </span>
                  {item.status && (
                    <span className={`${badgeSoft} text-emerald-700`}>
                      {item.status}
                    </span>
                  )}
                  {item.updatedAgo && (
                    <span className="text-xs text-slate-400">
                      {item.updatedAgo}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </section>
);

OverviewSection.propTypes = {
  id: PropTypes.string.isRequired,
  stats: PropTypes.arrayOf(PropTypes.object).isRequired,
  quickActions: PropTypes.arrayOf(PropTypes.object).isRequired,
  recentListings: PropTypes.arrayOf(PropTypes.object).isRequired,
  lastUpdatedLabel: PropTypes.string,
  onQuickAction: PropTypes.func,
};

export default OverviewSection;
