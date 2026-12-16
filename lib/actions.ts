"use server";
import { redirect, RedirectType } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID, timingSafeEqual } from "node:crypto";
import type { Role } from "@/generated/prisma/enums";
import { prisma } from "./prisma";
import {
  requireUser,
  hashPassword,
  verifyPassword,
  hashToken,
  createSession,
  endSession,
} from "./auth";
import { isModule, slugify, safeLink, moduleUsesImage } from "./cms";
import { canAccessAdminModule, canEditContent } from "./admin-access";
import { uploadImage, uploadPdf, uploadVideo } from "./upload";
import { districtStats, invalidateDataCache } from "./data";
import {
  fetchSikondangPopulationDataset,
  invalidateSikondangCache,
} from "./sikondang";
import {
  ensureAwardCertificatesTable,
  isCertificateScope,
} from "./certificates";
import { bannerCategories, isBannerCategory, parseBannerDate } from "./banner-schedule";

const text = (f: FormData, k: string, max = 255) =>
  String(f.get(k) || "")
    .trim()
    .slice(0, max);

const num = (f: FormData, k: string) => {
  const n = Number(f.get(k) || 0);
  return Number.isSafeInteger(n) && n >= 0 && n <= 2147483647 ? n : 0;
};

const parseStatus = (
  f: FormData,
  fallback: "DRAFT" | "PUBLISHED" | "ARCHIVED" = "PUBLISHED"
): "DRAFT" | "PUBLISHED" | "ARCHIVED" => {
  const s = text(f, "status");
  if (s === "PUBLISHED" || s === "ARCHIVED" || s === "DRAFT") return s;
  return fallback;
};

const emailValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

const editors: readonly Role[] = ["ADMIN", "EDITOR"];
const admins: readonly Role[] = ["ADMIN"];

function changed() {
  invalidateDataCache();
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
}

