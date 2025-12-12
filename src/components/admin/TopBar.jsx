import PropTypes from "prop-types";
import { headingLabel, primaryButton, badgeSoft } from "./theme";

const TopBar = ({ title, subtitle, ctaLabel, onCtaClick }) => (
  <header className="sticky top-0 z-20 border-b border-white/30 bg-white/80 px-8 py-5 backdrop-blur-2xl">
    <div className="flex flex-wrap items-center gap-4">
      <div className="min-w-60 flex-1">
        <p className={headingLabel}>admin control panel</p>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-semibold text-slate-900">{title}</h1>
          <span
            className={`${badgeSoft} hidden text-emerald-700 sm:inline-flex`}
          >
            Live sync enabled
          </span>
        </div>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-2xl border border-slate-100/80 bg-white/90 px-4 py-2 text-sm text-slate-600 shadow-sm shadow-slate-900/5 md:flex">
          <span aria-hidden>📅</span>
          <span>
            {new Date().toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
        <button type="button" onClick={onCtaClick} className={primaryButton}>
          {ctaLabel}
        </button>
      </div>
    </div>
  </header>
);

TopBar.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string.isRequired,
  ctaLabel: PropTypes.string.isRequired,
  onCtaClick: PropTypes.func,
};

export default TopBar;
