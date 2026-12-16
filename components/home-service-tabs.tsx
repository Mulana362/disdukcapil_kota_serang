"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { ServiceApplicationLink } from "@/components/service-application-link";

interface ServiceItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  duration?: string | null;
  cost?: string | null;
}

const shortServiceDescriptions: Record<string, string> = {
  "ktp-elektronik":
    "Perekaman baru, cetak penggantian KTP-el rusak atau hilang, dan pembaruan elemen data",
  "kartu-keluarga":
    "Penerbitan Kartu Keluarga baru, penambahan anggota keluarga, dan perubahan data",
  "kartu-identitas-anak":
    "Penerbitan identitas resmi bagi anak berusia 0 sampai kurang dari 17 tahun",
  "akta-kelahiran":
    "Pencatatan peristiwa kelahiran dan penerbitan Kutipan Akta Kelahiran resmi",
  "akta-kematian":
    "Pencatatan peristiwa kematian penduduk dan penerbitan Kutipan Akta Kematian",
  "pindah-datang-penduduk":
    "Pengurusan Surat Keterangan Pindah (SKPWNI) dan pendaftaran kedatangan warga",
  "identitas-kependudukan-digital":
    "Aktivasi KTP Digital dan dokumen kependudukan pada perangkat ponsel pintar",
  "akta-perkawinan":
    "Pencatatan perkawinan non-Islam, perceraian, pengakuan, dan pengesahan anak",
};