function isRedirectError(err: unknown): boolean {
  return Boolean(
    err &&
    typeof err === "object" &&
    "digest" in err &&
    String((err as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

export async function setupAction(f: FormData) {
  const configured = process.env.CMS_SETUP_TOKEN;
  if (
    !configured ||
    !same(configured, text(f, "token", 200)) ||
    (await prisma.user.count())
  ) {
    redirect("/setup?error=1");
  }
  const email = text(f, "email", 191).toLowerCase();
  const name = text(f, "name", 150);
  const pw = String(f.get("password") || "");
  if (!name || !emailValid(email) || pw.length < 12 || pw.length > 128) {
    redirect("/setup?error=1");
  }
  try {
    await prisma.$transaction(
      async (tx) => {
        if (await tx.user.count()) throw Error("exists");
        await tx.user.create({
          data: {
            name,
            email,
            passwordHash: hashPassword(pw),
            role: "ADMIN",
          },
        });
      },
      { isolationLevel: "Serializable" }
    );
  } catch {
    redirect("/setup?error=1");
  }
  redirect("/login?setup=1");
}

export async function loginAction(f: FormData) {
  const email = text(f, "email", 191).toLowerCase();
  const pw = String(f.get("password") || "");
  if (!emailValid(email) || pw.length > 128 || !pw) redirect("/login?error=1");

  const key = hashToken(email);
  const now = new Date();
  try {
    const t = await prisma.loginThrottle.findUnique({ where: { key } });
    if (t && t.until > now && t.attempts >= 6) redirect("/login?error=rate");

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user?.isActive || !verifyPassword(pw, user.passwordHash)) {
      if (t && t.until > now) {
        await prisma.loginThrottle.update({
          where: { key },
          data: { attempts: { increment: 1 } },
        });
      } else {
        await prisma.loginThrottle.upsert({
          where: { key },
          create: { key, attempts: 1, until: new Date(Date.now() + 15 * 60000) },
          update: { attempts: 1, until: new Date(Date.now() + 15 * 60000) },
        });
      }
      redirect("/login?error=1");
    }

    await prisma.loginThrottle.deleteMany({ where: { key } });
    await prisma.user.update({ where: { id: user.id }, data: { lastLogin: now } });
    await createSession(user.id);
  } catch (err) {
    if (isRedirectError(err)) throw err;
    redirect("/login?error=db");
  }
  redirect("/admin");
}

export async function logoutAction() {
  let result = "1";
  try {
    await endSession();
  } catch {
    result = "server";
    console.error("Gagal mencabut sesi CMS dari basis data.");
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/login");
  redirect(`/login?logout=${result}`, RedirectType.replace);
}

export async function saveContent(module: string, f: FormData) {
  const u = await requireUser(editors);
  if (module === "statistik") {
    redirect("/admin/statistik");
  }
  if (
    !isModule(module) &&
    !["berita", "layanan", "kategori", "pengguna"].includes(module)
  ) {
    redirect("/admin");
  }
  if (!canAccessAdminModule(u.role, module)) {
    redirect("/admin?error=akses");
  }

  const editorDraft = u.role === "EDITOR" ? { status: "DRAFT" as const } : {};
  const id = num(f, "id");
  let title = module === "banner" ? "" : text(f, "title", 255);
  const destination = `/admin/${module}`;
  if (module !== "banner" && !title) redirect(`${destination}?error=wajib${id ? `&edit=${id}` : "&new=1"}`);

  const baseSlug = module === "banner" ? "" : slugify(text(f, "slug", 191) || title);
  if (module !== "banner" && !baseSlug) redirect(`${destination}?error=wajib${id ? `&edit=${id}` : "&new=1"}`);

  try {
    let actionType: "CREATE" | "UPDATE" = id ? "UPDATE" : "CREATE";

    if (module === "banner") {
      const rawId = f.get("id");
      if (!id && rawId !== null && rawId !== "" && rawId !== "0") {
        redirect(`${destination}?error=banner_hilang`);
      }
      const existing = id
        ? await prisma.contentEntry.findUnique({
          where: { id, kind: module },
          select: { id: true, title: true, image: true, bannerCategory: true },
        })
        : null;
      if (id && !existing) redirect(`${destination}?error=banner_hilang`);

      const bannerCategory = text(f, "bannerCategory", 24) || existing?.bannerCategory || "pengumuman";
      if (!isBannerCategory(bannerCategory)) throw new Error("BANNER_CATEGORY_INVALID");
      const bannerStartsAt = parseBannerDate(text(f, "bannerStartsAt", 25));
      const bannerEndsAt = parseBannerDate(text(f, "bannerEndsAt", 25));
      const status = parseStatus(f, "DRAFT");
      const showOnHomepage = f.get("showOnHomepage") === "on";
      const activeBanner = status === "PUBLISHED" && showOnHomepage;
      if (
        (activeBanner && (!bannerStartsAt || !bannerEndsAt)) ||
        (bannerStartsAt && bannerEndsAt && bannerEndsAt <= bannerStartsAt)
      ) {
        throw new Error("BANNER_SCHEDULE_INVALID");
      }

      const uploaded = await uploadImage(f.get("photo"));
      const image = uploaded ?? (f.get("clearImage") === "on" ? null : existing?.image ?? null);
      if (activeBanner && !safeLink(image)) throw new Error("BANNER_IMAGE_REQUIRED");

      title = existing?.title ?? `Banner ${bannerCategories[bannerCategory]}`;
      const data = {
        bannerCategory,
        bannerStartsAt,
        bannerEndsAt,
        image,
        sortOrder: num(f, "sortOrder"),
        showOnHomepage,
        status,
      };
      if (existing) {
        await prisma.contentEntry.update({ where: { id: existing.id, kind: module }, data });
      } else {
        await prisma.contentEntry.create({
          data: { ...data, kind: module, title, slug: `${bannerCategory}-${randomUUID()}` },
        });
      }
    } else if (isModule(module)) {
      // Find by ID first; if editing a fallback row whose ID isn't in DB yet (id > 0), match by (kind, slug)
      let existing = id
        ? await prisma.contentEntry.findFirst({ where: { id, kind: module } })
        : null;
      if (!existing && id > 0 && u.role !== "EDITOR") {
        existing = await prisma.contentEntry.findFirst({
          where: { kind: module, slug: baseSlug },
        });
      }

      if (existing && !canEditContent(u.role, existing.status)) {
        throw new Error("DRAFT_REQUIRED");
      }

      // Ensure unique slug if creating a brand-new entry or changing slug to one taken by another row
      let finalSlug = baseSlug;
      const slugConflict = await prisma.contentEntry.findFirst({
        where: { kind: module, slug: finalSlug },
        select: { id: true },
      });
      if (slugConflict && slugConflict.id !== existing?.id) {
        finalSlug = `${baseSlug.slice(0, 170)}-${Date.now().toString().slice(-4)}`;
      }

      const event = text(f, "eventDate", 20);
      const eventDate = event ? new Date(`${event}T00:00:00+07:00`) : null;
      if (eventDate && isNaN(eventDate.getTime())) throw new Error("DATE_INVALID");

      const requested = parseStatus(f, "PUBLISHED");
      const rawLink = text(f, "link", 500);
      const image = moduleUsesImage(module)
        ? await uploadImage(f.get("photo"))
        : undefined;
      const document = module === "unduhan" ? await uploadPdf(f.get("pdf")) : undefined;
      const video = module === "galeri" ? await uploadVideo(f.get("video")) : undefined;
      const clearVideo = module === "galeri" && f.get("clearVideo") === "on";

      const resolvedLink =
        module === "galeri"
          ? video ?? (clearVideo ? null : safeLink(rawLink) || existing?.link || null)
          : module === "unduhan"
            ? document ?? (rawLink === "#" ? "#" : safeLink(rawLink) || null)
            : (module === "pimpinan" ||
                  module === "kepala_dinas" ||
                  module === "organisasi" ||
                  module === "profil" ||
                  module === "identitas") &&
                !f.has("link")
              ? existing?.link ?? null
              : rawLink === "#"
                ? "#"
                : safeLink(rawLink) || null;

      const rawValue = text(f, "value");
      const resolvedValue =
        module === "galeri" && !rawValue
          ? resolvedLink && /\.(mp4|webm)$/i.test(resolvedLink)
            ? "Video Dokumentasi"
            : "Foto Dokumentasi"
          : rawValue || null;

      const data = {
        kind: module,
        title,
        slug: finalSlug,
        subtitle: text(f, "subtitle") || (module === "galeri" ? "Kegiatan Pelayanan" : null),
        body: text(f, "body", 50000) || null,
        ...((module === "pimpinan" || module === "kepala_dinas") && f.has("educationHistory")
          ? { educationHistory: text(f, "educationHistory", 50000) || null }
          : {}),
        ...((module === "pimpinan" || module === "kepala_dinas") && f.has("careerHistory")
          ? { careerHistory: text(f, "careerHistory", 50000) || null }
          : {}),
        ...(module === "agenda"
          ? {
            agendaCategory: f.has("agendaCategory") ? text(f, "agendaCategory") || null : undefined,
            agendaOrganizer: f.has("agendaOrganizer") ? text(f, "agendaOrganizer") || null : undefined,
            agendaAudience: f.has("agendaAudience") ? text(f, "agendaAudience", 50000) || null : undefined,
          }
          : {}),
        ...(module === "organisasi"
          ? {
            organizationDuties: f.has("organizationDuties")
              ? text(f, "organizationDuties", 50000) || null
              : undefined,
            organizationScope: f.has("organizationScope")
              ? text(f, "organizationScope", 50000) || null
              : undefined,
            organizationServices: f.has("organizationServices")
              ? text(f, "organizationServices", 50000) || null
              : undefined,
            organizationDocuments: f.has("organizationDocuments")
              ? text(f, "organizationDocuments", 50000) || null
              : undefined,
          }
          : {}),
        link: resolvedLink,
        value: resolvedValue,
        eventDate: eventDate ?? (module === "galeri" && !existing ? new Date() : existing?.eventDate ?? null),
        ...(u.role !== "EDITOR"
          ? {
            sortOrder: num(f, "sortOrder"),
            showOnHomepage:
              module === "kontak" || module === "identitas"
                ? existing?.showOnHomepage ?? true
                : f.get("showOnHomepage") === "on",
          }
          : {}),
        status: u.role === "EDITOR" ? ("DRAFT" as const) : requested,
        image: moduleUsesImage(module)
          ? image ??
            (f.get("clearImage") === "on" ? null : existing?.image ?? null)
          : existing?.image ?? null,
      };

      if (existing) {
        actionType = "UPDATE";
        await prisma.contentEntry.update({
          where: { id: existing.id, ...editorDraft },
          data,
        });
      } else {
        actionType = "CREATE";
        await prisma.contentEntry.create({ data });
      }
    } else if (module === "kategori") {
      let existing = id
        ? await prisma.category.findUnique({ where: { id } })
        : null;
      if (!existing && id > 0) {
        existing = await prisma.category.findUnique({ where: { slug: baseSlug } });
      }

      let finalSlug = baseSlug;
      const conflict = await prisma.category.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      });
      if (conflict && conflict.id !== existing?.id) {
        finalSlug = `${baseSlug.slice(0, 170)}-${Date.now().toString().slice(-4)}`;
      }

      const data = {
        name: title.slice(0, 150),
        slug: finalSlug,
        description: text(f, "body", 2000) || null,
      };
      if (existing) {
        actionType = "UPDATE";
        await prisma.category.update({ where: { id: existing.id }, data });
      } else {
        actionType = "CREATE";
        await prisma.category.create({ data });
      }
    } else if (module === "berita") {
      let old = id ? await prisma.article.findUnique({ where: { id } }) : null;
      if (!old && id > 0 && u.role !== "EDITOR") {
        old = await prisma.article.findUnique({ where: { slug: baseSlug } });
      }
      if (old && !canEditContent(u.role, old.status)) {
        throw new Error("DRAFT_REQUIRED");
      }

      let finalSlug = baseSlug;
      const conflict = await prisma.article.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      });
      if (conflict && conflict.id !== old?.id) {
        finalSlug = `${baseSlug.slice(0, 170)}-${Date.now().toString().slice(-4)}`;
      }

      const st = u.role === "EDITOR" ? ("DRAFT" as const) : parseStatus(f, "PUBLISHED");
      const rawCatId = num(f, "categoryId");
      let categoryId: number | null = null;
      if (rawCatId > 0) {
        const catExists = await prisma.category.findUnique({
          where: { id: rawCatId },
          select: { id: true },
        });
        categoryId = catExists ? catExists.id : null;
      }

      const body = text(f, "body", 50000);
      if (!body) throw new Error("BODY_EMPTY");

      const image = await uploadImage(f.get("photo"));
      const data = {
        title,
        slug: finalSlug,
        excerpt: text(f, "subtitle", 2000) || null,
        content: body,
        categoryId,
        status: st,
        deletedAt: null,
        publishedAt: st === "PUBLISHED" ? old?.publishedAt || new Date() : null,
        image:
          image ?? (f.get("clearImage") === "on" ? null : old?.image ?? null),
      };

      if (old) {
        actionType = "UPDATE";
        await prisma.article.update({ where: { id: old.id, ...editorDraft }, data });
      } else {
        actionType = "CREATE";
        await prisma.article.create({ data: { ...data, authorId: u.id } });
      }
    } else if (module === "layanan") {
      let old = id ? await prisma.service.findUnique({ where: { id } }) : null;
      if (!old && id > 0 && u.role !== "EDITOR") {
        old = await prisma.service.findUnique({ where: { slug: baseSlug } });
      }
      if (old && !canEditContent(u.role, old.status)) {
        throw new Error("DRAFT_REQUIRED");
      }

      let finalSlug = baseSlug;
      const conflict = await prisma.service.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      });
      if (conflict && conflict.id !== old?.id) {
        finalSlug = `${baseSlug.slice(0, 170)}-${Date.now().toString().slice(-4)}`;
      }

      const description = text(f, "body", 50000);
      if (!description) throw new Error("BODY_EMPTY");

      const data = {
        name: title.slice(0, 150),
        slug: finalSlug,
        description,
        procedure: text(f, "procedure", 50000) || null,
        duration: text(f, "duration", 150) || null,
        cost: text(f, "cost", 150) || null,
        status: u.role === "EDITOR" ? ("DRAFT" as const) : parseStatus(f, "PUBLISHED"),
        sortOrder: num(f, "sortOrder"),
        deletedAt: null,
        image: old?.image ?? null,
      };

      const req = text(f, "requirements", 20000)
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean)
        .map((desc, i) => ({ description: desc, sortOrder: i }));

      if (old) {
        actionType = "UPDATE";
        await prisma.service.update({
          where: { id: old.id, ...editorDraft },
          data: { ...data, requirements: { deleteMany: {}, create: req } },
        });
      } else {
        actionType = "CREATE";
        await prisma.service.create({
          data: { ...data, requirements: { create: req } },
        });
      }
    } else if (module === "pengguna") {
      const email = text(f, "email", 191).toLowerCase();
      const password = String(f.get("password") || "");
      const role = text(f, "role");
      const existing = id
        ? await prisma.user.findUnique({ where: { id } })
        : await prisma.user.findUnique({ where: { email } });

      if (!emailValid(email) || (role !== "ADMIN" && role !== "EDITOR")) {
        throw new Error("USER_INVALID");
      }
      if (!existing && (!password || password.length < 12 || password.length > 128)) {
        throw new Error("PASSWORD_LENGTH");
      }
      if (password && (password.length < 12 || password.length > 128)) {
        throw new Error("PASSWORD_LENGTH");
      }

      const r: Role = role;
      const nextActive = f.get("isActive") === "on";
      if (existing?.id === u.id && (r !== "ADMIN" || !nextActive)) {
        throw new Error("SELF_LOCKOUT");
      }
      if (existing?.role === "ADMIN" && existing.isActive && (r !== "ADMIN" || !nextActive)) {
        const remainingAdmins = await prisma.user.count({
          where: { role: "ADMIN", isActive: true, id: { not: existing.id } },
        });
        if (remainingAdmins === 0) {
          throw new Error("SELF_LOCKOUT");
        }
      }

      const data = {
        name: title.slice(0, 150),
        email,
        role: r,
        isActive: nextActive,
        ...(password ? { passwordHash: hashPassword(password) } : {}),
      };

      if (existing) {
        actionType = "UPDATE";
        const revokeSessions = password || !data.isActive || existing.role !== data.role;
        await prisma.$transaction([
          prisma.user.update({ where: { id: existing.id }, data }),
          ...(revokeSessions
            ? [prisma.session.deleteMany({ where: { userId: existing.id } })]
            : []),
        ]);
      } else {
        actionType = "CREATE";
        await prisma.user.create({
          data: { ...data, passwordHash: hashPassword(password) },
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: actionType,
        detail: `${module}: ${title}`.slice(0, 500),
      },
    });
  } catch (e) {
    if (isRedirectError(e)) throw e;
    console.error("CMS save error:", e);
    const msg = e instanceof Error ? e.message : "";
    if (msg === "DRAFT_REQUIRED") redirect(`${destination}?error=draf`);
    const codes = new Map([
      ["PDF_SIZE_LIMIT", "ukuran_pdf"],
      ["PDF_FORMAT_INVALID", "format_pdf"],
      ["VIDEO_SIZE_LIMIT", "ukuran_video"],
      ["VIDEO_FORMAT_INVALID", "format_video"],
      ["SIZE_LIMIT", "ukuran"],
      ["FORMAT_INVALID", "format"],
      ["BANNER_CATEGORY_INVALID", "kategori_banner"],
      ["BANNER_SCHEDULE_INVALID", "jadwal_banner"],
      ["BANNER_IMAGE_REQUIRED", "gambar_banner"],
      ["PASSWORD_LENGTH", "sandi"],
      ["SELF_LOCKOUT", "akun_sendiri"],
      ["USER_INVALID", "pengguna_invalid"],
      ["DATE_INVALID", "tanggal"],
      ["BODY_EMPTY", "wajib"],
    ]);
    const code = codes.get(msg) ?? "1";
    redirect(`${destination}?error=${code}${id ? `&edit=${id}` : "&new=1"}`);
  }

  changed();
  redirect(`${destination}?ok=1`);
}

