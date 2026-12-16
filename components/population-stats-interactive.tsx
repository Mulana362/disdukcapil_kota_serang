"use client";

import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  UsersRound,
  House,
  MapPin,
  Building2,
  X,
  Search,
  ArrowLeft,
  ArrowUpRight,
  Database,
  Clock,
  ChevronRight,
  Info,
  CalendarDays,
  FileCheck2,
} from "lucide-react";
import type { StatTabKey } from "@/lib/cms";
import type { DistrictStatItem, PopulationSummary } from "@/lib/data";
import type {
  KelurahanSikondangStat,
  SikondangPopulationDataset,
} from "@/lib/sikondang";
import kelStyles from "./population-stats-kelurahan.module.css";

const numFmt = new Intl.NumberFormat("id-ID");
const pctFmt = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatInt(n: number): string {
  return numFmt.format(n);
}

function formatPct(part: number, whole: number): string {
  if (!whole) return "0,0%";
  return `${pctFmt.format((part / whole) * 100)}%`;
}

function normalizeKelLookupKey(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/^(kelurahan|kel\.?|kecamatan|kec\.?)\s+/i, "")
    .replace(/[^a-z0-9]/g, "");
  return cleaned === "kemanisan" ? "kamanisan" : cleaned;
}

function buildStatCards(summary: PopulationSummary) {
  return [
    {
      key: "penduduk" as StatTabKey,
      title: "Jumlah Penduduk",
      value: summary.hasData
        ? `${formatInt(summary.totalPopulation)} jiwa`
        : "Belum tersedia",
      hint: "Rincian Laki-laki & Perempuan",
      Icon: UsersRound,
    },
    {
      key: "kk" as StatTabKey,
      title: "Jumlah Kepala Keluarga",
      value: summary.hasData
        ? `${formatInt(summary.totalFamilyHeads)} KK`
        : "Belum tersedia",
      hint: "Sebaran KK Kecamatan & Kelurahan",
      Icon: House,
    },
    {
      key: "kecamatan" as StatTabKey,
      title: "Wilayah Kecamatan",
      value: summary.hasData
        ? `${formatInt(summary.totalDistricts)} kecamatan`
        : "Belum tersedia",
      hint: "Penduduk, KK & Kelurahan",
      Icon: MapPin,
    },
    {
      key: "kelurahan" as StatTabKey,
      title: "Wilayah Kelurahan",
      value: summary.hasData
        ? `${formatInt(summary.totalSubdistricts)} kelurahan`
        : "Belum tersedia",
      hint: "Statistik KK & Penduduk Kelurahan",
      Icon: Building2,
    },
  ];
}

/**
 * 4 Kartu KPI Kependudukan di Halaman Beranda (/)
 * Setiap kartu mengarahkan langsung ke Halaman Statistik (/statistik?tab=...)
 */
export function HomePopulationCards({
  summary,
}: {
  summary: PopulationSummary;
}) {
  const cards = buildStatCards(summary);

  return (
    <>
      <div className="wrap kpi-cards-grid">
        {cards.map(({ key, title, value, hint, Icon }, index) => (
          <Link
            key={key}
            href={`/statistik?tab=${key}#rincian-statistik`}
            prefetch={true}
            className="kpi-summary-card kpi-interactive-card"
          >
            <div className="kpi-summary-top">
              <span className="kpi-summary-name">{title}</span>
              <span className="kpi-summary-illus accent-icon" aria-hidden="true">
                <Icon size={30} strokeWidth={1.7} />
              </span>
            </div>

            <strong
              className="kpi-summary-title"
              style={
                index === 0
                  ? { fontSize: "clamp(1.25rem, 2.5vw, 1.9rem)" }
                  : undefined
              }
            >
              {value}
            </strong>

            <span className="kpi-card-cta" aria-hidden="true">
              <span>{hint}</span>
              <ArrowUpRight size={13} />
            </span>
          </Link>
        ))}
      </div>

      <p
        className="wrap"
        style={{
          marginTop: "0.65rem",
          fontSize: "0.8rem",
          color: "var(--text-secondary)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <span>
          Periode {summary.periodLabel} {"· Sumber: "}
          <a
            href="https://sikondang.serangkota.go.id/api/documentation"
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: "underline" }}
          >
            API Resmi SIKONDANG &amp; Disdukcapil Kota Serang
          </a>
        </span>
        <span
          style={{
            fontSize: "0.76rem",
            color: "var(--royal-bright)",
            fontWeight: 600,
          }}
        >
          Klik salah satu kartu untuk membuka rincian di Halaman Statistik
        </span>
      </p>
    </>
  );
}

