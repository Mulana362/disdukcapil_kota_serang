"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { syncInstagramFeed } from "@/lib/instagram";

export async function syncInstagramAction() {
  await requireUser(["ADMIN"]);
  await syncInstagramFeed();
  revalidatePath("/");
  revalidatePath("/galeri");
  revalidatePath("/admin/galeri");
  redirect("/admin/galeri#instagram");
}