export async function removeContent(module: string, f: FormData) {
  const u = await requireUser(admins);
  if (module === "statistik") {
    redirect("/admin/statistik");
  }
  if (!isModule(module) && !["berita", "layanan", "kategori"].includes(module)) {
    redirect("/admin?error=akses");
  }
  const id = num(f, "id");
  const slug = text(f, "slug", 191);
  if (!id && !slug) redirect("/admin");

  try {
    if (isModule(module)) {
      const deleted = await prisma.contentEntry.deleteMany({
        where: id ? { id, kind: module } : { slug, kind: module },
      });
      if (!deleted.count && slug) {
        await prisma.contentEntry.deleteMany({ where: { slug, kind: module } });
      }
    } else if (module === "berita") {
      const target = id
        ? await prisma.article.findUnique({ where: { id }, select: { id: true } })
        : await prisma.article.findUnique({ where: { slug }, select: { id: true } });
      if (target) {
        await prisma.article.update({
          where: { id: target.id },
          data: { deletedAt: new Date(), status: "ARCHIVED" },
        });
      }
    } else if (module === "layanan") {
      const target = id
        ? await prisma.service.findUnique({ where: { id }, select: { id: true } })
        : await prisma.service.findUnique({ where: { slug }, select: { id: true } });
      if (target) {
        await prisma.service.update({
          where: { id: target.id },
          data: { deletedAt: new Date(), status: "ARCHIVED" },
        });
      }
    } else if (module === "kategori") {
      if (id) await prisma.category.deleteMany({ where: { id } });
      else if (slug) await prisma.category.deleteMany({ where: { slug } });
    } else {
      throw new Error("FORBIDDEN");
    }

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: "DELETE",
        detail: `${module} #${id || slug}`,
      },
    });
  } catch (e) {
    if (isRedirectError(e)) throw e;
    redirect(`/admin/${module}?error=hapus`);
  }

  changed();
  redirect(`/admin/${module}?ok=deleted`);
}

