import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const SIKONDANG_DOC_URL = "https://sikondang.serangkota.go.id/api/documentation";
export const SIKONDANG_DISDUKCAPIL_ENDPOINT =
  "https://sikondang.serangkota.go.id/api/dataOpd?opd_id=15";

interface SikondangRawRow {
  id: number;
  kode_sdsn?: string | null;
  konsep?: string | null;
  status?: string | null;
  definisi?: string | null;
  nama_klasifikasi?: string | null;
  nama_satuan?: string | null;
  tahun?: number | string | null;
  periode?: number | string | null;
  jumlah?: number | string | null;
}

interface SikondangApiEnvelope {
  opd_id?: string | number;
  tahun?: string | number | null;
  periode?: string | number | null;
  dataOpd?: SikondangRawRow[];
}

export interface KelurahanSikondangStat {
  key: string; // `${districtSlug}:${normalizedName}`
  name: string;
  apiLabel: string | null;
  districtName: string;
  districtCode: string;
  districtSlug: string;
  available: boolean;
  unavailableReason: string | null;
  familyHeads: number | null;
  population: number | null;
  maleCount: number | null;
  femaleCount: number | null;
  ektpCount: number | null;
  birthCertCount: number | null;
  kiaCount: number | null;
  duplicateApiValues?: { familyHeads: number; population: number | null }[];
}

export interface SikondangDistrictOverride {
  name: string;
  normalizedName: string;
  population: number;
  maleCount: number;
  femaleCount: number;
  familyHeads: number;
}

export interface SikondangPopulationDataset {
  connected: boolean;
  fromCache: boolean;
  sourceName: string;
  sourceEndpoint: string;
  docUrl: string;
  year: number | null;
  semester: string | null;
  periodLabel: string;
  fetchedAt: string | null;
  districtsByNormalizedName: Record<string, SikondangDistrictOverride>;
  kelurahanByKey: Record<string, KelurahanSikondangStat>;
}

const MEMORY_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6_000;

const gStore = globalThis as typeof globalThis & {
  __sikondangCache?: {
    data: SikondangPopulationDataset;
    expiresAt: number;
  };
};

function cacheFilePath() {
  return join(process.cwd(), "storage", "sikondang", "disdukcapil-opd15.json");
}

export function normalizeAreaKey(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/^(kelurahan|kel\.?|kecamatan|kec\.?)\s+/i, "")
    .replace(/[^a-z0-9]/g, "");
  if (cleaned === "kemanisan") return "kamanisan";
  return cleaned;
}

function parseNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return Math.round(val);
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return Math.round(parsed);
  }
  return null;
}

function formatSemester(periode: unknown): string | null {
  const p = String(periode ?? "").trim();
  if (p === "1") return "Semester I";
  if (p === "2") return "Semester II";
  return p ? `Periode ${p}` : null;
}

function selectSeries(rows: SikondangRawRow[], concepts: string[]): SikondangRawRow[] {
  for (const target of concepts) {
    const lower = target.toLowerCase();
    const matched = rows.filter((r) => (r.konsep || "").trim().toLowerCase() === lower);
    if (matched.length > 0) {
      return [...matched].sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    }
  }
  return [];
}

interface DistrictTemplate {
  code: string;
  name: string;
  slug: string;
  familyHeads: number;
  subdistrictsList: string[];
}

