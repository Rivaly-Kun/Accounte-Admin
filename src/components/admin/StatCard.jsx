import PropTypes from "prop-types";
import { gradientHalo, headingLabel } from "./theme";

const variantStyles = {
  primary: {
    accent: "from-emerald-100/90 via-emerald-50 to-transparent",
    text: "text-slate-900",
  },
  neutral: {
    accent: "from-slate-200/90 via-white to-transparent",
    text: "text-slate-600",
  },
  success: {
    accent: "from-emerald-200/80 via-emerald-50 to-transparent",
    text: "text-emerald-700",
  },
  warning: {
    accent: "from-amber-200/80 via-amber-50 to-transparent",
    text: "text-amber-700",
  },
};

const StatCard = ({
  label,
  value,
  trend,
  trendLabel,
  icon,
  variant = "primary",
}) => {
  const styles = variantStyles[variant] ?? variantStyles.primary;

  return (
    <div className="group relative overflow-hidden rounded-3xl bg-white/90 p-5 shadow-sm shadow-slate-900/5 ring-1 ring-slate-100 transition hover:-translate-y-1.5 hover:shadow-xl">
      <div className={gradientHalo} />
      <div
        className={`pointer-events-none absolute inset-0 bg-linear-to-br ${styles.accent} opacity-80 blur-3xl transition group-hover:opacity-100`}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className={headingLabel}>{label}</p>
          <p className={`text-3xl font-semibold ${styles.text}`}>{value}</p>
          {trendLabel && (
            <p className="mt-2 text-xs text-slate-500">
              <span className="font-semibold text-emerald-600">{trend}</span>{" "}
              {trendLabel}
            </p>
          )}
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-xl text-white shadow-lg shadow-slate-900/30">
          <span aria-hidden>{icon}</span>
        </div>
      </div>
    </div>
  );
};

StatCard.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  trend: PropTypes.string,
  trendLabel: PropTypes.string,
  icon: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(Object.keys(variantStyles)),
};

export default StatCard;
