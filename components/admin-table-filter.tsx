"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Pencil, Trash2, Image as ImageIcon, Film } from "lucide-react";
import { removeContent } from "@/lib/actions";
import { canEditContent } from "@/lib/admin-access";
import { dateLabel, moduleUsesImage } from "@/lib/cms";
import type { Role } from "@/generated/prisma/enums";

interface RowData {
  id: number;
  title: string;
  slug?: string;
  subtitle?: string | null;
  body?: string | null;
  status?: string;
  image?: string | null;
  link?: string | null;
  value?: string | null;
  eventDate?: Date | null;
  sortOrder?: number;
  showOnHomepage?: boolean;
  bannerSchedule?: string;
  email?: string;
  role?: string;
  isActive?: boolean;
}

export function AdminTableFilter({
  rows,
  moduleName,
  role,
}: {
  rows: RowData[];
  moduleName: string;
  role: Role;
}) {
  const [activeTab, setActiveTab] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const canDelete = role !== "EDITOR" && moduleName !== "pengguna";

  const counts = useMemo(() => {
    let publishedCount = 0;
    let draftCount = 0;
    let archivedCount = 0;

    rows.forEach((r) => {
      const s = (r.status || "").toUpperCase();
      if (s === "PUBLISHED" || r.isActive === true || s === "AKTIF") publishedCount++;
      else if (s === "DRAFT") draftCount++;
      else if (s === "ARCHIVED" || r.isActive === false) archivedCount++;
    });

    return {
      all: rows.length,
      PUBLISHED: publishedCount,
      DRAFT: draftCount,
      ARCHIVED: archivedCount,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (activeTab !== "all") {
        const s = (r.status || "").toUpperCase();
        if (
          activeTab === "PUBLISHED" &&
          s !== "PUBLISHED" &&
          s !== "AKTIF" &&
          r.isActive !== true
        ) {
          return false;
        }
        if (activeTab === "DRAFT" && s !== "DRAFT") return false;
        if (
          activeTab === "ARCHIVED" &&
          s !== "ARCHIVED" &&
          r.isActive !== false
        ) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          (r.subtitle || "").toLowerCase().includes(q) ||
          (r.email || "").toLowerCase().includes(q) ||
          (r.slug || "").toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [rows, activeTab, searchQuery]);

  const tabs =
    moduleName === "kategori"
      ? [{ id: "all", label: "Semua Kategori", count: counts.all }]
      : [
          { id: "all", label: "Semua Data", count: counts.all },
          { id: "PUBLISHED", label: "Tayang (Published)", count: counts.PUBLISHED },
          { id: "DRAFT", label: "Draf", count: counts.DRAFT },
          { id: "ARCHIVED", label: "Arsip", count: counts.ARCHIVED },
        ];

  const showMediaCol = moduleUsesImage(moduleName);

  return (
    <div className="tab-container">
      {/* Filter Toolbar */}
      <div className="cms-table-toolbar">
        {role !== "EDITOR" && (
          <div className="tab-bar" role="tablist" aria-label="Filter status konten">
            {tabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`tab-button ${active ? "active" : ""}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  <span>{t.label}</span>
                  <span className="tab-badge">{t.count}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="svc-quick-filter">
          <Search size={16} aria-hidden="true" className="svc-filter-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, judul, atau slug..."
            aria-label="Cari data dalam tabel"
          />
        </div>
      </div>

      {/* Data Table Card */}
      <div className="card table-scroll">
        <table>
          <thead>
            <tr>
              {showMediaCol && <th style={{ width: "68px" }}>Foto</th>}
              <th>Judul / Entitas</th>
              <th>Status</th>
              <th style={{ width: "90px" }}>Urutan</th>
              <th style={{ width: "180px" }}>Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((r) => {
              const status =
                r.status || r.role || (r.isActive === false ? "NONAKTIF" : "AKTIF");
              const isPublished =
                status === "PUBLISHED" ||
                status === "AKTIF" ||
                status === "ADMIN";
              const isDraft = status === "DRAFT" || status === "EDITOR";

              return (
                <tr key={r.id}>
                  {showMediaCol && (
                    <td>
                      {r.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={r.image}
                          alt={r.title}
                          className="cms-row-thumb"
                        />
                      ) : r.link && /\.(mp4|webm)$/i.test(r.link) ? (
                        <span className="cms-row-thumb-empty" title="Video Dokumentasi">
                          <Film size={16} />
                        </span>
                      ) : (
                        <span className="cms-row-thumb-empty" title="Belum ada foto">
                          <ImageIcon size={16} />
                        </span>
                      )}
                    </td>
                  )}
                  <td>
                    <b className="cms-row-title">{r.title}</b>
                    <small>
                      {r.subtitle || r.email || (r.slug ? `/${r.slug}` : "")}
                      {r.eventDate ? ` • ${dateLabel(r.eventDate)}` : ""}
                      {r.value ? ` • ${r.value}` : ""}
                    </small>
                  </td>
                  <td>
                    <span
                      className={`status-pill ${
                        isPublished
                          ? "status-published"
                          : isDraft
                            ? "status-draft"
                            : "status-archived"
                      }`}
                    >
                      {status.replaceAll("_", " ")}
                    </span>
                    {r.bannerSchedule && <small>{r.bannerSchedule}</small>}
                  </td>
                  <td>
                    <span className="cms-order-badge">
                      {typeof r.sortOrder === "number" ? r.sortOrder : "—"}
                    </span>
                  </td>
                  <td>
                    {confirmDeleteId === r.id ? (
                      <form
                        action={removeContent.bind(null, moduleName)}
                        className="cms-inline-confirm"
                        onSubmit={() => setConfirmDeleteId(null)}
                      >
                        <input type="hidden" name="id" value={r.id} />
                        {r.slug && <input type="hidden" name="slug" value={r.slug} />}
                        <button type="submit" className="cms-btn-danger-sm">
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          className="cms-btn-cancel-sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Batal
                        </button>
                      </form>
                    ) : (
                      <div className="table-actions">
                        {canEditContent(role, r.status) ? (
                          <Link
                            className="cms-action-edit"
                            href={`/admin/${moduleName}?edit=${r.id}`}
                          >
                            <Pencil size={13} /> Edit
                          </Link>
                        ) : (
                          <span>—</span>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            className="danger-link"
                            onClick={() => setConfirmDeleteId(r.id)}
                          >
                            <Trash2 size={13} /> Hapus
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}

            {!filteredRows.length && (
              <tr>
                <td
                  colSpan={showMediaCol ? 5 : 4}
                  style={{
                    textAlign: "center",
                    padding: "36px 20px",
                    color: "var(--text-secondary)",
                  }}
                >
                  {searchQuery
                    ? `Tidak ditemukan data yang sesuai dengan pencarian "${searchQuery}".`
                    : role === "EDITOR"
                      ? "Belum ada draf. Pilih Buat Draf untuk menambahkan."
                      : "Belum ada data pada kategori ini. Pilih Tambah Data Baru untuk menambahkan."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