export async function saveDistrictStat(f: FormData) {
  const u = await requireUser(admins);
  const id = num(f, "id");
  const name = text(f, "name", 120);
  const code = text(f, "code", 20);
  const destination = "/admin/statistik";

  if (!name || !code) {
    redirect(`${destination}?error=wajib${id ? `&edit_wilayah=${id}` : "&new_wilayah=1"}`);
  }

  const baseSlug = slugify(`kecamatan-${name}`) || slugify(code);
  const maleCount = num(f, "maleCount");
  const femaleCount = num(f, "femaleCount");
  const explicitPop = num(f, "population");
  const population = maleCount + femaleCount > 0 ? maleCount + femaleCount : explicitPop;
  const familyHeads = num(f, "familyHeads");
  const periodLabel = text(f, "periodLabel", 120) || "Semester I 2026";
  const sortOrder = num(f, "sortOrder") || 1;
  const subdistricts = text(f, "subdistricts", 10000)
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join("\n");

  try {
    const existing = id
      ? await prisma.districtStat.findUnique({ where: { id } })
      : await prisma.districtStat.findUnique({ where: { code } });

    let finalSlug = baseSlug;
    const conflict = await prisma.districtStat.findUnique({
      where: { slug: finalSlug },
      select: { id: true },
    });
    if (conflict && conflict.id !== existing?.id) {
      finalSlug = `${baseSlug.slice(0, 100)}-${Date.now().toString().slice(-4)}`;
    }

    const data = {
      code,
      name,
      slug: finalSlug,
      maleCount,
      femaleCount,
      population,
      familyHeads,
      subdistricts,
      periodLabel,
      sortOrder,
    };

    if (existing) {
      await prisma.districtStat.update({ where: { id: existing.id }, data });
    } else {
      await prisma.districtStat.create({ data });
    }

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: existing ? "UPDATE" : "CREATE",
        detail: `statistik-kecamatan: ${name} (${population} jiwa, ${familyHeads} KK)`,
      },
    });
  } catch (e) {
    if (isRedirectError(e)) throw e;
    console.error("Save district stat error:", e);
    redirect(`${destination}?error=1${id ? `&edit_wilayah=${id}` : "&new_wilayah=1"}`);
  }

  changed();
  redirect(`${destination}?ok=wilayah`);
}

