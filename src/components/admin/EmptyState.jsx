import PropTypes from "prop-types";
import { badgeSoft, surfaceMuted } from "./theme";

const EmptyState = ({ icon = "📭", title, description, action }) => (
  <div className={`${surfaceMuted} flex flex-col items-center text-center`}>
    <div
      className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-3xl"
      aria-hidden
    >
      {icon}
    </div>
    <p className="text-base font-semibold text-slate-900">{title}</p>
    {description && (
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
    <span className={`${badgeSoft} mt-4 text-emerald-700`}>
      Awaiting new data
    </span>
  </div>
);

EmptyState.propTypes = {
  icon: PropTypes.node,
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  action: PropTypes.node,
};

export default EmptyState;
