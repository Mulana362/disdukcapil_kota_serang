import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Database,
  Info,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { syncSikondangStatsAction } from "@/lib/actions";
import type { DistrictStatItem, PopulationSummary } from "@/lib/data";
import type { SikondangPopulationDataset } from "@/lib/sikondang";

const numFmt = new Intl.NumberFormat("id-ID");

function formatSyncTimestamp(iso: string | null): string {
  if (!iso) return "Belum disinkronisasi";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "Belum disinkronisasi";
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(d)} WIB`;
}

export function AdminSikondangDashboard({
  districts,
  summary,
  sikondang,
  okCode,
  errorCode,
}: {
  districts: DistrictStatItem[];
  summary: PopulationSummary;
  sikondang: SikondangPopulationDataset;
  okCode?: string;
  errorCode?: string;
}) {
  const kelurahanEntries = Object.values(sikondang.kelurahanByKey);
  const totalKelurahan =
    kelurahanEntries.length || summary.totalSubdistricts || 67;
  const availableKelurahanCount = kelurahanEntries.filter(
    (k) => k.available,
  ).length;

  const isLive = sikondang.connected && !sikondang.fromCache;
  const isSnapshot = sikondang.connected && sikondang.fromCache;

  const connectionLabel = isLive
    ? "Terhubung ke API SIKONDANG"
    : isSnapshot
      ? "Snapshot Cadangan Aktif"
      : "Offline (Data Cadangan Lokal)";

  const connectionPillClass = isLive
    ? "status-published"
    : isSnapshot
      ? "status-draft"
      : "status-archived";

  const displayPeriod =
    sikondang.semester && sikondang.year
      ? `${sikondang.semester} ${sikondang.year}`
      : sikondang.periodLabel || "Periode belum tersedia";

  return (
    <>
      <div className="admin-page-header">
        <div>
          <div className="eyebrow">MANAJEMEN MODUL</div>
          <h1>Statistik Kependudukan</h1>
          <p>
            {districts.length} kecamatan dan {summary.totalSubdistricts}{" "}
            kelurahan terpantau otomatis dari API SIKONDANG (Read-Only).
          </p>
        </div>

        <form action={syncSikondangStatsAction}>
          <button type="submit" className="btn primary">
            <RefreshCw size={16} aria-hidden="true" /> Sinkronisasi Ulang
          </button>
        </form>
      </div>

      {okCode === "sync_live" && (
        <div className="cms-alert cms-alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            Sinkronisasi ulang berhasil. Data statistik kependudukan telah
            diperbarui dari server API SIKONDANG.
          </span>
        </div>
      )}

      {okCode === "sync_cache" && (
        <div className="cms-alert cms-alert-success" role="status">
          <Info size={18} aria-hidden="true" />
          <span>
            API SIKONDANG belum merespons langsung; data tetap disajikan dari
            snapshot cadangan terakhir yang terverifikasi.
          </span>
        </div>
      )}

      {errorCode === "sync_offline" && (
        <div className="cms-alert cms-alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>
            Server API SIKONDANG sedang tidak dapat dijangkau. Sistem tetap
            menggunakan data cadangan lokal yang tersimpan.
          </span>
        </div>
      )}

      <section className="card form-card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div>
            <span className="eyebrow">
              DATA HALAMAN STATISTIK &amp; KARTU KPI BERANDA
            </span>
            <h2>Statistik Kependudukan per Kecamatan &amp; Kelurahan</h2>
            <p style={{ fontSize: "0.86rem", marginTop: "3px" }}>
              Total otomatis saat ini:{" "}
              <strong>{numFmt.format(summary.totalPopulation)} Jiwa</strong>{" "}
              &bull;{" "}
              <strong>{numFmt.format(summary.totalFamilyHeads)} KK</strong>{" "}
              &bull; <strong>{summary.totalDistricts} Kecamatan</strong> &bull;{" "}
              <strong>{summary.totalSubdistricts} Kelurahan</strong> (
              {displayPeriod})
            </p>
          </div>

          <span className={`status-pill ${connectionPillClass}`}>
            {connectionLabel}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px 18px",
            marginTop: "14px",
            padding: "11px 14px",
            borderRadius: "var(--radius-md)",
            background: "var(--bg-main)",
            border: "1px solid var(--border-light)",
            fontSize: "0.81rem",
            color: "var(--text-secondary)",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <Database size={14} aria-hidden="true" />
            Sumber: <strong style={{ color: "var(--navy)" }}>{sikondang.sourceName}</strong>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <Clock size={14} aria-hidden="true" />
            Sinkronisasi Terakhir:{" "}
            <strong style={{ color: "var(--navy)" }}>
              {formatSyncTimestamp(sikondang.fetchedAt)}
            </strong>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <MapPin size={14} aria-hidden="true" />
            Cakupan Data Wilayah:{" "}
            <strong style={{ color: "var(--navy)" }}>
              {districts.length}/{districts.length} Kecamatan &bull;{" "}
              {availableKelurahanCount}/{totalKelurahan} Kelurahan
            </strong>
          </span>
        </div>

        <div className="table-scroll" style={{ marginTop: "14px" }}>
          <table>
            <thead>
              <tr>
                <th>Kecamatan &amp; Kode</th>
                <th>Laki-laki</th>
                <th>Perempuan</th>
                <th>Total Penduduk</th>
                <th>Kepala Keluarga</th>
                <th>Kelurahan</th>
                <th>Data Kelurahan API</th>
              </tr>
            </thead>
            <tbody>
              {districts.map((d) => {
                const kelInDist = kelurahanEntries.filter(
                  (k) => k.districtSlug === d.slug,
                );
                const availCount = kelInDist.filter((k) => k.available).length;
                const totalInDist =
                  kelInDist.length || d.subdistrictsList.length;
                const allComplete =
                  totalInDist > 0 && availCount === totalInDist;

                return (
                  <tr key={d.id}>
                    <td>
                      <b>Kecamatan {d.name}</b>
                      <small>Kode {d.code}</small>
                    </td>
                    <td>{numFmt.format(d.maleCount)}</td>
                    <td>{numFmt.format(d.femaleCount)}</td>
                    <td>
                      <strong>{numFmt.format(d.population)} jiwa</strong>
                    </td>
                    <td>{numFmt.format(d.familyHeads)} KK</td>
                    <td>{d.subdistrictsList.length} kelurahan</td>
                    <td>
                      <span
                        className={`status-pill ${
                          allComplete
                            ? "status-published"
                            : availCount > 0
                              ? "status-draft"
                              : "status-archived"
                        }`}
                      >
                        {availCount}/{totalInDist} tersedia
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
