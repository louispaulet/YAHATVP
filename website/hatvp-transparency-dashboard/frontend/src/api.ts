import type {
  AgeAnalysisResponse,
  DashboardBreakdownResponse,
  DashboardDeclarationResponse,
  DashboardGenderResponse,
  DashboardHealthResponse,
  DashboardHighlightsResponse,
  DashboardOverviewResponse,
  DashboardSearchResponse,
  SimpleAnalysisResponse,
} from "./types";

const DEFAULT_API_URL = "http://localhost:8787";
const DASHBOARD_SCHEMA = "10";
let snapshotVersionRequest: Promise<{ snapshotDate: string; cacheVersion: string }> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMeta(value: unknown): value is Record<string, unknown> & { snapshotDate: string | null; generatedAt: string } {
  return (
    isRecord(value) &&
    typeof value.generatedAt === "string" &&
    (value.snapshotDate === null || typeof value.snapshotDate === "string")
  );
}

function isOverviewResponse(value: unknown): value is DashboardOverviewResponse {
  if (!isMeta(value)) return false;
  const tables = value.tables;
  return isRecord(tables) && ["declarations", "people", "incomes", "assets"].every(
    (name) => typeof tables[name] === "number",
  );
}

function isHealthResponse(value: unknown): value is DashboardHealthResponse {
  if (!isMeta(value) || typeof value.nextIngestionAt !== "string") return false;
  if (!Array.isArray(value.sources) || !Array.isArray(value.layers) || !Array.isArray(value.anomalies) || !Array.isArray(value.anomalyCategories)) return false;
  const quality = value.quality;
  return isRecord(quality) && ["errors", "warnings", "flaggedRecords"].every((key) => typeof quality[key] === "number")
    && typeof quality.regression === "boolean"
    && value.sources.every((item) => isRecord(item) && typeof item.sourceId === "string" && typeof item.declarations === "number" && typeof item.rawDeclarations === "number")
    && value.layers.every((item) => isRecord(item) && typeof item.layer === "string" && typeof item.rows === "number" && typeof item.reviewRows === "number")
    && value.anomalies.every((item) => isRecord(item) && typeof item.status === "string" && typeof item.rows === "number")
    && value.anomalyCategories.every((item) => isRecord(item) && typeof item.category === "string" && typeof item.rows === "number");
}

function isBreakdownResponse(value: unknown): value is DashboardBreakdownResponse {
  if (!isMeta(value) || !Array.isArray(value.items)) return false;
  return (value.totalValue === undefined || typeof value.totalValue === "number") &&
    (value.yearCount === undefined || typeof value.yearCount === "number");
}

function isGenderResponse(value: unknown): value is DashboardGenderResponse {
  return isMeta(value) && Array.isArray(value.gender) && typeof value.unknownRows === "number"
    && Array.isArray(value.positions);
}

function isSearchResponse(value: unknown): value is DashboardSearchResponse {
  return isMeta(value) && Array.isArray(value.results) && typeof value.resultCount === "number";
}

function isHighlightsResponse(value: unknown): value is DashboardHighlightsResponse {
  if (!isMeta(value)) return false;
  return Array.isArray(value.incomeChanges) && Array.isArray(value.unusualAssets)
    && Array.isArray(value.amendedRecords)
    && value.incomeChanges.every((item) => isRecord(item)
      && typeof item.absoluteChange === "number" && typeof item.reviewRequired === "boolean")
    && value.unusualAssets.every((item) => isRecord(item)
      && typeof item.amount === "number" && typeof item.reviewRequired === "boolean")
    && value.amendedRecords.every((item) => isRecord(item)
      && typeof item.filingCount === "number" && typeof item.amendedCount === "number");
}

function isDeclarationResponse(value: unknown): value is DashboardDeclarationResponse {
  return isMeta(value) && typeof value.rawXml === "string" && typeof value.declaration === "object" && value.declaration !== null;
}

function isSimpleAnalysisResponse(value: unknown): value is SimpleAnalysisResponse {
  return isMeta(value) && typeof value.includeHistory === "boolean"
    && Array.isArray(value.youngest) && Array.isArray(value.oldest)
    && Array.isArray(value.ageBins) && Array.isArray(value.ageBinsIncludingZero)
    && Array.isArray(value.zeroSalaryBins);
}

function isAgeAnalysisResponse(value: unknown): value is AgeAnalysisResponse {
  if (!isMeta(value) || !isRecord(value.person) || !Array.isArray(value.matches)) return false;
  const context = value.declarationContext;
  return isRecord(context) && typeof context.interestCount === "number"
    && typeof context.assetCount === "number" && Array.isArray(context.history)
    && Array.isArray(value.incomeByYear) && value.incomeByYear.every((year) =>
      isRecord(year) && typeof year.combinedAmount === "number" && Array.isArray(year.sources)
      && year.sources.every((source) => isRecord(source) && typeof source.sourceId === "string"
        && typeof source.amount === "number" && typeof source.metricEligible === "boolean"))
    && Array.isArray(value.assetInventory) && value.assetInventory.every((asset) =>
      isRecord(asset) && typeof asset.sourceId === "string" && typeof asset.kind === "string"
      && typeof asset.metricEligible === "boolean");
}

