import type { Role } from "@/generated/prisma/enums";

const EDITOR_MODULES = new Set(["berita", "galeri"]);

export function canAccessAdminModule(role: Role, module: string): boolean {
  if (role === "ADMIN") return true;
  return EDITOR_MODULES.has(module);
}

export function canEditContent(role: Role, status: string | undefined): boolean {
  if (role === "ADMIN") return true;
  return status === "DRAFT";
}

export function roleLabel(role: Role): string {
  return role === "ADMIN" ? "Admin" : "Editor";
}
