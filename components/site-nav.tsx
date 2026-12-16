"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  Menu,
  X,
  Search,
  ChevronDown,
  Landmark,
  FileText,
  Users,
  Building2,
  Megaphone,
  Calendar,
  BarChart3,
  Download,
  HelpCircle,
  Compass,
  IdCard,
  Baby,
  Smartphone,
  MapPin,
  Clock,
  Star,
  Image as ImageIcon,
} from "lucide-react";

interface NavChild {
  label: string;
  href: string;
  icon: React.ElementType;
  description: string;
}

interface NavItem {
  label: string;
  href: string;
  alignRight?: boolean;
  children?: NavChild[];
}

const navItems: NavItem[] = [
  { label: "Beranda", href: "/" },
  {
    label: "Profil",
    href: "/profil",
    children: [
      {
        label: "Profil Dinas",
        href: "/profil",
        icon: Building2,
        description: "Sejarah, kedudukan, dan maklumat pelayanan",
      },
      {
        label: "Visi & Misi",
        href: "/profil#visi-misi",
        icon: Compass,
        description: "Arah kebijakan penyelenggaraan layanan",
      },
      {
        label: "Pimpinan Daerah & Dinas",
        href: "/pimpinan",
        icon: Users,
        description: "Wali Kota, Wakil Wali Kota, dan Kepala Dinas",
      },
      {
        label: "Struktur Organisasi",
        href: "/organisasi",
        icon: Landmark,
        description: "Susunan bidang dan unit pelaksana dinas",
      },
    ],
  },
  {
    label: "Pelayanan",
    href: "/layanan",
    children: [
      {
        label: "Katalog Semua Layanan",
        href: "/layanan",
        icon: FileText,
        description: "Daftar lengkap pelayanan administrasi kependudukan",
      },
      {
        label: "KTP Elektronik (KTP-el)",
        href: "/layanan/ktp-elektronik",
        icon: IdCard,
        description: "Perekaman baru, penggantian rusak/hilang, ubah data",
      },
      {
        label: "Kartu Keluarga & Pindah",
        href: "/layanan/kartu-keluarga",
        icon: Users,
        description: "Pembaruan KK dan surat keterangan pindah (SKPWNI)",
      },
      {
        label: "KIA & Akta Pencatatan Sipil",
        href: "/layanan/akta-kelahiran",
        icon: Baby,
        description: "Penerbitan KIA, Akta Kelahiran, dan Akta Kematian",
      },
      {
        label: "Identitas Digital (IKD)",
        href: "/layanan/identitas-kependudukan-digital",
        icon: Smartphone,
        description: "Ketentuan dan tahapan aktivasi KTP Digital",
      },
    ],
  },
  {
    label: "Informasi Publik",
    href: "/berita",
    alignRight: true,
    children: [
      {
        label: "Berita Terkini",
        href: "/berita",
        icon: FileText,
        description: "Publikasi kegiatan dan informasi kedinasan",
      },
      {
        label: "Pengumuman Resmi",
        href: "/pengumuman",
        icon: Megaphone,
        description: "Pemberitahuan resmi dan ketentuan pelayanan",
      },
      {
        label: "Agenda Kegiatan",
        href: "/agenda",
        icon: Calendar,
        description: "Jadwal pelayanan lapangan dan sosialisasi",
      },
      {
        label: "Statistik Kependudukan",
        href: "/statistik",
        icon: BarChart3,
        description: "Data cakupan dan indikator kependudukan daerah",
      },
      {
        label: "Dokumen & Formulir",
        href: "/unduhan",
        icon: Download,
        description: "Formulir F-1.01, F-1.02, F-2.01, dan dokumen SOP",
      },
      {
        label: "Tanya Jawab (FAQ)",
        href: "/faq",
        icon: HelpCircle,
        description: "Jawaban atas pertanyaan umum masyarakat",
      },
      {
        label: "Survei Kepuasan Masyarakat",
        href: "/survei",
        icon: Star,
        description: "Penilaian layanan resmi berbasis verifikasi email",
      },
    ],
  },
  { label: "Galeri", href: "/galeri" },
  { label: "Kontak", href: "/kontak" },
];