async function fetchJson<T>(
  path: string,
  validate: (value: unknown) => value is T,
  signal?: AbortSignal,
  cache?: RequestCache,
): Promise<T> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || DEFAULT_API_URL;
  const init: RequestInit = { headers: { Accept: "application/json" }, signal };
  if (cache) init.cache = cache;
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...init,
  });
  if (!response.ok) throw new Error("Dashboard data could not be loaded.");
  const payload: unknown = await response.json();
  if (!validate(payload)) throw new Error("Dashboard data has an unexpected shape.");
  return payload;
}

function isSnapshotVersion(
  value: unknown,
): value is { snapshotDate: string; cacheVersion: string } {
  return isRecord(value) && typeof value.snapshotDate === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(value.snapshotDate)
    && typeof value.cacheVersion === "string" && /^[a-f0-9]{64}$/.test(value.cacheVersion);
}

function fetchSnapshotVersion(): Promise<{ snapshotDate: string; cacheVersion: string }> {
  if (!snapshotVersionRequest) {
    snapshotVersionRequest = fetchJson(
      `/api/dashboard/version?schema=${DASHBOARD_SCHEMA}`,
      isSnapshotVersion,
      undefined,
      "no-store",
    ).finally(() => {
      snapshotVersionRequest = null;
    });
  }
  return snapshotVersionRequest;
}

async function fetchSnapshotJson<T>(
  path: string,
  validate: (value: unknown) => value is T,
  signal?: AbortSignal,
): Promise<T> {
  const version = await fetchSnapshotVersion();
  return fetchJson(
    `${path}&snapshot=${encodeURIComponent(version.snapshotDate)}&version=${version.cacheVersion}`,
    validate,
    signal,
  );
}

export function fetchOverview(signal?: AbortSignal): Promise<DashboardOverviewResponse> {
  return fetchSnapshotJson(`/api/dashboard/overview?schema=${DASHBOARD_SCHEMA}`, isOverviewResponse, signal);
}

export function fetchHealth(signal?: AbortSignal): Promise<DashboardHealthResponse> {
  return fetchJson(`/api/dashboard/health?schema=${DASHBOARD_SCHEMA}`, isHealthResponse, signal, "no-store");
}

export function fetchIncome(signal?: AbortSignal): Promise<DashboardBreakdownResponse> {
  return fetchSnapshotJson(`/api/dashboard/income?schema=${DASHBOARD_SCHEMA}`, isBreakdownResponse, signal);
}

export function fetchAssets(signal?: AbortSignal): Promise<DashboardBreakdownResponse> {
  return fetchSnapshotJson(`/api/dashboard/assets?schema=${DASHBOARD_SCHEMA}`, isBreakdownResponse, signal);
}

export function fetchDeclarations(signal?: AbortSignal): Promise<DashboardBreakdownResponse> {
  return fetchSnapshotJson(`/api/dashboard/declarations?schema=${DASHBOARD_SCHEMA}`, isBreakdownResponse, signal);
}

export function fetchGender(signal?: AbortSignal): Promise<DashboardGenderResponse> {
  return fetchSnapshotJson(`/api/dashboard/gender?schema=${DASHBOARD_SCHEMA}`, isGenderResponse, signal);
}

export function fetchHighlights(signal?: AbortSignal): Promise<DashboardHighlightsResponse> {
  return fetchSnapshotJson(`/api/dashboard/highlights?schema=${DASHBOARD_SCHEMA}`, isHighlightsResponse, signal);
}

export function fetchSearch(query: string, signal?: AbortSignal): Promise<DashboardSearchResponse> {
  return fetchJson(`/api/dashboard/search?q=${encodeURIComponent(query)}&schema=${DASHBOARD_SCHEMA}`, isSearchResponse, signal);
}

export function fetchDeclaration(uuid: string, signal?: AbortSignal): Promise<DashboardDeclarationResponse> {
  return fetchJson(`/api/dashboard/declarations/${encodeURIComponent(uuid)}?schema=${DASHBOARD_SCHEMA}`, isDeclarationResponse, signal);
}

export function fetchSimpleAnalysis(includeHistory = false, signal?: AbortSignal): Promise<SimpleAnalysisResponse> {
  return fetchSnapshotJson(`/api/dashboard/simple-analysis?schema=${DASHBOARD_SCHEMA}&includeHistory=${includeHistory}`, isSimpleAnalysisResponse, signal);
}

export function fetchAgeAnalysis(query: string, signal?: AbortSignal): Promise<AgeAnalysisResponse> {
  return fetchJson(`/api/dashboard/age-analysis?q=${encodeURIComponent(query)}&schema=${DASHBOARD_SCHEMA}`, isAgeAnalysisResponse, signal);
}