export async function removeDistrictStat(f: FormData) {
  const u = await requireUser(admins);
  const id = num(f, "id");
  if (!id) redirect("/admin/statistik");

  try {
    await prisma.districtStat.deleteMany({ where: { id } });
    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: "DELETE",
        detail: `statistik-kecamatan #${id}`,
      },
    });
  } catch (e) {
    if (isRedirectError(e)) throw e;
    redirect("/admin/statistik?error=hapus");
  }

  changed();
  redirect("/admin/statistik?ok=deleted");
}

export interface CertificateActionState {
  error?: string;
}

const certActionErrors: Record<string, string> = {
  wajib:
    "Lengkapi kategori penerima, nama penghargaan, pemberi penghargaan, dan tahun yang valid (1950–2100).",
  gambar:
    "Unggah berkas gambar sertifikat asli (JPG, PNG, atau WebP) sebelum menyimpan.",
  ukuran: "Ukuran berkas gambar sertifikat melebihi batas maksimal 8 MB.",
  format: "Format gambar tidak didukung. Gunakan berkas JPG, PNG, atau WebP.",
  hilang: "Data sertifikat tidak ditemukan. Muat ulang halaman.",
  "1": "Gagal menyimpan sertifikat ke basis data. Periksa kembali isian formulir dan koneksi database.",
};

