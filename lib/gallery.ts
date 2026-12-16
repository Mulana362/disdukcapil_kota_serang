import { prisma } from "./prisma";
import { resolveGalleryMedia } from "./data";

export async function publishedGalleryItems() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const query = prisma.contentEntry.findMany({
      where: {
        kind: "galeri",
        status: "PUBLISHED",
      },
      select: {
        id: true, title: true, slug: true, subtitle: true, body: true,
        image: true, link: true, value: true, eventDate: true, showOnHomepage: true,
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }, { id: "desc" }],
    });
    const rows = await Promise.race([
      query,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 2500);
      }),
    ]);
    return rows ? rows.map((row) => resolveGalleryMedia(row)) : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