function partitionRowsByDistrict(
  series: SikondangRawRow[],
  districts: DistrictTemplate[],
): Map<string, SikondangRawRow[]> {
  const result = new Map<string, SikondangRawRow[]>();
  if (!series.length) return result;

  // SIKONDANG orders 67 kelurahan rows in 6 contiguous kecamatan blocks:
  // Taktakan (13), Cipocok Jaya (8), Curug (10), Walantaka (14), Kasemen (10), Serang (12).
  // Verify each contiguous block dynamically by matching >= 80% of member kelurahan names.
  const remaining = [...series];
  const orderedCandidates = [...districts];

  let cursor = 0;
  const assignedSlugs = new Set<string>();

  while (cursor < remaining.length && assignedSlugs.size < orderedCandidates.length) {
    let bestDistrict: DistrictTemplate | null = null;
    let bestScore = -1;

    for (const d of orderedCandidates) {
      if (assignedSlugs.has(d.slug)) continue;
      const len = d.subdistrictsList.length;
      if (cursor + len > remaining.length) continue;

      const slice = remaining.slice(cursor, cursor + len);
      const memberSet = new Set(d.subdistrictsList.map((k) => normalizeAreaKey(k)));
      let hits = 0;
      for (const row of slice) {
        if (memberSet.has(normalizeAreaKey(row.nama_klasifikasi || ""))) {
          hits++;
        }
      }
      const score = hits / len;
      if (score > bestScore) {
        bestScore = score;
        bestDistrict = d;
      }
    }

    if (bestDistrict && bestScore >= 0.75) {
      const len = bestDistrict.subdistrictsList.length;
      result.set(bestDistrict.slug, remaining.slice(cursor, cursor + len));
      assignedSlugs.add(bestDistrict.slug);
      cursor += len;
    } else {
      break;
    }
  }

  // Fallback if API ordering ever changes: group globally by unique normalized name
  if (assignedSlugs.size !== districts.length) {
    result.clear();
    for (const d of districts) {
      const memberSet = new Set(d.subdistrictsList.map((k) => normalizeAreaKey(k)));
      // Only include unambiguous names (exclude Sukawana unless partitioned)
      const dupAcrossDistricts = new Set(["sukawana"]);
      result.set(
        d.slug,
        series.filter((r) => {
          const norm = normalizeAreaKey(r.nama_klasifikasi || "");
          return memberSet.has(norm) && !dupAcrossDistricts.has(norm);
        }),
      );
    }
  }

  return result;
}

