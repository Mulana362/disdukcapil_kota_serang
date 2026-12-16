import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
const g = globalThis as typeof globalThis & { cmsPrisma?: PrismaClient };
function create() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum dikonfigurasi");
  const url = new URL(process.env.DATABASE_URL);
  return new PrismaClient({ adapter: new PrismaMariaDb({
    host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)), connectionLimit: 5, connectTimeout: 5000, acquireTimeout: 5000,
  }) });
}
export const prisma = g.cmsPrisma ?? create();
if (process.env.NODE_ENV !== "production") g.cmsPrisma = prisma;
