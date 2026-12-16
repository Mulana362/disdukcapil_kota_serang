import type { CertificateScope } from "@/generated/prisma/enums";
import { prisma } from "./prisma";
import { safeLink } from "./cms";

export interface AwardCertificateItem {
  id: number;
  scope: CertificateScope;
  title: string;
  issuer: string;
  year: number;
  description: string | null;
  image: string;
  sortOrder: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

export const certificateScopeLabels: Record<CertificateScope, string> = {
  OPD: "OPD Disdukcapil / Pemkot Serang",
  WALI_KOTA: "Wali Kota Serang",
  WAKIL_WALI_KOTA: "Wakil Wali Kota Serang",
};

export function isCertificateScope(val: string): val is CertificateScope {
  return val === "OPD" || val === "WALI_KOTA" || val === "WAKIL_WALI_KOTA";
}

export async function publishedCertificates(
  scope: CertificateScope,
): Promise<AwardCertificateItem[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const query = prisma.awardCertificate.findMany({
      where: { scope, status: "PUBLISHED" },
      orderBy: [{ sortOrder: "asc" }, { year: "desc" }, { id: "desc" }],
    });
    const rows = await Promise.race([
      query,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 2000);
      }),
    ]);
    if (!rows) return [];
    return rows.flatMap((row) => {
      const validImg = safeLink(row.image);
      if (!validImg) return [];
      return [
        {
          id: row.id,
          scope: row.scope,
          title: row.title,
          issuer: row.issuer,
          year: row.year,
          description: row.description,
          image: validImg,
          sortOrder: row.sortOrder,
          status: row.status,
        },
      ];
    });
  } catch {
    return [];
  } finally {
    if (timer) clearTimeout(timer);
  }
}

let ensuredCertTable = false;

export async function ensureAwardCertificatesTable(): Promise<void> {
  if (ensuredCertTable) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`award_certificates\` (
        \`id\` INTEGER NOT NULL AUTO_INCREMENT,
        \`scope\` ENUM('OPD', 'WALI_KOTA', 'WAKIL_WALI_KOTA') NOT NULL,
        \`title\` VARCHAR(255) NOT NULL,
        \`issuer\` VARCHAR(255) NOT NULL,
        \`year\` INTEGER NOT NULL,
        \`description\` LONGTEXT NULL,
        \`image\` VARCHAR(500) NOT NULL,
        \`sortOrder\` INTEGER NOT NULL DEFAULT 1,
        \`status\` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        INDEX \`award_certificates_scope_status_sortOrder_year_idx\`(\`scope\`, \`status\`, \`sortOrder\`, \`year\`),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    `);
    ensuredCertTable = true;
  } catch (err) {
    console.error("Failed to ensure award_certificates table:", err);
  }
}

export async function allCertificatesAdmin(): Promise<AwardCertificateItem[]> {
  try {
    await ensureAwardCertificatesTable();
    const rows = await prisma.awardCertificate.findMany({
      orderBy: [
        { scope: "asc" },
        { sortOrder: "asc" },
        { year: "desc" },
        { id: "desc" },
      ],
    });
    return rows.map((row) => ({
      id: row.id,
      scope: row.scope,
      title: row.title,
      issuer: row.issuer,
      year: row.year,
      description: row.description,
      image: safeLink(row.image) || row.image,
      sortOrder: row.sortOrder,
      status: row.status,
    }));
  } catch {
    return [];
  }
}