export function buildSikondangDatasetFromPayload(
  payload: SikondangApiEnvelope,
  districts: DistrictTemplate[],
  meta: { fromCache: boolean; fetchedAt: string },
): SikondangPopulationDataset {
  const rows = Array.isArray(payload.dataOpd)
    ? payload.dataOpd.filter((r) => (r.status || "Aktif") === "Aktif")
    : [];

  const kkKecSeries = selectSeries(rows, [
    "Kepala Keluarga memiliki Kartu Keluarga berdasarkan Kecamatan",
    "Jumlah Kepala Keluarga berdasarkan jenis kelamin Per Kecamatan",
  ]);
  const popKecSeries = selectSeries(rows, [
    "Jumlah Penduduk berdasarkan Kecamatan",
    "Jumlah Penduduk keseluruhan berdasarkan kecamatan",
  ]);
  const maleKecSeries = selectSeries(rows, [
    "Jumlah Penduduk Jenis Kelamin Laki-Laki berdasarkan Kecamatan",
  ]);
  const femaleKecSeries = selectSeries(rows, [
    "Jumlah Penduduk Jenis Kelamin Perempuan berdasarkan Kecamatan",
  ]);

  const sampleRow = kkKecSeries[0] || popKecSeries[0] || rows[0];
  const year =
    parseNumber(sampleRow?.tahun) ?? parseNumber(payload.tahun) ?? null;
  const semester =
    formatSemester(sampleRow?.periode) ?? formatSemester(payload.periode);
  const periodLabel = [semester, year ? String(year) : null]
    .filter(Boolean)
    .join(" ") || "Periode belum tersedia";

  const districtsByNormalizedName: Record<string, SikondangDistrictOverride> = {};
  const kecNames = new Map<string, string>();
  for (const r of [...popKecSeries, ...kkKecSeries]) {
    const raw = (r.nama_klasifikasi || "").trim();
    if (!raw) continue;
    kecNames.set(normalizeAreaKey(raw), raw.replace(/^kecamatan\s+/i, "").trim());
  }

  for (const [normKey, cleanName] of kecNames.entries()) {
    const findVal = (arr: SikondangRawRow[]) =>
      parseNumber(
        arr.find((r) => normalizeAreaKey(r.nama_klasifikasi || "") === normKey)?.jumlah,
      );
    const male = findVal(maleKecSeries) ?? 0;
    const female = findVal(femaleKecSeries) ?? 0;
    const pop = findVal(popKecSeries) ?? male + female;
    const kk = findVal(kkKecSeries) ?? 0;
    if (pop > 0 || kk > 0) {
      districtsByNormalizedName[normKey] = {
        name: cleanName,
        normalizedName: normKey,
        population: pop,
        maleCount: male,
        femaleCount: female,
        familyHeads: kk,
      };
    }
  }

  // Per-Kelurahan series
  const kkKelSeries = selectSeries(rows, [
    "Kepala Keluarga memiliki Kartu Keluarga berdasarkan Kelurahan",
    "Jumlah Kepala Keluarga berdasarkan jenis kelamin Per Kelurahan",
  ]);
  const popKelSeries = selectSeries(rows, [
    "Jumlah Penduduk berdasarkan Kelurahan",
    "Jumlah Penduduk keseluruhan berdasarkan kelurahan",
  ]);
  const maleKelSeries = selectSeries(rows, [
    "Jumlah Penduduk Jenis Kelamin Laki-Laki berdasarkan Kelurahan",
  ]);
  const femaleKelSeries = selectSeries(rows, [
    "Jumlah Penduduk Jenis Kelamin Perempuan berdasarkan Kelurahan",
  ]);
  const ektpKelSeries = selectSeries(rows, [
    "Penduduk memiliki e-KTP berdasarkan Kelurahan",
  ]);
  const birthCertKelSeries = selectSeries(rows, [
    "Penduduk memiliki Akte Kelahiran berdasarkan Kelurahan",
  ]);
  const kiaKelSeries = selectSeries(rows, [
    "Penduduk anak memiliki Kartu Identitas Anak berdasarkan Kelurahan",
  ]);

  const kkByDist = partitionRowsByDistrict(kkKelSeries, districts);
  const popByDist = partitionRowsByDistrict(popKelSeries, districts);
  const maleByDist = partitionRowsByDistrict(maleKelSeries, districts);
  const femaleByDist = partitionRowsByDistrict(femaleKelSeries, districts);
  const ektpByDist = partitionRowsByDistrict(ektpKelSeries, districts);
  const birthByDist = partitionRowsByDistrict(birthCertKelSeries, districts);
  const kiaByDist = partitionRowsByDistrict(kiaKelSeries, districts);

  const kelurahanByKey: Record<string, KelurahanSikondangStat> = {};

  for (const d of districts) {
    const dKkRows = kkByDist.get(d.slug) || [];
    const dPopRows = popByDist.get(d.slug) || [];
    const dMaleRows = maleByDist.get(d.slug) || [];
    const dFemaleRows = femaleByDist.get(d.slug) || [];
    const dEktpRows = ektpByDist.get(d.slug) || [];
    const dBirthRows = birthByDist.get(d.slug) || [];
    const dKiaRows = kiaByDist.get(d.slug) || [];

    const dupLabelsInDistrict = (() => {
      const counts = new Map<string, number>();
      for (const r of dKkRows) {
        const n = normalizeAreaKey(r.nama_klasifikasi || "");
        counts.set(n, (counts.get(n) || 0) + 1);
      }
      return [...counts.entries()]
        .filter(([, c]) => c > 1)
        .map(([n]) => d.subdistrictsList.find((s) => normalizeAreaKey(s) === n) || n);
    })();

    for (const kelName of d.subdistrictsList) {
      const normKel = normalizeAreaKey(kelName);
      const key = `${d.slug}:${normKel}`;

      const matchingKk = dKkRows.filter(
        (r) => normalizeAreaKey(r.nama_klasifikasi || "") === normKel,
      );
      const matchingPop = dPopRows.filter(
        (r) => normalizeAreaKey(r.nama_klasifikasi || "") === normKel,
      );

      if (matchingKk.length === 1) {
        const findSingle = (arr: SikondangRawRow[]) => {
          const hit = arr.filter(
            (r) => normalizeAreaKey(r.nama_klasifikasi || "") === normKel,
          );
          return hit.length === 1 ? parseNumber(hit[0].jumlah) : null;
        };

        kelurahanByKey[key] = {
          key,
          name: kelName,
          apiLabel: (matchingKk[0].nama_klasifikasi || "").trim() || null,
          districtName: d.name,
          districtCode: d.code,
          districtSlug: d.slug,
          available: true,
          unavailableReason: null,
          familyHeads: parseNumber(matchingKk[0].jumlah),
          population:
            matchingPop.length === 1 ? parseNumber(matchingPop[0].jumlah) : null,
          maleCount: findSingle(dMaleRows),
          femaleCount: findSingle(dFemaleRows),
          ektpCount: findSingle(dEktpRows),
          birthCertCount: findSingle(dBirthRows),
          kiaCount: findSingle(dKiaRows),
        };
      } else if (matchingKk.length > 1) {
        // Honest handling when SIKONDANG API returns duplicate labels (e.g. "Kel Pancur" twice)
        const duplicates = matchingKk.map((row, idx) => ({
          familyHeads: parseNumber(row.jumlah) ?? 0,
          population: parseNumber(matchingPop[idx]?.jumlah),
        }));
        kelurahanByKey[key] = {
          key,
          name: kelName,
          apiLabel: (matchingKk[0].nama_klasifikasi || "").trim() || null,
          districtName: d.name,
          districtCode: d.code,
          districtSlug: d.slug,
          available: false,
          unavailableReason: `Terdapat ${matchingKk.length} entri berlabel "${(matchingKk[0].nama_klasifikasi || "").trim()}" pada respons API SIKONDANG (${duplicates.map((x) => `${new Intl.NumberFormat("id-ID").format(x.familyHeads)} KK`).join(" dan ")}). Sistem tidak menampilkan angka perkiraan hingga label diperbarui pada sumber API.`,
          familyHeads: null,
          population: null,
          maleCount: null,
          femaleCount: null,
          ektpCount: null,
          birthCertCount: null,
          kiaCount: null,
          duplicateApiValues: duplicates,
        };
      } else {
        kelurahanByKey[key] = {
          key,
          name: kelName,
          apiLabel: null,
          districtName: d.name,
          districtCode: d.code,
          districtSlug: d.slug,
          available: false,
          unavailableReason: dupLabelsInDistrict.length
            ? `Label "Kelurahan ${kelName}" tidak ditemukan pada respons API SIKONDANG ${periodLabel}, sementara label "${dupLabelsInDistrict.join(", ")}" muncul lebih dari satu kali di Kecamatan ${d.name}. Respons API tidak menyertakan kode wilayah kelurahan sehingga data tidak dapat dipastikan dan tidak dipindahkan.`
            : `Rincian data Kelurahan ${kelName} belum tercantum secara terpisah pada respons API SIKONDANG ${periodLabel}.`,
          familyHeads: null,
          population: null,
          maleCount: null,
          femaleCount: null,
          ektpCount: null,
          birthCertCount: null,
          kiaCount: null,
        };
      }
    }
  }

  return {
    connected: rows.length > 0,
    fromCache: meta.fromCache,
    sourceName: "API SIKONDANG Pemerintah Kota Serang (Disdukcapil)",
    sourceEndpoint: buildSikondangUrl(),
    docUrl: SIKONDANG_DOC_URL,
    year,
    semester,
    periodLabel,
    fetchedAt: meta.fetchedAt,
    districtsByNormalizedName,
    kelurahanByKey,
  };
}

