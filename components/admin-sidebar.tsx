"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import NextImage from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Layers,
  FileText,
  FolderTree,
  Megaphone,
  Calendar,
  Building2,
  Users,
  Landmark,
  Image,
  ImageIcon,
  Download,
  BarChart3,
  HelpCircle,
  Phone,
  Shield,
  Star,
  ShieldAlert,
  UserCheck,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Award,
} from "lucide-react";
import { logoutAction } from "@/lib/actions";
import type { Role } from "@/generated/prisma/enums";

interface NavItem {
  key: string;
  label: string;
}

function LogoutButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="side-link logout" disabled={pending}>
      <LogOut size={16} />
      <span>{pending ? "Sedang keluar…" : "Keluar Sistem"}</span>
    </button>
  );
}

const iconMap: Record<string, React.ElementType> = {
  dashboard: LayoutDashboard,
  layanan: Layers,
  berita: FileText,
  kategori: FolderTree,
  pengumuman: Megaphone,
  agenda: Calendar,
  profil: Building2,
  pimpinan: Users,
  kepala_dinas: Users,
  organisasi: Landmark,
  sertifikat: Award,
  banner: Image,
  galeri: ImageIcon,
  unduhan: Download,
  statistik: BarChart3,
  faq: HelpCircle,
  kontak: Phone,
  identitas: Shield,
  survei: Star,
  audit: ShieldAlert,
  pengguna: UserCheck,
};

export function AdminSidebar({ items, role }: { items: NavItem[]; role: Role }) {
  const path = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isEditor = role === "EDITOR";

  const cmsGroups = [
    {
      title: "LAYANAN & PUBLIKASI",
      keys: ["layanan", "berita", "kategori", "pengumuman", "agenda"],
    },
    {
      title: "KELEMBAGAAN & PIMPINAN",
      keys: ["profil", "pimpinan", "kepala_dinas", "organisasi", "sertifikat"],
    },
    {
      title: "MEDIA & INFORMASI PUBLIK",
      keys: ["banner", "galeri", "unduhan", "statistik", "faq", "kontak"],
    },
    {
      title: "EVALUASI & SISTEM",
      keys: ["survei", "identitas", "audit", "pengguna"],
    },
  ];
  const groups = isEditor ? [{ title: "DRAF KONTEN", keys: items.map(({ key }) => key) }] : cmsGroups;

  const isLinkActive = (href: string) => {
    if (href === "/admin") return path === "/admin";
    return path === href || path.startsWith(href + "/");
  };

  return (
    <aside className="sidebar">
      <div className="admin-brand-bar">
        <Link
          className="admin-brand"
          href="/admin"
          onClick={() => setMobileMenuOpen(false)}
        >
          <span className="admin-brand-crest">
            <NextImage
              unoptimized
              src="/images/logo-kota-serang.png"
              alt="Lambang Kota Serang"
              width={40}
              height={40}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </span>
          <div>
            <span>DISDUKCAPIL</span>
            <small>{isEditor ? "PANEL EDITOR" : "PANEL ADMIN"}</small>
          </div>
        </Link>

        <button
          type="button"
          className="admin-mobile-toggle"
          aria-label={mobileMenuOpen ? "Tutup menu admin" : "Buka menu admin"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((v) => !v)}
        >
          {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          <span>Menu</span>
        </button>
      </div>

      <div className={`sidebar-collapsible ${mobileMenuOpen ? "open" : ""}`}>
        <div className="sidebar-nav-scroll">
          <div className="side-caption">RINGKASAN</div>
          <Link
            className={`side-link ${isLinkActive("/admin") ? "active" : ""}`}
            href="/admin"
            onClick={() => setMobileMenuOpen(false)}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard Utama</span>
          </Link>

          {groups.map((group) => {
            const availableItems = items.filter((i) => group.keys.includes(i.key));
            if (!availableItems.length) return null;

            return (
              <div key={group.title} className="side-group">
                <div className="side-caption">{group.title}</div>
                {availableItems.map((item) => {
                  const Icon = iconMap[item.key] || FileText;
                  const href = `/admin/${item.key}`;
                  const active = isLinkActive(href);

                  return (
                    <Link
                      className={`side-link ${active ? "active" : ""}`}
                      key={item.key}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="sidebar-footer-actions">
          <Link
            className="side-link"
            href="/"
            target="_blank"
            onClick={() => setMobileMenuOpen(false)}
          >
            <ExternalLink size={16} />
            <span>Buka Portal Publik</span>
          </Link>

          <form action={logoutAction}>
            <LogoutButton />
          </form>
        </div>
      </div>
    </aside>
  );
}
