"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Pencil, Search, Trash2 } from "lucide-react";
import { removeAwardCertificate } from "@/lib/actions";
import type { AwardCertificateItem } from "@/lib/certificates";

const scopeLabels: Record<string, string> = {
  OPD: "Sertifikat OPD Kota Serang",
  WALI_KOTA: "Wali Kota Serang",
  WAKIL_WALI_KOTA: "Wakil Wali Kota Serang",
};

export function AdminCertificateTable({
  rows,
}: {
  rows: AwardCertificateItem[];
}) {
  const [scopeTab, setScopeTab] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      ALL: rows.length,
      OPD: 0,
      WALI_KOTA: 0,
      WAKIL_WALI_KOTA: 0,
    };
    for (const r of rows) {
      map[r.scope] = (map[r.scope] || 0) + 1;
    }
    return map;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (scopeTab !== "ALL" && r.scope !== scopeTab) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.issuer.toLowerCase().includes(q) ||
        String(r.year).includes(q)
      );
    });
  }, [rows, scopeTab, query]);

  const tabs = [
    { id: "ALL", label: "Semua Sertifikat", count: counts.ALL },
    { id: "OPD", label: "OPD Kota Serang", count: counts.OPD },
    { id: "WALI_KOTA", label: "Wali Kota", count: counts.WALI_KOTA },
    { id: "WAKIL_WALI_KOTA", label: "Wakil Wali Kota", count: counts.WAKIL_WALI_KOTA },
  ];

  return (
    <div className="tab-container">
      <div className="cms-table-toolbar">
        <div className="tab-bar" role="tablist" aria-label="Filter kategori sertifikat">
          {tabs.map((t) => {
            const active = scopeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`tab-button ${active ? "active" : ""}`}
                onClick={() => setScopeTab(t.id)}
              >
                <span>{t.label}</span>
                <span className="tab-badge">{t.count}</span>
              </button>
            );
          })}
        </div>

        <div className="svc-quick-filter">
          <Search size={16} aria-hidden="true" className="svc-filter-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama penghargaan, pemberi, atau tahun..."
            aria-label="Cari sertifikat penghargaan"
          />
        </div>
      </div>

      <div className="card table-scroll">
        <table>
          <thead>
            <tr>
              <th style={{ width: "74px" }}>Berkas</th>
              <th>Nama Penghargaan &amp; Pemberi</th>
              <th>Kategori</th>
              <th style={{ width: "90px" }}>Tahun</th>
              <th>Status</th>
              <th style={{ width: "86px" }}>Urutan</th>
              <th style={{ width: "175px" }}>Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const isPublished = r.status === "PUBLISHED";
              const isDraft = r.status === "DRAFT";
              return (
                <tr key={r.id}>
                  <td>
                    {r.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.image}
                        alt={r.title}
                        className="cms-row-thumb"
                        style={{ objectFit: "contain", background: "#f4f2ed" }}
                      />
                    ) : (
                      <span className="cms-row-thumb-empty">
                        <Award size={16} />
                      </span>
                    )}
                  </td>
                  <td>
                    <b className="cms-row-title">{r.title}</b>
                    <small>{r.issuer}</small>
                  </td>
                  <td>
                    <span className="cms-order-badge" style={{ width: "auto", paddingInline: "10px" }}>
                      {scopeLabels[r.scope] || r.scope}
                    </span>
                  </td>
                  <td>
                    <strong>{r.year}</strong>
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
                      {r.status}
                    </span>
                  </td>
                  <td>
                    <span className="cms-order-badge">{r.sortOrder}</span>
                  </td>
                  <td>
                    {confirmId === r.id ? (
                      <form
                        action={removeAwardCertificate}
                        className="cms-inline-confirm"
                        onSubmit={() => setConfirmId(null)}
                      >
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="cms-btn-danger-sm">
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          className="cms-btn-cancel-sm"
                          onClick={() => setConfirmId(null)}
                        >
                          Batal
                        </button>
                      </form>
                    ) : (
                      <div className="table-actions">
                        <Link
                          className="cms-action-edit"
                          href={`/admin/sertifikat?edit=${r.id}`}
                        >
                          <Pencil size={13} /> Edit
                        </Link>
                        <button
                          type="button"
                          className="danger-link"
                          onClick={() => setConfirmId(r.id)}
                        >
                          <Trash2 size={13} /> Hapus
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}

            {!filtered.length && (
              <tr>
                <td
                  colSpan={7}
                  style={{
                    textAlign: "center",
                    padding: "36px 20px",
                    color: "var(--text-secondary)",
                  }}
                >
                  {query
                    ? `Tidak ditemukan sertifikat dengan kata kunci "${query}".`
                    : "Belum ada dokumen sertifikat penghargaan asli yang diunggah. Pilih Tambah Sertifikat untuk mengunggah dokumen resmi."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