function ServiceIllustration({ slug }: { slug: string }) {
  const s = slug.toLowerCase();

  // 1. KTP Elektronik — Colorful Smart ID Card with Chip & Portrait
  if (s.includes("ktp") && !s.includes("digital")) {
    return (
      <svg
        viewBox="0 0 56 56"
        width="50"
        height="50"
        fill="none"
        aria-hidden="true"
        className="svc-illus-svg"
      >
        <rect x="5" y="11" width="46" height="34" rx="7" fill="#38BDF8" />
        <path
          d="M5 18C5 14.134 8.13401 11 12 11H44C47.866 11 51 14.134 51 18V20H5V18Z"
          fill="#0284C7"
        />
        <rect x="10" y="24" width="13" height="15" rx="3.5" fill="#E0F2FE" />
        <circle cx="16.5" cy="29" r="3.2" fill="#0369A1" />
        <path
          d="M12 37.5C12.7 34.9 14.4 33.8 16.5 33.8C18.6 33.8 20.3 34.9 21 37.5"
          fill="#0369A1"
        />
        <rect x="27" y="24.5" width="9" height="6.5" rx="1.8" fill="#FBBF24" />
        <path
          d="M31.5 24.5V31M27 27.8H36"
          stroke="#B45309"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <rect x="27" y="34" width="18" height="2.6" rx="1.3" fill="#FFFFFF" />
        <rect
          x="27"
          y="38.5"
          width="12"
          height="2.4"
          rx="1.2"
          fill="#BAE6FD"
        />
      </svg>
    );
  }

  // 2. Kartu Keluarga — Warm Family Harmony Trio + Shield Heart
  if (s.includes("keluarga") || s === "kk") {
    return (
      <svg
        viewBox="0 0 56 56"
        width="50"
        height="50"
        fill="none"
        aria-hidden="true"
        className="svc-illus-svg"
      >
        <circle cx="17" cy="21" r="5.2" fill="#FB923C" />
        <path
          d="M8.5 38.5C9.5 32.5 13 29.5 17 29.5C21 29.5 24.5 32.5 25.5 38.5"
          fill="#EA580C"
        />
        <circle cx="39" cy="21" r="5.2" fill="#38BDF8" />
        <path
          d="M30.5 38.5C31.5 32.5 35 29.5 39 29.5C43 29.5 46.5 32.5 47.5 38.5"
          fill="#0284C7"
        />
        <circle cx="28" cy="24.5" r="5.8" fill="#FBBF24" />
        <path
          d="M18 43C19.2 35.8 23.1 32.5 28 32.5C32.9 32.5 36.8 35.8 38 43"
          fill="#F59E0B"
        />
        <path
          d="M28 16.2C26.4 14.3 23.6 14.5 22.6 16.5C21.7 18.4 23.2 20.6 28 23.5C32.8 20.6 34.3 18.4 33.4 16.5C32.4 14.5 29.6 14.3 28 16.2Z"
          fill="#EF4444"
        />
      </svg>
    );
  }

  // 3. Kartu Identitas Anak (KIA) — Coral/Rose Child ID Card with Star Badge
  if (s.includes("anak") || s.includes("kia")) {
    return (
      <svg
        viewBox="0 0 56 56"
        width="50"
        height="50"
        fill="none"
        aria-hidden="true"
        className="svc-illus-svg"
      >
        <rect x="6" y="12" width="44" height="32" rx="8" fill="#FB7185" />
        <path
          d="M6 20C6 15.5817 9.58172 12 14 12H42C46.4183 12 50 15.5817 50 20H6Z"
          fill="#E11D48"
        />
        <circle cx="19" cy="30.5" r="6.8" fill="#FFE4E6" />
        <circle cx="17" cy="29.8" r="1.1" fill="#9F1239" />
        <circle cx="21" cy="29.8" r="1.1" fill="#9F1239" />
        <path
          d="M16.8 32.8C17.5 33.8 18.3 34.2 19 34.2C19.7 34.2 20.5 33.8 21.2 32.8"
          stroke="#9F1239"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <rect x="29" y="25.5" width="15" height="2.8" rx="1.4" fill="#FFFFFF" />
        <rect x="29" y="30.5" width="11" height="2.6" rx="1.3" fill="#FECDD3" />
        <circle cx="44" cy="15" r="6.5" fill="#FBBF24" />
        <path
          d="M44 10.8L45.2 13.4L48 13.8L46 15.7L46.5 18.5L44 17.1L41.5 18.5L42 15.7L40 13.8L42.8 13.4L44 10.8Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  // 4. Akta Kelahiran — Official Certificate Document with Gold Ribbon Seal
  if (s.includes("kelahiran")) {
    return (
      <svg
        viewBox="0 0 56 56"
        width="50"
        height="50"
        fill="none"
        aria-hidden="true"
        className="svc-illus-svg"
      >
        <rect x="11" y="6" width="34" height="42" rx="5" fill="#E0F2FE" />
        <rect
          x="14"
          y="9"
          width="28"
          height="36"
          rx="3.5"
          fill="#FFFFFF"
          stroke="#7DD3FC"
          strokeWidth="1.5"
        />
        <rect x="18" y="14" width="20" height="3" rx="1.5" fill="#0284C7" />
        <rect x="18" y="20" width="20" height="2.3" rx="1.15" fill="#94A3B8" />
        <rect x="18" y="24.5" width="15" height="2.3" rx="1.15" fill="#94A3B8" />
        <rect x="18" y="29" width="12" height="2.3" rx="1.15" fill="#CBD5E1" />
        <path d="M35 39L33 49L37 46.8L41 49L39 39H35Z" fill="#EF4444" />
        <circle cx="37" cy="36.5" r="6" fill="#F59E0B" />
        <circle cx="37" cy="36.5" r="3.5" fill="#FDE68A" />
      </svg>
    );
  }

  // 5. Akta Kematian — Dignified Civil Registry Ledger & Official Gold Emblem
  if (s.includes("kematian")) {
    return (
      <svg
        viewBox="0 0 56 56"
        width="50"
        height="50"
        fill="none"
        aria-hidden="true"
        className="svc-illus-svg"
      >
        <rect x="11" y="7" width="34" height="42" rx="5" fill="#475569" />
        <rect x="11" y="7" width="7" height="42" rx="3" fill="#334155" />
        <rect x="21" y="13" width="19" height="11" rx="2.5" fill="#F8FAFC" />
        <rect x="24" y="16" width="13" height="2.2" rx="1.1" fill="#64748B" />
        <rect x="24" y="19.8" width="9" height="2" rx="1" fill="#94A3B8" />
        <circle cx="30.5" cy="35" r="6" fill="#FBBF24" />
        <path
          d="M28.2 35L29.8 36.6L33.2 33.2"
          stroke="#78350F"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // 6. Pindah dan Datang (SKPWNI) — Civic Office Building + Red Location Pin (Kelurahan Style)
  if (s.includes("pindah") || s.includes("datang")) {
    return (
      <svg
        viewBox="0 0 56 56"
        width="50"
        height="50"
        fill="none"
        aria-hidden="true"
        className="svc-illus-svg"
      >
        <path d="M8 23L25 12L42 23H8Z" fill="#64748B" />
        <rect x="11" y="23" width="28" height="21" fill="#CBD5E1" />
        <rect x="14" y="26" width="4.5" height="14" rx="1" fill="#475569" />
        <rect x="22.8" y="26" width="4.5" height="14" rx="1" fill="#475569" />
        <rect x="31.5" y="26" width="4.5" height="14" rx="1" fill="#475569" />
        <rect x="8" y="42" width="34" height="4" rx="1.5" fill="#475569" />
        <rect x="24.2" y="6.5" width="1.6" height="6" fill="#475569" />
        <path d="M25.8 6.8H31.5V10.2H25.8V6.8Z" fill="#EF4444" />
        <path
          d="M42 19C37.9 19 34.6 22.3 34.6 26.4C34.6 31.9 42 39.5 42 39.5C42 39.5 49.4 31.9 49.4 26.4C49.4 22.3 46.1 19 42 19Z"
          fill="#EA580C"
        />
        <circle cx="42" cy="26.2" r="3" fill="#FFFFFF" />
      </svg>
    );
  }

  // 7. Identitas Kependudukan Digital (IKD) — Smartphone + Warm Champagne-Taupe Verified Card
  if (s.includes("digital") || s.includes("ikd")) {
    return (
      <svg
        viewBox="0 0 56 56"
        width="50"
        height="50"
        fill="none"
        aria-hidden="true"
        className="svc-illus-svg"
      >
        <rect x="12" y="6" width="24" height="44" rx="5" fill="#334155" />
        <rect x="14.5" y="10" width="19" height="35" rx="2.5" fill="#E2E8F0" />
        <rect x="21" y="7.6" width="6" height="1.4" rx="0.7" fill="#94A3B8" />
        <rect x="20" y="18" width="26" height="18" rx="3.5" fill="#A68B61" />
        <circle cx="26.5" cy="27" r="3.3" fill="#F5F1E8" />
        <rect x="32" y="23.5" width="10.5" height="2.4" rx="1.2" fill="#FFFFFF" />
        <rect x="32" y="28" width="7.5" height="2.2" rx="1.1" fill="#EDE6D8" />
      </svg>
    );
  }

  // 8. Layanan Administrasi Lainnya / Akta Perkawinan — Soft Pastel Civic Rosette
  return (
    <svg
      viewBox="0 0 56 56"
      width="50"
      height="50"
      fill="none"
      aria-hidden="true"
      className="svc-illus-svg"
    >
      <circle cx="28" cy="13" r="5" fill="#DFC79B" />
      <circle cx="28" cy="43" r="5" fill="#DFC79B" />
      <circle cx="13" cy="28" r="5" fill="#64748B" />
      <circle cx="43" cy="28" r="5" fill="#64748B" />
      <circle cx="17.4" cy="17.4" r="4.5" fill="#A68B61" />
      <circle cx="38.6" cy="17.4" r="4.5" fill="#94A3B8" />
      <circle cx="17.4" cy="38.6" r="4.5" fill="#94A3B8" />
      <circle cx="38.6" cy="38.6" r="4.5" fill="#A68B61" />
      <circle
        cx="28"
        cy="28"
        r="9"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="2"
      />
      <circle cx="28" cy="28" r="5" fill="#475569" />
    </svg>
  );
}

function matchesCategory(slug: string, catId: string): boolean {
  if (catId === "all") return true;
  if (catId === "identitas") {
    return (
      slug.includes("ktp") || slug.includes("anak") || slug.includes("kia")
    );
  }
  if (catId === "keluarga") {
    return slug.includes("keluarga") || slug.includes("pindah");
  }
  if (catId === "sipil") {
    return slug.includes("akta");
  }
  if (catId === "digital") {
    return slug.includes("digital") || slug.includes("ikd");
  }
  return true;
}

export function HomeServiceTabs({ services, showApplicationLink = true }: { services: ServiceItem[]; showApplicationLink?: boolean }) {
  const [activeTab, setActiveTab] = useState("all");
  const [filterText, setFilterText] = useState("");

  const categories = useMemo(
    () => [
      { id: "all", label: "Semua Layanan", count: services.length },
      {
        id: "identitas",
        label: "KTP & Identitas",
        count: services.filter((s) => matchesCategory(s.slug, "identitas")).length,
      },
      {
        id: "keluarga",
        label: "Kartu Keluarga & Pindah",
        count: services.filter((s) => matchesCategory(s.slug, "keluarga")).length,
      },
      {
        id: "sipil",
        label: "Pencatatan Sipil",
        count: services.filter((s) => matchesCategory(s.slug, "sipil")).length,
      },
      {
        id: "digital",
        label: "Layanan Digital (IKD)",
        count: services.filter((s) => matchesCategory(s.slug, "digital")).length,
      },
    ],
    [services]
  );

  const normalizedFilter = filterText.trim().toLowerCase();
  const visibleCount = useMemo(
    () =>
      services.filter((s) => {
        if (!matchesCategory(s.slug, activeTab)) return false;
        if (!normalizedFilter) return true;
        return (
          s.name.toLowerCase().includes(normalizedFilter) ||
          s.description.toLowerCase().includes(normalizedFilter)
        );
      }).length,
    [services, activeTab, normalizedFilter]
  );

  return (
    <div className="tab-container svc-radio-tabs">
      {/* Hidden Radio Inputs for Instant CSS + React Synchronization */}
      {categories.map((cat) => (
        <input
          key={cat.id}
          type="radio"
          name="svc-category-filter"
          id={`svc-tab-${cat.id}`}
          className="svc-radio-input"
          checked={activeTab === cat.id}
          onChange={() => setActiveTab(cat.id)}
        />
      ))}

      {/* Unified Category Tabs + Instant Live Service Filter */}
      <div className="svc-toolbar">
        <div className="tab-bar" role="tablist" aria-label="Kategori Layanan">
          {categories.map((cat) => {
            const active = activeTab === cat.id;
            return (
              <label
                key={cat.id}
                htmlFor={`svc-tab-${cat.id}`}
                role="tab"
                aria-selected={active}
                className={`tab-button ${active ? "active" : ""}`}
                onClick={() => setActiveTab(cat.id)}
              >
                <span>{cat.label}</span>
                <span className="tab-badge">{cat.count}</span>
              </label>
            );
          })}
        </div>

        <div className="svc-quick-filter">
          <Search size={16} aria-hidden="true" className="svc-filter-icon" />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            aria-label="Filter cepat jenis layanan"
            placeholder="Filter cepat layanan (mis. KTP, KK, Akta, IKD)..."
          />
          {filterText && (
            <button
              type="button"
              className="svc-filter-clear"
              aria-label="Bersihkan filter layanan"
              onClick={() => setFilterText("")}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        {showApplicationLink && <ServiceApplicationLink />}
      </div>

      {/* Clean Civic App-Icon Service Cards Grid */}
      <div className="service-grid" role="tabpanel">
        {services.map((s) => {
          const catMatch = matchesCategory(s.slug, activeTab);
          const textMatch =
            !normalizedFilter ||
            s.name.toLowerCase().includes(normalizedFilter) ||
            s.description.toLowerCase().includes(normalizedFilter);
          const isVisible = catMatch && textMatch;
          const summary = shortServiceDescriptions[s.slug] || s.description;

          return (
            <Link
              key={s.slug}
              href={`/layanan/${s.slug}`}
              prefetch={true}
              className={`service-card ${!textMatch ? "filtered-out" : ""}`}
              data-identitas={matchesCategory(s.slug, "identitas") ? "1" : "0"}
              data-keluarga={matchesCategory(s.slug, "keluarga") ? "1" : "0"}
              data-sipil={matchesCategory(s.slug, "sipil") ? "1" : "0"}
              data-digital={matchesCategory(s.slug, "digital") ? "1" : "0"}
              style={!isVisible ? { display: "none" } : undefined}
            >
              <span className="service-illus-wrap" aria-hidden="true">
                <ServiceIllustration slug={s.slug} />
              </span>
              <b className="service-card-title">{s.name}</b>
              <small className="service-card-desc">{summary}</small>
            </Link>
          );
        })}
      </div>

      {visibleCount === 0 && (
        <div className="empty">
          <p>
            Tidak ada jenis layanan yang cocok dengan kata kunci &ldquo;{filterText}&rdquo;.
          </p>
          <button
            type="button"
            className="btn outline sm"
            onClick={() => {
              setFilterText("");
              setActiveTab("all");
            }}
          >
            Tampilkan Semua Layanan
          </button>
        </div>
      )}
    </div>
  );
}
