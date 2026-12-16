"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Users,
  Landmark,
  FileText,
  Megaphone,
  Calendar,
  Image as ImageIcon,
  BarChart3,
  Download,
  HelpCircle,
} from "lucide-react";

export function ProfilTabs() {
  const path = usePathname();

  const tabs = [
    { label: "Profil Dinas", href: "/profil", icon: Building2 },
    {
      label: "Pimpinan Daerah & Dinas",
      href: "/pimpinan",
      matchPrefix: ["/pimpinan", "/kepala_dinas"],
      icon: Users,
    },
    { label: "Struktur Organisasi", href: "/organisasi", icon: Landmark },
  ];

  return (
    <nav className="subnav-tabs" aria-label="Navigasi Profil Instansi">
      {tabs.map((tab) => {
        const prefixes = tab.matchPrefix || [tab.href];
        const active = prefixes.some(
          (p) => path === p || path.startsWith(p + "/")
        );
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={true}
            aria-current={active ? "page" : undefined}
            className={`subnav-tab ${active ? "active" : ""}`}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function InformasiTabs() {
  const path = usePathname();

  const tabs = [
    { label: "Berita Terkini", href: "/berita", icon: FileText },
    { label: "Pengumuman Resmi", href: "/pengumuman", icon: Megaphone },
    { label: "Agenda Kegiatan", href: "/agenda", icon: Calendar },
    { label: "Galeri Infografis", href: "/galeri", icon: ImageIcon },
    { label: "Statistik Kependudukan", href: "/statistik", icon: BarChart3 },
    { label: "Dokumen & Formulir", href: "/unduhan", icon: Download },
    { label: "Tanya Jawab (FAQ)", href: "/faq", icon: HelpCircle },
  ];

  return (
    <nav className="subnav-tabs" aria-label="Navigasi Informasi Publik">
      {tabs.map((tab) => {
        const active = path === tab.href || path.startsWith(tab.href + "/");
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={true}
            aria-current={active ? "page" : undefined}
            className={`subnav-tab ${active ? "active" : ""}`}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function ServiceFilterTabs({
  categories,
  activeCategory,
  onSelect,
}: {
  categories: { id: string; label: string; count?: number }[];
  activeCategory: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="tab-bar" role="tablist" aria-label="Filter Layanan">
      {categories.map((cat) => {
        const active = activeCategory === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`tab-button ${active ? "active" : ""}`}
            onClick={() => onSelect(cat.id)}
          >
            <span>{cat.label}</span>
            {typeof cat.count === "number" && (
              <span className="tab-badge">{cat.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