async function persistAwardCertificate(
  f: FormData,
): Promise<{ ok: true } | { ok: false; code: string; id: number }> {
  const u = await requireUser(admins);
  const id = num(f, "id");
  const scopeRaw = text(f, "scope", 32);
  const title = text(f, "title", 255);
  const issuer = text(f, "issuer", 255);
  const year = num(f, "year");
  const description = text(f, "description", 5000) || null;
  const sortOrder = num(f, "sortOrder") || 1;
  const status = parseStatus(f, "PUBLISHED");
  const retainedImage = safeLink(text(f, "existingImage", 500)) ?? null;

  if (
    !isCertificateScope(scopeRaw) ||
    !title ||
    !issuer ||
    year < 1950 ||
    year > 2100
  ) {
    return { ok: false, code: "wajib", id };
  }

  try {
    await ensureAwardCertificatesTable();
    const existing = id
      ? await prisma.awardCertificate.findUnique({ where: { id } })
      : null;
    if (id && !existing) return { ok: false, code: "hilang", id };

    const uploaded = await uploadImage(f.get("photo"));
    const image = uploaded ?? existing?.image ?? retainedImage;
    if (!safeLink(image)) throw new Error("CERT_IMAGE_REQUIRED");

    const data = {
      scope: scopeRaw,
      title,
      issuer,
      year,
      description,
      image: image!,
      sortOrder,
      status,
    };

    if (existing) {
      await prisma.awardCertificate.update({ where: { id: existing.id }, data });
    } else {
      await prisma.awardCertificate.create({ data });
    }

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: existing ? "UPDATE" : "CREATE",
        detail: `sertifikat (${scopeRaw}): ${title} (${year})`.slice(0, 500),
      },
    });
  } catch (e) {
    if (isRedirectError(e)) throw e;
    console.error("Save award certificate error:", e);
    const msg = e instanceof Error ? e.message : "";
    const codes = new Map([
      ["SIZE_LIMIT", "ukuran"],
      ["FORMAT_INVALID", "format"],
      ["CERT_IMAGE_REQUIRED", "gambar"],
    ]);
    const code = codes.get(msg) ?? "1";
    return { ok: false, code, id };
  }

  changed();
  revalidatePath("/");
  revalidatePath("/pimpinan");
  revalidatePath("/pimpinan/wali-kota-serang");
  revalidatePath("/pimpinan/wakil-wali-kota-serang");
  revalidatePath("/admin/sertifikat");
  return { ok: true };
}

