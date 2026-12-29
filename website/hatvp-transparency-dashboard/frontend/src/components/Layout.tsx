import { useRouteFocus } from "../hooks/useRouteFocus";
import { InPageLink } from "./InPageLink";
import { ExternalLink, GitBranch } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useI18n } from "../context/I18nContext";
import { LanguageSwitcher } from "./LanguageSwitcher";

type SectionKey = "explore" | "declarations" | "data";
type ChildLink = { to: string; label: string; end?: boolean; frenchFlag?: boolean };

function sectionForPath(pathname: string): SectionKey | null {
  if (pathname === "/" || pathname.startsWith("/explore") || pathname.startsWith("/analysis") || pathname.startsWith("/presidential-election")) return "explore";
  if (pathname.startsWith("/search") || pathname.startsWith("/age-analysis") || pathname.startsWith("/declarations/")) return "declarations";
  if (pathname.startsWith("/about") || pathname.startsWith("/quality-issues") || pathname.startsWith("/pipeline-health")) return "data";
  return null;
}

function parentClass(active: boolean): string {
  return active
    ? "relative rounded-xl bg-white/70 px-3 py-2 text-[13px] font-bold text-ink transition after:absolute after:inset-x-3 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-emerald hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-emerald"
    : "relative rounded-xl px-3 py-2 text-[13px] font-semibold text-slate-500 transition hover:bg-white/50 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-emerald";
}

function childClass({ isActive }: { isActive: boolean }): string {
  return isActive
    ? "relative px-1 py-1.5 text-xs font-bold text-emerald transition after:absolute after:inset-x-1 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-emerald focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-emerald"
    : "relative px-1 py-1.5 text-xs font-semibold text-slate-500 transition hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-emerald";
}

function electionClass(isActive: boolean): string {
  return `relative inline-flex min-h-9 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-extrabold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-emerald ${isActive ? "border-emerald bg-white text-ink ring-2 ring-emerald/15" : "border-slate-300 bg-white text-ink hover:border-emerald/60"}`;
}

export function Layout({ children }: { children: ReactNode }) {
  const { language, locale } = useI18n();
  const { pathname } = useLocation();
  const currentSection = sectionForPath(pathname);
  useRouteFocus();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const sections = [
    { key: "explore" as const, to: "/", label: locale.nav.explore },
    { key: "declarations" as const, to: "/search", label: locale.nav.declarations },
    { key: "data" as const, to: "/about", label: locale.nav.data },
  ];
  const childrenBySection: Record<SectionKey, ChildLink[]> = {
    explore: [
      { to: "/", label: locale.nav.snapshot, end: true },
      { to: "/presidential-election", label: locale.nav.presidentialElection, frenchFlag: true },
      { to: "/explore", label: locale.nav.highlights },
      { to: "/analysis", label: locale.nav.populationPay },
    ],
    declarations: [
      { to: "/search", label: locale.nav.search },
      { to: "/age-analysis", label: locale.nav.profiles },
    ],
    data: [
      { to: "/about", label: locale.nav.sources, end: true },
      { to: "/quality-issues", label: locale.nav.quality },
      { to: "/pipeline-health", label: locale.nav.health },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <InPageLink hash="#main-content" className="sr-only fixed left-4 top-4 z-50 rounded-xl bg-ink px-4 py-3 text-sm font-bold text-white focus:not-sr-only focus:outline-2 focus:outline-offset-2 focus:outline-emerald">{locale.accessibility.skipToContent}</InPageLink>
      <header className="border-b border-slate-200/80 bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-5 lg:flex-nowrap lg:px-8 lg:py-4">
          <Link to="/" className="flex min-w-0 shrink-0 items-center gap-3">
            <img src="/hatvp-mark.webp" alt="" aria-hidden="true" className="size-10 rounded-xl object-cover shadow-sm" />
            <span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">HATVP</span><span className="block truncate text-sm font-semibold">{locale.brand.name}</span></span>
          </Link>
          <nav aria-label={locale.nav.label} className="order-3 -mx-1 flex w-[calc(100%+0.5rem)] min-w-0 flex-nowrap items-center gap-x-1 overflow-x-auto px-1 py-1 sm:gap-x-2 lg:order-none lg:w-auto lg:flex-1 lg:justify-end">
            {sections.map((section) => <Link key={section.key} to={section.to} aria-current={currentSection === section.key ? "page" : undefined} className={parentClass(currentSection === section.key)}>{section.label}</Link>)}
          </nav>
          <div className="ml-auto shrink-0"><LanguageSwitcher /></div>
        </div>
        {currentSection && <div className="border-t border-slate-200/60 bg-canvas/60"><nav aria-label={locale.nav.sectionLabel} className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2 lg:px-8">{childrenBySection[currentSection].map((child) => <NavLink key={child.to} to={child.to} end={child.end} className={({ isActive }) => child.frenchFlag ? electionClass(isActive) : childClass({ isActive })}>{child.frenchFlag && <span aria-hidden="true" className="flex h-5 w-6 overflow-hidden rounded-sm border border-slate-200 shadow-inner"><span className="w-1/3 bg-[#000091]" /><span className="w-1/3 bg-white" /><span className="w-1/3 bg-[#e1000f]" /></span>}{child.label}</NavLink>)}</nav></div>}
      </header>
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <footer className="mt-auto border-t border-slate-200/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>{locale.footer.builtFrom}</span>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <a className="inline-flex items-center gap-1.5 font-semibold text-slate-700 underline decoration-lime underline-offset-4" href="https://github.com/louispaulet/YAHATVP/tree/main" target="_blank" rel="noreferrer"><GitBranch size={13} strokeWidth={1.8} aria-hidden="true" />{locale.footer.project}</a>
            <a className="inline-flex items-center gap-1.5 font-semibold text-slate-700 underline decoration-lime underline-offset-4" href="https://www.hatvp.fr/" target="_blank" rel="noreferrer">hatvp.fr<ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}
