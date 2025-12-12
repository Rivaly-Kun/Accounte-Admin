export const adminOverlay =
  "fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-xl";

export const adminShell =
  "w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-[32px] bg-white/95 text-slate-900 shadow-2xl shadow-emerald-900/10 ring-1 ring-emerald-100";

export const panelSurface =
  "rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-emerald-50/80";

export const surfaceMuted =
  "rounded-2xl border border-slate-100/80 bg-white/90 p-5 shadow-sm shadow-slate-900/5";

export const surfaceTinted = {
  emerald:
    "rounded-2xl border border-emerald-100/80 bg-emerald-50/60 text-emerald-900",
  sky: "rounded-2xl border border-sky-100/80 bg-sky-50/70 text-sky-900",
  rose: "rounded-2xl border border-rose-100/80 bg-rose-50/70 text-rose-900",
  amber: "rounded-2xl border border-amber-100/80 bg-amber-50/70 text-amber-900",
};

export const badgeSoft =
  "inline-flex items-center gap-2 rounded-full border border-slate-100/80 bg-slate-50/70 px-3 py-1 text-xs font-semibold text-slate-600";

export const headingLabel =
  "text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-emerald-500 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:from-emerald-600 hover:to-emerald-700";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-200 hover:text-emerald-700";

export const ghostButton =
  "inline-flex items-center justify-center gap-2 rounded-2xl border border-transparent px-3 py-1.5 text-sm font-semibold text-slate-500 transition hover:text-emerald-600";

export const dangerButton =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500/90 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-500/30 transition hover:bg-rose-600";

export const statusBadges = {
  pending: "bg-amber-50 text-amber-700 border border-amber-100",
  approved: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  completed: "bg-sky-50 text-sky-700 border border-sky-100",
  rejected: "bg-rose-50 text-rose-700 border border-rose-100",
};

export const gradientHalo =
  "absolute inset-y-0 right-0 z-0 w-32 translate-x-10 rounded-2xl bg-linear-to-b from-emerald-100/60 via-white to-transparent blur-3xl";