export function SiteNav({ name, logo }: { name: string; logo?: string }) {
  const path = usePathname();
  const [prevPath, setPrevPath] = useState(path);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<{
    label: string;
    byHover: boolean;
  } | null>(null);
  const [expandedMobile, setExpandedMobile] = useState<Record<string, boolean>>({
    Profil: false,
    Pelayanan: false,
    "Informasi Publik": false,
  });
  const navRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  if (prevPath !== path) {
    setPrevPath(path);
    setMobileOpen(false);
    setActiveDropdown(null);
  }

  useEffect(() => {
    if (!mobileOpen) {
      document.body.style.removeProperty("overflow");
      return;
    }
    const isMobile = window.matchMedia("(max-width: 1080px)").matches;
    if (isMobile) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.removeProperty("overflow");
    };
  }, [mobileOpen]);

  useEffect(() => {
    const mobileViewport = window.matchMedia("(max-width: 1080px)");

    function handleViewportChange() {
      setMobileOpen(false);
      setActiveDropdown(null);
    }

    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        const header = navRef.current;
        if (header?.contains(document.activeElement)) {
          if (mobileToggleRef.current?.getAttribute("aria-expanded") === "true") {
            mobileToggleRef.current.focus();
          } else {
            header.querySelector<HTMLButtonElement>(
              '.nav-dropdown-trigger-desktop[aria-expanded="true"]',
            )?.focus();
          }
        }
        setActiveDropdown(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    mobileViewport.addEventListener("change", handleViewportChange);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      mobileViewport.removeEventListener("change", handleViewportChange);
    };
  }, []);

  const handleLinkPick = () => {
    setMobileOpen(false);
    setActiveDropdown(null);
  };

  const toggleMobileSubmenu = (label: string) => {
    setExpandedMobile((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const isItemActive = (item: NavItem) => {
    if (item.href === "/") return path === "/";
    if (path === item.href || path.startsWith(item.href + "/")) return true;
    if (item.children) {
      return item.children.some((c) => {
        const cleanHref = c.href.split("#")[0];
        return (
          path === cleanHref ||
          (cleanHref !== "/" && path.startsWith(cleanHref + "/"))
        );
      });
    }
    return false;
  };

  const displayTitle =
    name && /dinas kependudukan/i.test(name)
      ? name
      : "Dinas Kependudukan dan Pencatatan Sipil";

  const logoSrc = logo || "/images/logo-kota-serang.png";

  return (
    <header className="site-header" ref={navRef}>
      {/* Official Civic Identity & Hours Bar (Zero Duplicate Navigation Links) */}
      <div className="topbar">
        <div className="wrap topbar-inner">
          <div className="topbar-info">
            <span>
              <strong>PEMERINTAH KOTA SERANG</strong>
            </span>
            <span className="topbar-sep" aria-hidden="true">|</span>
            <span className="topbar-sub">
              <MapPin size={12} aria-hidden="true" /> Provinsi Banten
            </span>
          </div>
          <div className="topbar-info topbar-right">
            <span className="topbar-sub">
              <Clock size={12} aria-hidden="true" /> Jam Operasional: Senin – Jumat (08:00 – 16:00 WIB)
            </span>
          </div>
        </div>
      </div>

      {/* Main Sticky Navbar */}
      <div className="wrap nav-row">
        <Link href="/" prefetch={true} className="brand" onClick={handleLinkPick}>
          <span className="brand-coat-wrap">
            <Image
              unoptimized
              src={logoSrc}
              alt="Lambang Pemerintah Kota Serang"
              width={44}
              height={44}
              className="brand-logo-img"
              priority
            />
          </span>
          <span className="brand-text">
            <b>{displayTitle}</b>
            <small>Pemerintah Kota Serang</small>
          </span>
        </Link>

        <button
          type="button"
          ref={mobileToggleRef}
          className="mobile-toggle"
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-controls="site-main-navigation"
          aria-expanded={mobileOpen}
          onClick={() => {
            setMobileOpen((open) => {
              const next = !open;
              if (next) {
                const matched = navItems.find(
                  (it) => it.children && isItemActive(it),
                );
                setExpandedMobile({
                  Profil: matched?.label === "Profil",
                  Pelayanan: matched?.label === "Pelayanan",
                  "Informasi Publik": matched?.label === "Informasi Publik",
                });
              }
              return next;
            });
          }}
        >
          {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>

        {/* Primary Navigation Tabs */}
        <nav
          id="site-main-navigation"
          aria-label="Navigasi utama"
          className={mobileOpen ? "nav-links open" : "nav-links"}
        >
          {navItems.map((item, idx) => {
            const active = isItemActive(item);

            if (item.children) {
              const isOpen = activeDropdown?.label === item.label;
              const isMobileExpanded = Boolean(expandedMobile[item.label]);
              const desktopPanelId = `site-desktop-sub-${idx}`;
              const mobilePanelId = `site-mobile-sub-${idx}`;
              const classes = [
                "nav-item",
                "has-dropdown",
                item.alignRight ? "align-right" : "",
                active ? "active" : "",
                isOpen ? "open" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <div
                  className={classes}
                  key={item.label}
                  onPointerEnter={(event) => {
                    if (!mobileOpen && event.pointerType === "mouse") {
                      setActiveDropdown((current) => current?.label === item.label
                        ? current
                        : { label: item.label, byHover: true });
                    }
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) {
                      setActiveDropdown((current) => current?.label === item.label ? null : current);
                    }
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setActiveDropdown((current) => current?.label === item.label ? null : current);
                    }
                  }}
                >
                  <button
                    type="button"
                    className="nav-link nav-dropdown-trigger-desktop"
                    aria-expanded={isOpen}
                    aria-controls={desktopPanelId}
                    onClick={() => {
                      setActiveDropdown((current) => current?.label === item.label && !current.byHover
                        ? null
                        : { label: item.label, byHover: false });
                    }}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      size={14}
                      aria-hidden="true"
                      className="nav-chevron-icon"
                    />
                  </button>
                  <button
                    type="button"
                    className="nav-link nav-dropdown-trigger-mobile"
                    aria-expanded={isMobileExpanded}
                    aria-controls={mobilePanelId}
                    onClick={() => toggleMobileSubmenu(item.label)}
                  >
                    <span>{item.label}</span>
                    <ChevronDown size={14} aria-hidden="true" className="nav-chevron-icon" />
                  </button>

                  {/* Bridged Desktop Dropdown */}
                  <div id={desktopPanelId} className="dropdown-bridge" inert={!isOpen}>
                    <div className="dropdown-menu">
                      {item.children.map((child) => {
                        const Icon = child.icon || ImageIcon;
                        const cleanHref = child.href.split("#")[0];
                        const isChildActive =
                          !child.href.includes("#") &&
                          (path === cleanHref ||
                            (cleanHref !== "/" &&
                              cleanHref !== "/layanan" &&
                              path.startsWith(cleanHref + "/")));
                        return (
                          <Link
                            key={child.href + child.label}
                            href={child.href}
                            prefetch={true}
                            className={`dropdown-link ${isChildActive ? "active" : ""}`}
                            onClick={handleLinkPick}
                          >
                            <span className="dropdown-icon-box" aria-hidden="true">
                              <Icon size={15} />
                            </span>
                            <div>
                              <div className="dropdown-label">{child.label}</div>
                              <small>{child.description}</small>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mobile Submenu Accordion */}
                  <div
                    id={mobilePanelId}
                    className={`mobile-accordion-content ${isMobileExpanded ? "open" : ""}`}
                    inert={!isMobileExpanded}
                  >
                    {item.children.map((child) => {
                      const ChildIcon = child.icon || ImageIcon;
                      const cleanHref = child.href.split("#")[0];
                      const isChildActive =
                        !child.href.includes("#") && path === cleanHref;
                      return (
                        <Link
                          key={child.href + child.label}
                          href={child.href}
                          prefetch={true}
                          className={`dropdown-link mobile-sublink ${isChildActive ? "active" : ""}`}
                          onClick={handleLinkPick}
                        >
                          <ChildIcon size={15} aria-hidden="true" className="mobile-sublink-icon" />
                          <span>{child.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return (
              <div className={`nav-item ${active ? "active" : ""}`} key={item.href}>
                <Link
                  prefetch={true}
                  className={`nav-link ${active ? "active" : ""}`}
                  href={item.href}
                  onClick={handleLinkPick}
                >
                  {item.label}
                </Link>
              </div>
            );
          })}

          {/* Global Portal Search Action */}
          <Link
            href="/pencarian"
            prefetch={true}
            className={`search-button ${path === "/pencarian" ? "active" : ""}`}
            aria-label="Pencarian portal informasi"
            onClick={handleLinkPick}
            title="Pencarian Portal"
          >
            <Search size={15} aria-hidden="true" />
            <span>Pencarian</span>
          </Link>
        </nav>
      </div>

      {mobileOpen && (
        <div
          className="mobile-nav-backdrop"
          aria-hidden="true"
          onClick={() => {
            setMobileOpen(false);
            mobileToggleRef.current?.focus();
          }}
        />
      )}
    </header>
  );
}