/**
 * Tampilan Penuh Rincian Statistik Kependudukan di Halaman /statistik
 * Terintegrasi dengan API Resmi SIKONDANG Kota Serang (opd_id=15)
 */
export function StatistikPageExplorer({
  districts,
  summary,
  initialTab = "penduduk",
  sikondang,
}: {
  districts: DistrictStatItem[];
  summary: PopulationSummary;
  initialTab?: StatTabKey;
  sikondang?: SikondangPopulationDataset;
}) {
  const [prevInitialTab, setPrevInitialTab] = useState<StatTabKey>(initialTab);
  const [activeTab, setActiveTab] = useState<StatTabKey>(initialTab);
  const [kelurahanQuery, setKelurahanQuery] = useState("");
  const [selectedDistrictSlug, setSelectedDistrictSlug] = useState<string>("all");
  const [selectedKelKey, setSelectedKelKey] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedKelKey) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setSelectedKelKey(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedKelKey]);
  const [returnTab, setReturnTab] = useState<StatTabKey | null>(null);

  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
    setReturnTab(null);
    if (initialTab === "kelurahan") {
      setSelectedDistrictSlug("all");
    }
  }

  const selectTab = (key: StatTabKey) => {
    setActiveTab(key);
    setReturnTab(null);
    if (key === "kelurahan") {
      setSelectedDistrictSlug("all");
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", key);
      window.history.replaceState(null, "", url.toString());
    }
  };

  const inspectDistrictKelurahan = (slug: string, fromTab: StatTabKey) => {
    setSelectedDistrictSlug(slug);
    setKelurahanQuery("");
    setSelectedKelKey(null);
    setReturnTab(fromTab);
    setActiveTab("kelurahan");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "kelurahan");
      window.history.replaceState(null, "", url.toString());
    }
  };

  const cards = buildStatCards(summary);
  const displayYear = sikondang?.year ? String(sikondang.year) : "Tahun data belum tersedia";
  const displaySemester = sikondang?.semester || "Periode belum tersedia";
  const displaySource =
    sikondang?.sourceName ||
    "API SIKONDANG Pemerintah Kota Serang (Disdukcapil)";
  const displayDocUrl =
    sikondang?.docUrl || "https://sikondang.serangkota.go.id/api/documentation";

  const getKelStat = (
    districtSlug: string,
    kelName: string,
  ): KelurahanSikondangStat | undefined => {
    if (!sikondang?.kelurahanByKey) return undefined;
    const key = `${districtSlug}:${normalizeKelLookupKey(kelName)}`;
    return sikondang.kelurahanByKey[key];
  };

  const filteredKelurahanGroups = useMemo(() => {
    const q = kelurahanQuery.trim().toLowerCase();
    return districts
      .filter(
        (d) => selectedDistrictSlug === "all" || d.slug === selectedDistrictSlug,
      )
      .map((d) => {
        const districtMatches = d.name.toLowerCase().includes(q);
        const matchedSubs = q
          ? d.subdistrictsList.filter(
              (kel) => districtMatches || kel.toLowerCase().includes(q),
            )
          : d.subdistrictsList;
        return {
          district: d,
          items: matchedSubs,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [districts, kelurahanQuery, selectedDistrictSlug]);

  const matchedKelurahanCount = useMemo(
    () => filteredKelurahanGroups.reduce((sum, g) => sum + g.items.length, 0),
    [filteredKelurahanGroups],
  );

  const panelMeta: Record<
    StatTabKey,
    { eyebrow: string; title: string; subtitle: string }
  > = {
    penduduk: {
      eyebrow: "STATISTIK PENDUDUK KOTA SERANG • API SIKONDANG",
      title: `Rincian Jumlah Penduduk (${formatInt(summary.totalPopulation)} Jiwa)`,
      subtitle:
        "Sebaran penduduk laki-laki, perempuan, dan total jiwa berdasarkan kecamatan sesuai data resmi SIKONDANG.",
    },
    kk: {
      eyebrow: "STATISTIK KEPALA KELUARGA • API SIKONDANG",
      title: `Rincian Kepala Keluarga (${formatInt(summary.totalFamilyHeads)} KK)`,
      subtitle:
        "Sebaran kepemilikan Kartu Keluarga (KK) per kecamatan. Pilih kecamatan untuk melihat rincian KK per kelurahan.",
    },
    kecamatan: {
      eyebrow: "CAKUPAN WILAYAH KECAMATAN",
      title: `Daftar ${formatInt(summary.totalDistricts)} Kecamatan Kota Serang`,
      subtitle:
        "Rekapitulasi jumlah penduduk, kepala keluarga, dan jumlah kelurahan pada setiap kecamatan.",
    },
    kelurahan: {
      eyebrow: "STATISTIK KK & PENDUDUK PER KELURAHAN • API SIKONDANG",
      title: `Statistik ${formatInt(summary.totalSubdistricts)} Kelurahan Kota Serang`,
      subtitle:
        "Klik salah satu nama kelurahan untuk menampilkan jumlah Kepala Keluarga (KK), rincian persebaran, serta komposisi penduduk laki-laki dan perempuan.",
    },
  };

  return (
    <div
      id="rincian-statistik"
      className={`stat-explorer-wrap ${activeTab === "kelurahan" ? kelStyles.wideWrap : ""}`}
    >
      <section
        key={activeTab}
        className="card stat-page-panel"
        aria-labelledby="stat-panel-heading"
      >
        <div className="pop-modal-header">
          <div>
            <span className="pop-modal-eyebrow">
              {panelMeta[activeTab].eyebrow}
            </span>
            <h2 id="stat-panel-heading">{panelMeta[activeTab].title}</h2>
            <p>{panelMeta[activeTab].subtitle}</p>
          </div>

          <div className="stat-panel-head-actions">
            {activeTab === "kelurahan" && returnTab ? (
              <button
                type="button"
                className="btn outline sm"
                onClick={() => {
                  const dest = returnTab;
                  setReturnTab(null);
                  setSelectedDistrictSlug("all");
                  selectTab(dest);
                }}
              >
                <ArrowLeft size={14} aria-hidden="true" /> Kembali ke{" "}
                {returnTab === "kk" ? "Rincian KK Kecamatan" : "6 Kecamatan"}
              </button>
            ) : (
              <Link href="/" prefetch={true} className="btn outline sm">
                <ArrowLeft size={14} aria-hidden="true" /> Kembali ke Beranda
              </Link>
            )}
          </div>
        </div>

        {/* Navigasi Ringkas Antar-Kategori Rincian */}
        <div
          className="stat-inline-tabs"
          role="tablist"
          aria-label="Pilih rincian data kependudukan"
        >
          {cards.map(({ key, title, Icon }) => {
            const selected = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`pop-chip ${selected ? "active" : ""}`}
                onClick={() => selectTab(key)}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{title}</span>
              </button>
            );
          })}
        </div>

        <div className="stat-panel-body">
          {/* Strip Metadata Resmi SIKONDANG (Tahun, Periode Semester, Sumber Data) */}
          <div className={kelStyles.sourceBanner}>
            <div className={kelStyles.sourceBannerTags}>
              <span className={kelStyles.sourceTag}>
                <CalendarDays size={14} aria-hidden="true" />
                Tahun: <strong>{displayYear}</strong>
              </span>
              <span className={kelStyles.sourceTag}>
                <Clock size={14} aria-hidden="true" />
                Periode: <strong>{displaySemester}</strong>
              </span>
              <span className={kelStyles.sourceTag}>
                <Database size={14} aria-hidden="true" />
                Sumber: <strong>{displaySource}</strong>
              </span>
            </div>

            {activeTab === "kk" && (
              <button
                type="button"
                className="pop-drill-btn"
                onClick={() => inspectDistrictKelurahan("all", "kk")}
              >
                <span>Lihat KK Per Kelurahan ({summary.totalSubdistricts})</span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {!summary.hasData ? (
            <div className="pop-empty-state">
              <Info size={28} aria-hidden="true" />
              <strong>Data Rincian Kependudukan Belum Tersedia</strong>
              <p>
                Rincian statistik per kecamatan dan kelurahan belum tercatat pada
                sumber data atau sedang dalam proses pembaruan.
              </p>
            </div>
          ) : activeTab === "penduduk" ? (
            <>
              <div className="pop-summary-strip">
                <div className="pop-summary-pill">
                  <small>Total Penduduk</small>
                  <strong>{formatInt(summary.totalPopulation)} Jiwa</strong>
                </div>
                <div className="pop-summary-pill">
                  <small>Penduduk Laki-laki</small>
                  <strong>
                    {summary.totalMale > 0
                      ? `${formatInt(summary.totalMale)} Jiwa (${formatPct(summary.totalMale, summary.totalPopulation)})`
                      : "Belum dirinci"}
                  </strong>
                </div>
                <div className="pop-summary-pill">
                  <small>Penduduk Perempuan</small>
                  <strong>
                    {summary.totalFemale > 0
                      ? `${formatInt(summary.totalFemale)} Jiwa (${formatPct(summary.totalFemale, summary.totalPopulation)})`
                      : "Belum dirinci"}
                  </strong>
                </div>
              </div>

              <div className="pop-table-wrap">
                <table className="pop-data-table">
                  <thead>
                    <tr>
                      <th style={{ width: "48px" }}>No</th>
                      <th>Kecamatan</th>
                      <th className="num-col">Laki-laki</th>
                      <th className="num-col">Perempuan</th>
                      <th className="num-col">Total Penduduk</th>
                      <th style={{ width: "175px" }}>Proporsi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {districts.map((d, i) => {
                      const hasGender = d.maleCount > 0 || d.femaleCount > 0;
                      const pct = summary.totalPopulation
                        ? Math.round(
                            (d.population / summary.totalPopulation) * 1000,
                          ) / 10
                        : 0;
                      return (
                        <tr key={d.id}>
                          <td className="muted-col">{i + 1}</td>
                          <td>
                            <strong className="pop-district-name">
                              Kecamatan {d.name}
                            </strong>
                            <small className="pop-district-code">
                              Kode Wilayah: {d.code}
                            </small>
                          </td>
                          <td className="num-col">
                            {hasGender ? formatInt(d.maleCount) : "—"}
                          </td>
                          <td className="num-col">
                            {hasGender ? formatInt(d.femaleCount) : "—"}
                          </td>
                          <td className="num-col strong-num">
                            {formatInt(d.population)} jiwa
                          </td>
                          <td>
                            <div className="pop-bar-cell">
                              <div className="pop-bar-track">
                                <div
                                  className="pop-bar-fill"
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                              <span>
                                {formatPct(d.population, summary.totalPopulation)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2}>Total Kota Serang</td>
                      <td className="num-col">
                        {summary.totalMale > 0 ? formatInt(summary.totalMale) : "—"}
                      </td>
                      <td className="num-col">
                        {summary.totalFemale > 0
                          ? formatInt(summary.totalFemale)
                          : "—"}
                      </td>
                      <td className="num-col">
                        {formatInt(summary.totalPopulation)} jiwa
                      </td>
                      <td>100,0%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : activeTab === "kk" ? (
            <>
              <div className="pop-summary-strip">
                <div className="pop-summary-pill">
                  <small>Total Kepala Keluarga</small>
                  <strong>{formatInt(summary.totalFamilyHeads)} KK</strong>
                </div>
                <div className="pop-summary-pill">
                  <small>Cakupan Wilayah</small>
                  <strong>
                    {formatInt(summary.totalDistricts)} Kecamatan &bull;{" "}
                    {formatInt(summary.totalSubdistricts)} Kelurahan
                  </strong>
                </div>
                <div className="pop-summary-pill">
                  <small>Rata-rata Anggota / KK</small>
                  <strong>
                    {summary.totalFamilyHeads > 0
                      ? `${pctFmt.format(summary.totalPopulation / summary.totalFamilyHeads)} Jiwa`
                      : "—"}
                  </strong>
                </div>
              </div>

              <div className="pop-table-wrap">
                <table className="pop-data-table">
                  <thead>
                    <tr>
                      <th style={{ width: "48px" }}>No</th>
                      <th>Nama Kecamatan</th>
                      <th className="num-col">Jumlah Kepala Keluarga (KK)</th>
                      <th style={{ width: "180px" }}>Persentase Sebaran</th>
                      <th style={{ width: "170px" }}>Rincian Kelurahan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {districts.map((d, i) => {
                      const pct = summary.totalFamilyHeads
                        ? Math.round(
                            (d.familyHeads / summary.totalFamilyHeads) * 1000,
                          ) / 10
                        : 0;
                      return (
                        <tr key={d.id}>
                          <td className="muted-col">{i + 1}</td>
                          <td>
                            <strong className="pop-district-name">
                              Kecamatan {d.name}
                            </strong>
                            <small className="pop-district-code">
                              Kode Wilayah: {d.code}
                            </small>
                          </td>
                          <td className="num-col strong-num">
                            {formatInt(d.familyHeads)} KK
                          </td>
                          <td>
                            <div className="pop-bar-cell">
                              <div className="pop-bar-track">
                                <div
                                  className="pop-bar-fill"
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                              <span>
                                {formatPct(
                                  d.familyHeads,
                                  summary.totalFamilyHeads,
                                )}
                              </span>
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="pop-drill-btn"
                              onClick={() =>
                                inspectDistrictKelurahan(d.slug, "kk")
                              }
                            >
                              <span>
                                KK {d.subdistrictsList.length} Kelurahan
                              </span>
                              <ChevronRight size={14} aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2}>Total Kota Serang</td>
                      <td className="num-col">
                        {formatInt(summary.totalFamilyHeads)} KK
                      </td>
                      <td>100,0%</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : activeTab === "kecamatan" ? (
            <div className="pop-table-wrap">
              <table className="pop-data-table">
                <thead>
                  <tr>
                    <th style={{ width: "48px" }}>No</th>
                    <th>Kecamatan</th>
                    <th className="num-col">Jumlah Penduduk</th>
                    <th className="num-col">Kepala Keluarga</th>
                    <th className="num-col">Jumlah Kelurahan</th>
                    <th style={{ width: "160px" }}>Daftar Kelurahan</th>
                  </tr>
                </thead>
                <tbody>
                  {districts.map((d, i) => (
                    <tr key={d.id}>
                      <td className="muted-col">{i + 1}</td>
                      <td>
                        <strong className="pop-district-name">
                          Kecamatan {d.name}
                        </strong>
                        <small className="pop-district-code">
                          Kode Kemendagri: {d.code}
                        </small>
                      </td>
                      <td className="num-col strong-num">
                        {formatInt(d.population)} jiwa
                      </td>
                      <td className="num-col">
                        {formatInt(d.familyHeads)} KK
                      </td>
                      <td className="num-col">
                        <span className="pop-count-badge">
                          {formatInt(d.subdistrictsList.length)} kelurahan
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="pop-drill-btn"
                          onClick={() =>
                            inspectDistrictKelurahan(d.slug, "kecamatan")
                          }
                        >
                          <span>Lihat Kelurahan</span>
                          <ChevronRight size={14} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>
                      Total Kota Serang ({districts.length} Kecamatan)
                    </td>
                    <td className="num-col">
                      {formatInt(summary.totalPopulation)} jiwa
                    </td>
                    <td className="num-col">
                      {formatInt(summary.totalFamilyHeads)} KK
                    </td>
                    <td className="num-col">
                      {formatInt(summary.totalSubdistricts)} kelurahan
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <>
              <div className="pop-kelurahan-toolbar">
                <div className="pop-search-box">
                  <Search
                    size={16}
                    aria-hidden="true"
                    className="pop-search-icon"
                  />
                  <input
                    type="search"
                    value={kelurahanQuery}
                    onChange={(e) => setKelurahanQuery(e.target.value)}
                    placeholder="Cari nama kelurahan atau kecamatan..."
                    aria-label="Cari nama kelurahan"
                  />
                  {kelurahanQuery && (
                    <button
                      type="button"
                      className="pop-search-clear"
                      onClick={() => setKelurahanQuery("")}
                      aria-label="Bersihkan pencarian"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div
                  className="pop-district-Chips"
                  role="group"
                  aria-label="Filter kecamatan"
                >
                  <button
                    type="button"
                    className={`pop-chip ${
                      selectedDistrictSlug === "all" ? "active" : ""
                    }`}
                    onClick={() => setSelectedDistrictSlug("all")}
                  >
                    Semua ({summary.totalSubdistricts})
                  </button>
                  {districts.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={`pop-chip ${
                        selectedDistrictSlug === d.slug ? "active" : ""
                      }`}
                      onClick={() => setSelectedDistrictSlug(d.slug)}
                    >
                      {d.name} ({d.subdistrictsList.length})
                    </button>
                  ))}
                </div>
              </div>

              <p className="pop-kelurahan-count-info" aria-live="polite">
                Menampilkan <strong>{matchedKelurahanCount}</strong> dari{" "}
                <strong>{summary.totalSubdistricts}</strong> kelurahan resmi Kota
                Serang. <strong>Klik nama kelurahan</strong> untuk membuka rincian
                Kepala Keluarga (KK) dan persebarannya dari API SIKONDANG.
              </p>

              {filteredKelurahanGroups.length > 0 ? (
                <div className="pop-kelurahan-groups">
                  {filteredKelurahanGroups.map(({ district, items }) => (
                    <section
                      key={district.id}
                      className="pop-kelurahan-group-card"
                      aria-label={`Kelurahan di Kecamatan ${district.name}`}
                    >
                      <div className="pop-kelurahan-group-head">
                        <div>
                          <strong>Kecamatan {district.name}</strong>
                          <small>
                            Kode Wilayah {district.code} &bull; Total Kecamatan:{" "}
                            {formatInt(district.familyHeads)} KK
                          </small>
                        </div>
                        <span className="pop-count-badge">
                          {items.length} Kelurahan
                        </span>
                      </div>

                      <ol
                        className={`pop-kelurahan-list ${kelStyles.kelGrid}`}
                      >
                        {items.map((kelName, idx) => {
                          const rowKey = `${district.slug}:${normalizeKelLookupKey(kelName)}`;
                          const kelStat = getKelStat(district.slug, kelName);
                          const isOpen = selectedKelKey === rowKey;
                          const hasKk =
                            kelStat?.available &&
                            typeof kelStat.familyHeads === "number";

                          const distPctNum =
                            hasKk && district.familyHeads > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    ((kelStat.familyHeads || 0) /
                                      district.familyHeads) *
                                      1000,
                                  ) / 10,
                                )
                              : 0;
                          const cityPctNum =
                            hasKk && summary.totalFamilyHeads > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    ((kelStat.familyHeads || 0) /
                                      summary.totalFamilyHeads) *
                                      1000,
                                  ) / 10,
                                )
                              : 0;

                          return (
                            <li
                              key={`${district.code}-${kelName}`}
                              className={kelStyles.kelItemWrap}
                            >
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                className={`${kelStyles.kelBtn} ${
                                  isOpen ? kelStyles.kelBtnActive : ""
                                }`}
                                onClick={() =>
                                  setSelectedKelKey((prev) =>
                                    prev === rowKey ? null : rowKey,
                                  )
                                }
                              >
                                <span className={kelStyles.kelBtnLeft}>
                                  <span className="pop-kel-idx">
                                    {String(idx + 1).padStart(2, "0")}
                                  </span>
                                  <span className="pop-kel-name">
                                    Kelurahan {kelName}
                                  </span>
                                </span>

                                <span className={kelStyles.kelBtnRight}>
                                  {hasKk ? (
                                    <span className={kelStyles.kkBadge}>
                                      {formatInt(kelStat.familyHeads!)} KK
                                    </span>
                                  ) : (
                                    <span className={kelStyles.kkBadgeMuted}>
                                      Cek Status Data
                                    </span>
                                  )}
                                  <ChevronRight
                                    size={15}
                                    aria-hidden="true"
                                    className={`${kelStyles.chevron} ${
                                      isOpen ? kelStyles.chevronOpen : ""
                                    }`}
                                  />
                                </span>
                              </button>

                              {isOpen && createPortal(
                                <div
                                  className={kelStyles.modalOverlay}
                                  onClick={() => setSelectedKelKey(null)}
                                >
                                <div
                                  className={kelStyles.detailDrawer}
                                  onClick={(ev) => ev.stopPropagation()}
                                  role="dialog"
                                  aria-modal="true"
                                  aria-label={`Rincian statistik Kelurahan ${kelName}`}
                                >
                                  <div className={kelStyles.drawerHead}>
                                    <div>
                                      <span className={kelStyles.drawerEyebrow}>
                                        RINCIAN KELURAHAN • KECAMATAN{" "}
                                        {district.name.toUpperCase()} ({district.code})
                                      </span>
                                      <h4>Kelurahan {kelName}</h4>
                                    </div>
                                    <button
                                      type="button"
                                      className={kelStyles.closeBtn}
                                      onClick={() => setSelectedKelKey(null)}
                                    >
                                      <X size={13} aria-hidden="true" /> Tutup
                                    </button>
                                  </div>

                                  {hasKk && kelStat ? (
                                    <>
                                      <div className={kelStyles.metricsGrid}>
                                        <div
                                          className={`${kelStyles.metricBox} ${kelStyles.metricHighlight}`}
                                        >
                                          <small>Jumlah Kepala Keluarga (KK)</small>
                                          <strong>
                                            {formatInt(kelStat.familyHeads!)} KK
                                          </strong>
                                        </div>

                                        <div className={kelStyles.metricBox}>
                                          <small>Jumlah Penduduk Total</small>
                                          <strong>
                                            {kelStat.population !== null
                                              ? `${formatInt(kelStat.population)} Jiwa`
                                              : "Tidak tersedia pada dataset"}
                                          </strong>
                                        </div>

                                        <div className={kelStyles.metricBox}>
                                          <small>Penduduk Laki-laki</small>
                                          <strong>
                                            {kelStat.maleCount !== null
                                              ? `${formatInt(kelStat.maleCount)} Jiwa${
                                                  kelStat.population
                                                    ? ` (${formatPct(kelStat.maleCount, kelStat.population)})`
                                                    : ""
                                                }`
                                              : "Tidak tersedia pada dataset"}
                                          </strong>
                                        </div>

                                        <div className={kelStyles.metricBox}>
                                          <small>Penduduk Perempuan</small>
                                          <strong>
                                            {kelStat.femaleCount !== null
                                              ? `${formatInt(kelStat.femaleCount)} Jiwa${
                                                  kelStat.population
                                                    ? ` (${formatPct(kelStat.femaleCount, kelStat.population)})`
                                                    : ""
                                                }`
                                              : "Tidak tersedia pada dataset"}
                                          </strong>
                                        </div>
                                      </div>

                                      <div className={kelStyles.distributionBlock}>
                                        <div className={kelStyles.distRow}>
                                          <div className={kelStyles.distLabelRow}>
                                            <span>
                                              Persebaran KK di Kecamatan {district.name}
                                            </span>
                                            <strong>
                                              {formatPct(
                                                kelStat.familyHeads!,
                                                district.familyHeads,
                                              )}{" "}
                                              dari {formatInt(district.familyHeads)} KK
                                            </strong>
                                          </div>
                                          <div className="pop-bar-track">
                                            <div
                                              className="pop-bar-fill"
                                              style={{ width: `${distPctNum}%` }}
                                            />
                                          </div>
                                        </div>

                                        <div className={kelStyles.distRow}>
                                          <div className={kelStyles.distLabelRow}>
                                            <span>
                                              Persebaran KK terhadap Kota Serang
                                            </span>
                                            <strong>
                                              {formatPct(
                                                kelStat.familyHeads!,
                                                summary.totalFamilyHeads,
                                              )}{" "}
                                              dari {formatInt(summary.totalFamilyHeads)} KK
                                            </strong>
                                          </div>
                                          <div className="pop-bar-track">
                                            <div
                                              className="pop-bar-fill"
                                              style={{ width: `${cityPctNum}%` }}
                                            />
                                          </div>
                                        </div>

                                        {(kelStat.ektpCount !== null ||
                                          kelStat.birthCertCount !== null ||
                                          kelStat.kiaCount !== null) && (
                                          <div className={kelStyles.docChips}>
                                            {kelStat.population &&
                                              kelStat.familyHeads && (
                                                <span className={kelStyles.docChip}>
                                                  Rata-rata Anggota:{" "}
                                                  <strong>
                                                    {pctFmt.format(
                                                      kelStat.population /
                                                        kelStat.familyHeads,
                                                    )}{" "}
                                                    Jiwa/KK
                                                  </strong>
                                                </span>
                                              )}
                                            {kelStat.ektpCount !== null && (
                                              <span className={kelStyles.docChip}>
                                                <FileCheck2
                                                  size={12}
                                                  aria-hidden="true"
                                                />
                                                Memiliki KTP-el:{" "}
                                                <strong>
                                                  {formatInt(kelStat.ektpCount)}
                                                </strong>
                                              </span>
                                            )}
                                            {kelStat.birthCertCount !== null && (
                                              <span className={kelStyles.docChip}>
                                                <FileCheck2
                                                  size={12}
                                                  aria-hidden="true"
                                                />
                                                Memiliki Akta Lahir:{" "}
                                                <strong>
                                                  {formatInt(kelStat.birthCertCount)}
                                                </strong>
                                              </span>
                                            )}
                                            {kelStat.kiaCount !== null && (
                                              <span className={kelStyles.docChip}>
                                                <FileCheck2
                                                  size={12}
                                                  aria-hidden="true"
                                                />
                                                Memiliki KIA:{" "}
                                                <strong>
                                                  {formatInt(kelStat.kiaCount)}
                                                </strong>
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </>
                                  ) : (
                                    <div className={kelStyles.unavailableBox}>
                                      <Info size={18} aria-hidden="true" />
                                      <div>
                                        <strong style={{ display: "block", color: "var(--text-main)", marginBottom: "2px" }}>
                                          Data Spesifik Kelurahan Belum Tersedia
                                        </strong>
                                        <span>
                                          {kelStat?.unavailableReason ||
                                            `Data rincian Kepala Keluarga untuk Kelurahan ${kelName} belum tersedia pada respons API SIKONDANG periode ini.`}
                                        </span>
                                      </div>
                                    </div>
                                  )}

                                  <div className={kelStyles.drawerMetaFoot}>
                                    <span>Tahun: <strong>{displayYear}</strong></span>
                                    <span>Periode: <strong>{displaySemester}</strong></span>
                                    <span>Sumber: <strong>{displaySource}</strong></span>
                                  </div>
                                </div>
                                </div>,
                                document.body,
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="pop-empty-state">
                  <Search size={24} aria-hidden="true" />
                  <strong>Kelurahan Tidak Ditemukan</strong>
                  <p>
                    Tidak ditemukan nama kelurahan yang sesuai dengan kata kunci{" "}
                    <strong>&ldquo;{kelurahanQuery}&rdquo;</strong>.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="pop-modal-footer">
          <div className="pop-source-meta">
            <span>
              <Database size={13} aria-hidden="true" /> Sumber Data:{" "}
              <strong>{displaySource}</strong>
            </span>
            <span>
              <Clock size={13} aria-hidden="true" /> Tahun &amp; Periode:{" "}
              <strong>
                {displaySemester} ({displayYear})
              </strong>
            </span>
          </div>

          <a
            href={displayDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
            style={{ fontSize: "0.82rem" }}
          >
            Dokumentasi API SIKONDANG <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
