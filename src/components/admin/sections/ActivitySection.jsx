import PropTypes from "prop-types";
import { badgeSoft, headingLabel, panelSurface, surfaceMuted } from "../theme";

const ActivitySection = ({ id, activities }) => (
  <section id={id} className={`${panelSurface} space-y-4`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className={headingLabel}>activity</p>
        <h2 className="text-2xl font-semibold text-slate-900">
          System audit trail
        </h2>
      </div>
      <button
        type="button"
        className="rounded-2xl border border-slate-200/80 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-emerald-200 hover:text-emerald-700"
      >
        Download logs
      </button>
    </div>

    {activities.length === 0 ? (
      <div className={`${surfaceMuted} text-center`}>
        <span className="mb-3 text-5xl" aria-hidden>
          📋
        </span>
        <p className="text-sm font-semibold text-slate-900">No activity logs</p>
        <p className="text-xs text-slate-500">
          System activity will be logged here
        </p>
      </div>
    ) : (
      <ol className="space-y-3">
        {activities.map((activity) => (
          <li
            key={activity.id}
            className="rounded-2xl border border-white/80 bg-white/95 px-4 py-3 shadow-sm shadow-slate-900/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {activity.description}
                </p>
                <p className="text-xs text-slate-500">{activity.meta}</p>
              </div>
              <span className={`${badgeSoft} text-emerald-700`}>
                {activity.timestamp}
              </span>
            </div>
          </li>
        ))}
      </ol>
    )}
  </section>
);

ActivitySection.propTypes = {
  id: PropTypes.string.isRequired,
  activities: PropTypes.arrayOf(PropTypes.object).isRequired,
};

export default ActivitySection;
