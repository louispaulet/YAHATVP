import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "../context/I18nContext";
import { formatNumber, formatPercentage } from "../formatters";

interface Candidate {
  name: string;
  pollShare: number | null;
  declarationCount: number;
  onlineCount: number;
  unpublishedOfficialCount: number;
  archiveOnlyCount: number;
  latestUuid?: string;
  latestDate?: string;
  latestSource?: "hatvp_website" | "wayback_github";
}

const candidates: Candidate[] = [
  { name: "Nathalie Arthaud", pollShare: 0.8, declarationCount: 0, onlineCount: 0, unpublishedOfficialCount: 0, archiveOnlyCount: 0 },
  { name: "Gabriel Attal", pollShare: 4.3, declarationCount: 11, onlineCount: 2, unpublishedOfficialCount: 0, archiveOnlyCount: 9, latestUuid: "7b3abec4-664f-4c5e-8829-736841a9ed8d", latestDate: "2025-01-24", latestSource: "hatvp_website" },
  { name: "Xavier Bertrand", pollShare: null, declarationCount: 7, onlineCount: 7, unpublishedOfficialCount: 0, archiveOnlyCount: 0, latestUuid: "57fa1d74-6fc7-4963-ab12-a7093c723ef0", latestDate: "2025-04-03", latestSource: "hatvp_website" },
  { name: "Nicolas Dupont-Aignan", pollShare: 1.7, declarationCount: 8, onlineCount: 0, unpublishedOfficialCount: 0, archiveOnlyCount: 8, latestUuid: "c709d5b1-c034-4a36-96c8-4e659481408e", latestDate: "2022-12-15", latestSource: "wayback_github" },
  { name: "Raphaël Glucksmann", pollShare: 11.8, declarationCount: 3, onlineCount: 2, unpublishedOfficialCount: 0, archiveOnlyCount: 1, latestUuid: "fa165e89-0e6f-4658-8c99-9a8a786d5562", latestDate: "2025-12-05", latestSource: "hatvp_website" },
  { name: "Marine Le Pen", pollShare: 32.8, declarationCount: 9, onlineCount: 3, unpublishedOfficialCount: 0, archiveOnlyCount: 6, latestUuid: "20d15cdd-6a8d-4252-b04f-762c97dc2bd2", latestDate: "2026-01-30", latestSource: "hatvp_website" },
  { name: "David Lisnard", pollShare: 15.4, declarationCount: 32, onlineCount: 7, unpublishedOfficialCount: 0, archiveOnlyCount: 25, latestUuid: "3015d90d-3827-43b8-aa7a-311dda49e741", latestDate: "2025-12-24", latestSource: "wayback_github" },
  { name: "Jean-Luc Mélenchon", pollShare: 18.5, declarationCount: 2, onlineCount: 0, unpublishedOfficialCount: 0, archiveOnlyCount: 2, latestUuid: "668445ec-2da8-4b1d-9c01-326078ebdfdd", latestDate: "2020-02-18", latestSource: "wayback_github" },
  { name: "Édouard Philippe", pollShare: 9.4, declarationCount: 8, onlineCount: 0, unpublishedOfficialCount: 0, archiveOnlyCount: 8, latestUuid: "cfc88de0-c4d7-4be7-860f-e46f527e3303", latestDate: "2023-10-15", latestSource: "wayback_github" },
  { name: "Bruno Retailleau", pollShare: 4.1, declarationCount: 6, onlineCount: 0, unpublishedOfficialCount: 2, archiveOnlyCount: 4, latestUuid: "798296c9-81de-421b-85ee-ba3716e87c77", latestDate: "2026-02-03", latestSource: "wayback_github" },
  { name: "Fabien Roussel", pollShare: 1.9, declarationCount: 5, onlineCount: 0, unpublishedOfficialCount: 0, archiveOnlyCount: 5, latestUuid: "7be72119-19a2-4754-87cf-0c7155213edd", latestDate: "2022-09-19", latestSource: "wayback_github" },
  { name: "Dominique de Villepin", pollShare: 2.1, declarationCount: 0, onlineCount: 0, unpublishedOfficialCount: 0, archiveOnlyCount: 0 },
];

const orderedCandidates = [...candidates].sort((a, b) => {
  if (a.pollShare === null) return 1;
  if (b.pollShare === null) return -1;
  return b.pollShare - a.pollShare;
});

function displayDate(value: string, language: "en" | "fr"): string {
  return new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium" }).format(new Date(`${value}T12:00:00Z`));
}

function countLabel(template: string, count: number, language: "en" | "fr"): string {
  return template.replace("{count}", formatNumber(count, language));
}