export async function saveAwardCertificateFormAction(
  _prevState: CertificateActionState,
  f: FormData,
): Promise<CertificateActionState> {
  const res = await persistAwardCertificate(f);
  if (!res.ok) {
    return { error: certActionErrors[res.code] || certActionErrors["1"] };
  }
  redirect("/admin/sertifikat?ok=1");
}

export async function saveAwardCertificate(f: FormData) {
  const destination = "/admin/sertifikat";
  const res = await persistAwardCertificate(f);
  if (!res.ok) {
    if (res.code === "hilang") redirect(`${destination}?error=hilang`);
    redirect(
      `${destination}?error=${res.code}${res.id ? `&edit=${res.id}` : "&new=1"}`,
    );
  }
  redirect(`${destination}?ok=1`);
}

export async function removeAwardCertificate(f: FormData) {
  const u = await requireUser(admins);
  const id = num(f, "id");
  if (!id) redirect("/admin/sertifikat");

  try {
    await prisma.awardCertificate.deleteMany({ where: { id } });
    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: "DELETE",
        detail: `sertifikat #${id}`,
      },
    });
  } catch (e) {
    if (isRedirectError(e)) throw e;
    redirect("/admin/sertifikat?error=hapus");
  }

  changed();
  revalidatePath("/pimpinan/wali-kota-serang");
  revalidatePath("/pimpinan/wakil-wali-kota-serang");
  redirect("/admin/sertifikat?ok=deleted");
}