function buildSikondangUrl(): string {
  const url = new URL(SIKONDANG_DISDUKCAPIL_ENDPOINT);
  const envYear = process.env.SIKONDANG_TAHUN?.trim();
  const envPeriode = process.env.SIKONDANG_PERIODE?.trim();
  if (envYear && /^\d{4}$/.test(envYear)) url.searchParams.set("tahun", envYear);
  if (envPeriode && /^[12]$/.test(envPeriode)) url.searchParams.set("periode", envPeriode);
  return url.toString();
}

export function invalidateSikondangCache(): void {
  delete gStore.__sikondangCache;
}

export async function fetchSikondangPopulationDataset(
  districts: DistrictTemplate[],
  options?: { forceRefresh?: boolean },
): Promise<SikondangPopulationDataset> {
  const now = Date.now();
  if (
    !options?.forceRefresh &&
    gStore.__sikondangCache &&
    gStore.__sikondangCache.expiresAt > now
  ) {
    return gStore.__sikondangCache.data;
  }

  const endpoint = buildSikondangUrl();

  try {
    const res = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (res.ok) {
      const payload = (await res.json()) as SikondangApiEnvelope;
      if (Array.isArray(payload?.dataOpd) && payload.dataOpd.length > 0) {
        const fetchedAt = new Date().toISOString();
        const dataset = buildSikondangDatasetFromPayload(payload, districts, {
          fromCache: false,
          fetchedAt,
        });
        gStore.__sikondangCache = {
          data: dataset,
          expiresAt: now + MEMORY_TTL_MS,
        };
        // Persist snapshot on disk for resilience
        const file = cacheFilePath();
        await mkdir(join(process.cwd(), "storage", "sikondang"), {
          recursive: true,
        }).catch(() => undefined);
        await writeFile(
          file,
          JSON.stringify({ fetchedAt, payload }),
          "utf8",
        ).catch(() => undefined);
        return dataset;
      }
    }
  } catch {
    // Fall through to disk snapshot if SIKONDANG is temporarily unreachable
  }

  try {
    const cachedRaw = await readFile(cacheFilePath(), "utf8");
    const parsed = JSON.parse(cachedRaw) as {
      fetchedAt?: string;
      payload?: SikondangApiEnvelope;
    };
    if (parsed?.payload?.dataOpd?.length) {
      const dataset = buildSikondangDatasetFromPayload(
        parsed.payload,
        districts,
        {
          fromCache: true,
          fetchedAt: parsed.fetchedAt || new Date().toISOString(),
        },
      );
      gStore.__sikondangCache = {
        data: dataset,
        expiresAt: now + 60_000,
      };
      return dataset;
    }
  } catch {
    // No disk snapshot yet
  }

  const fallbackKelurahan: Record<string, KelurahanSikondangStat> = {};
  for (const d of districts) {
    for (const kelName of d.subdistrictsList) {
      const key = `${d.slug}:${normalizeAreaKey(kelName)}`;
      fallbackKelurahan[key] = {
        key,
        name: kelName,
        apiLabel: null,
        districtName: d.name,
        districtCode: d.code,
        districtSlug: d.slug,
        available: false,
        unavailableReason:
          "Layanan API SIKONDANG Kota Serang sedang tidak dapat dijangkau dari server saat ini. Sistem tidak menampilkan angka perkiraan per kelurahan.",
        familyHeads: null,
        population: null,
        maleCount: null,
        femaleCount: null,
        ektpCount: null,
        birthCertCount: null,
        kiaCount: null,
      };
    }
  }

  return {
    connected: false,
    fromCache: false,
    sourceName: "Basis Data Lokal Disdukcapil (API SIKONDANG belum terjangkau)",
    sourceEndpoint: endpoint,
    docUrl: SIKONDANG_DOC_URL,
    year: null,
    semester: null,
    periodLabel: "Periode belum tersedia",
    fetchedAt: null,
    districtsByNormalizedName: {},
    kelurahanByKey: fallbackKelurahan,
  };
}