export function PresidentialElectionPage() {
  const { language, locale } = useI18n();
  const copy = locale.presidentialElection;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
      <section className="hero-grid overflow-hidden rounded-[2rem] bg-ink px-6 py-9 text-white shadow-soft sm:px-10 sm:py-11">
        <p className="relative z-10 text-xs font-bold uppercase tracking-[0.18em] text-lime">{copy.eyebrow}</p>
        <h1 className="relative z-10 mt-4 max-w-3xl text-4xl font-black leading-[1.04] tracking-[-0.04em] sm:text-5xl">{copy.title}</h1>
        <p className="relative z-10 mt-5 max-w-3xl text-base leading-7 text-slate-300">{copy.description}</p>
      </section>

      <section className="dashboard-card mt-5 p-5 sm:p-7" aria-label={copy.contextTitle}>
        <div className="grid gap-5 md:grid-cols-2 md:gap-8">
          <div className="min-w-0 border-l-2 border-emerald pl-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">{copy.declarationSnapshot}</p>
            <p className="mt-2 text-lg font-bold text-ink">{displayDate(copy.declarationDate, language)}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{copy.matchingMethod}</p>
          </div>
          <div className="min-w-0 border-l-2 border-sky pl-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">{copy.pollSnapshot}</p>
            <p className="mt-2 text-lg font-bold text-ink">{displayDate(copy.pollDate, language)}</p>
            <a href="https://sondage-presidentielle.fr/" target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-ink underline decoration-emerald decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald">
              {copy.pollSource}<ExternalLink size={15} aria-hidden="true" />
            </a>
            <p className="mt-2 text-sm leading-6 text-slate-600">{copy.pollCaveat}</p>
          </div>
        </div>
      </section>

      <section className="mt-10" aria-labelledby="election-candidates-heading">
        <div className="mb-5 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald">{copy.listEyebrow}</p>
          <h2 id="election-candidates-heading" className="mt-2 text-2xl font-black tracking-tight text-ink sm:text-3xl">{copy.listTitle}</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">{copy.listDescription}</p>
        </div>
        <ol className="grid min-w-0 gap-4 lg:grid-cols-2">
          {orderedCandidates.map((candidate, index) => (
            <li key={candidate.name} className="min-w-0">
              <article className="dashboard-card h-full p-5 sm:p-6" aria-labelledby={`candidate-${index}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">{copy.orderLabel.replace("{rank}", formatNumber(index + 1, language))}</p>
                    <h3 id={`candidate-${index}`} className="mt-2 break-words text-xl font-black tracking-tight text-ink">{candidate.name}</h3>
                  </div>
                  <div className="shrink-0 text-right">
                    {candidate.pollShare === null
                      ? <p className="max-w-28 text-xs font-bold leading-5 text-slate-500">{copy.notInPoll}</p>
                      : <><p className="text-xl font-black tabular-nums text-ink">{formatPercentage(candidate.pollShare, language)}</p><p className="text-xs font-semibold text-slate-500">{copy.pollMeasure}</p></>}
                  </div>
                </div>
                {candidate.pollShare !== null && <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-subtle" aria-hidden="true"><div className="h-full rounded-full bg-emerald" style={{ width: `${candidate.pollShare}%` }} /></div>}

                {candidate.declarationCount > 0 ? <>
                  <div className="mt-5 border-y border-slate-100 py-3">
                    <p className="text-sm font-bold text-ink">{countLabel(copy.declarationCount, candidate.declarationCount, language)}</p>
                    <ul className="mt-2 flex flex-wrap gap-2 text-xs leading-5 text-slate-600">
                      {candidate.onlineCount > 0 && <li className="rounded-lg bg-emerald/10 px-2.5 py-1">{countLabel(copy.onlineCount, candidate.onlineCount, language)}</li>}
                      {candidate.unpublishedOfficialCount > 0 && <li className="rounded-lg bg-surface-subtle px-2.5 py-1">{countLabel(copy.unpublishedOfficialCount, candidate.unpublishedOfficialCount, language)}</li>}
                      {candidate.archiveOnlyCount > 0 && <li className="rounded-lg bg-surface-subtle px-2.5 py-1">{countLabel(copy.archiveOnlyCount, candidate.archiveOnlyCount, language)}</li>}
                    </ul>
                  </div>
                  {candidate.latestUuid && candidate.latestDate && candidate.latestSource && <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">{copy.latestDeclaration}</p>
                      <p className="mt-1 text-sm font-semibold text-ink">{displayDate(candidate.latestDate, language)}</p>
                      <p className="mt-1 text-xs text-slate-500">{candidate.latestSource === "hatvp_website" ? copy.latestOfficial : copy.latestArchive}</p>
                    </div>
                    <Link to={`/declarations/${encodeURIComponent(candidate.latestUuid)}`} aria-label={`${copy.openLatest}: ${candidate.name}`} className="inline-flex min-h-11 max-w-full items-center justify-center rounded-xl bg-emerald px-4 py-2 text-center text-sm font-bold text-white transition hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-emerald">{copy.openLatest}</Link>
                  </div>}
                </> : <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-surface-subtle p-4">
                  <p className="text-sm font-bold text-ink">{copy.noDeclaration}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{copy.noDeclarationNote}</p>
                </div>}
              </article>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
