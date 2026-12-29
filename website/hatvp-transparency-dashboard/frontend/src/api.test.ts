import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAgeAnalysis, fetchAssets, fetchDeclaration, fetchGender, fetchHealth, fetchHighlights, fetchIncome, fetchOverview, fetchSearch, fetchSimpleAnalysis } from "./api";

const cacheVersion = "a".repeat(64);
const snapshotVersion = { snapshotDate: "2026-08-18", cacheVersion };

describe("dashboard API client", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("loads the overview slice", async () => {
    const response = {
      snapshotDate: "2026-08-18",
      generatedAt: "2026-08-18T08:00:00Z",
      tables: { declarations: 1, people: 1, incomes: 2, assets: 3 },
    };
    const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(
      url.includes("/version") ? snapshotVersion : response,
    ), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchOverview()).resolves.toEqual(response);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/overview?schema=10&snapshot=2026-08-18&version=${cacheVersion}`,
    ]);
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({ cache: "no-store" }));
  });

  it("loads breakdown slices independently", async () => {
    const response = { snapshotDate: "2026-08-18", generatedAt: "now", items: [] };
    const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(
      url.includes("/version") ? snapshotVersion : response,
    ), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchIncome()).resolves.toEqual(response);
    await expect(fetchAssets()).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/income?schema=10&snapshot=2026-08-18&version=${cacheVersion}`,
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/assets?schema=10&snapshot=2026-08-18&version=${cacheVersion}`,
    ]);
  });

  it("loads the pipeline health slice", async () => {
    const response = {
      snapshotDate: "2026-08-18", generatedAt: "now", nextIngestionAt: "2026-08-24T05:00:00Z",
      sources: [{ sourceId: "hatvp_website", declarations: 1, rawDeclarations: 2 }],
      layers: [{ layer: "gold", rows: 1, reviewRows: 0 }],
      quality: { errors: 0, warnings: 1, flaggedRecords: 1, regression: false },
      anomalies: [{ status: "active", rows: 1 }],
      anomalyCategories: [{ category: "COMP_YOY_CHANGE", rows: 1 }],
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchHealth()).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8787/api/dashboard/health?schema=10", expect.objectContaining({ cache: "no-store" }));
  });

  it("loads the gender slice", async () => {
    const response = { snapshotDate: "2026-08-18", generatedAt: "now", gender: [], unknownRows: 0, positions: [] };
    vi.stubGlobal("fetch", vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(
      url.includes("/version") ? snapshotVersion : response,
    ), { status: 200 }))));

    await expect(fetchGender()).resolves.toEqual(response);
  });

  it("loads the source-linked highlights slice", async () => {
    const response = { snapshotDate: "2026-08-18", generatedAt: "now",
      incomeChanges: [], unusualAssets: [], amendedRecords: [] };
    const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(
      url.includes("/version") ? snapshotVersion : response,
    ), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchHighlights()).resolves.toEqual(response);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/highlights?schema=10&snapshot=2026-08-18&version=${cacheVersion}`,
    ]);
  });

  it("loads both analysis slices with the expected query", async () => {
    const simple = { snapshotDate: "2026-08-18", generatedAt: "now", includeHistory: false, referenceDate: "2026-08-18", youngest: [], oldest: [], ageBins: [], ageBinsIncludingZero: [], zeroSalaryBins: [] };
    const age = { snapshotDate: "2026-08-18", generatedAt: "now", person: {}, matches: [], declarationContext: { interestCount: 0, assetCount: 0, history: [] }, incomeByYear: [], assetInventory: [] };
    const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(
      url.includes("/version") ? snapshotVersion : url.includes("simple-analysis") ? simple : age,
    ), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchSimpleAnalysis()).resolves.toEqual(simple);
    await expect(fetchAgeAnalysis("Sébastien Lecornu")).resolves.toEqual(age);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/simple-analysis?schema=10&includeHistory=false&snapshot=2026-08-18&version=${cacheVersion}`,
      "http://localhost:8787/api/dashboard/age-analysis?q=S%C3%A9bastien%20Lecornu&schema=10",
    ]);
  });

  it("uses a separate snapshot cache URL for confirmed publication history", async () => {
    const current = { snapshotDate: "2026-08-18", generatedAt: "now", includeHistory: false,
      referenceDate: "2026-08-18", youngest: [], oldest: [], ageBins: [],
      ageBinsIncludingZero: [], zeroSalaryBins: [] };
    const history = { ...current, includeHistory: true };
    const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(
      url.includes("/version") ? snapshotVersion : url.includes("includeHistory=true") ? history : current,
    ), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchSimpleAnalysis(true)).resolves.toEqual(history);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/simple-analysis?schema=10&includeHistory=true&snapshot=2026-08-18&version=${cacheVersion}`,
    ]);
  });

  it("rotates summary cache URLs when published state changes on the same date", async () => {
    const simple = {
      snapshotDate: "2026-08-18", generatedAt: "now", includeHistory: false, referenceDate: "2026-08-18",
      youngest: [], oldest: [], ageBins: [], ageBinsIncludingZero: [], zeroSalaryBins: [],
    };
    let version = 0;
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/version")) {
        version += 1;
        const digest = version === 1 ? cacheVersion : "b".repeat(64);
        return Promise.resolve(new Response(JSON.stringify({ snapshotDate: "2026-08-18", cacheVersion: digest })));
      }
      return Promise.resolve(new Response(JSON.stringify(simple)));
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchSimpleAnalysis();
    await fetchSimpleAnalysis();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/simple-analysis?schema=10&includeHistory=false&snapshot=2026-08-18&version=${cacheVersion}`,
      "http://localhost:8787/api/dashboard/version?schema=10",
      `http://localhost:8787/api/dashboard/simple-analysis?schema=10&includeHistory=false&snapshot=2026-08-18&version=${"b".repeat(64)}`,
    ]);
  });

  it("uses a new cache key for declaration search and detail responses", async () => {
    const search = { snapshotDate: "2026-10-26", generatedAt: "now", results: [], resultCount: 0 };
    const declaration = { snapshotDate: "2026-10-26", generatedAt: "now", declaration: {}, rawXml: "<declaration />" };
    const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(url.includes("/search") ? search : declaration), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchSearch("historical declaration")).resolves.toEqual(search);
    await expect(fetchDeclaration("fixture-uuid")).resolves.toEqual(declaration);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8787/api/dashboard/search?q=historical%20declaration&schema=10",
      "http://localhost:8787/api/dashboard/declarations/fixture-uuid?schema=10",
    ]);
  });

  it("rejects failed or malformed responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 503 })));
    await expect(fetchOverview()).rejects.toThrow("Dashboard data could not be loaded");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({}), { status: 200 })));
    await expect(fetchOverview()).rejects.toThrow("unexpected shape");
  });
});