export async function syncSikondangStatsAction() {
  const u = await requireUser(admins);
  invalidateSikondangCache();
  invalidateDataCache();

  let statusCode: "sync_live" | "sync_cache" | "sync_offline" = "sync_offline";
  try {
    const districts = await districtStats();
    const dataset = await fetchSikondangPopulationDataset(districts, {
      forceRefresh: true,
    });
    if (dataset.connected && !dataset.fromCache) {
      statusCode = "sync_live";
    } else if (dataset.connected && dataset.fromCache) {
      statusCode = "sync_cache";
    } else {
      statusCode = "sync_offline";
    }

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: "SYNC_SIKONDANG",
        detail: `Sinkronisasi manual API SIKONDANG (${
          statusCode === "sync_live"
            ? "Terhubung Langsung"
            : statusCode === "sync_cache"
              ? "Menggunakan Snapshot Cadangan"
              : "Tidak Terjangkau"
        } — ${dataset.periodLabel})`.slice(0, 500),
      },
    });
  } catch (e) {
    if (isRedirectError(e)) throw e;
    console.error("Manual SIKONDANG sync error:", e);
  }

  invalidateDataCache();
  revalidatePath("/", "layout");
  revalidatePath("/statistik");
  revalidatePath("/admin/statistik");
  if (statusCode === "sync_offline") {
    redirect("/admin/statistik?error=sync_offline");
  }
  redirect(`/admin/statistik?ok=${statusCode}`);
}
