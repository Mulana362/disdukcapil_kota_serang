import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { getInstagramFeed } from "@/lib/instagram";

const intervalMs = 15 * 60_000;
const runtime = globalThis as typeof globalThis & {
  instagramSyncTimer?: ReturnType<typeof setInterval>;
};

export function startInstagramSync() {
  if (
    process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD ||
    !process.env.INSTAGRAM_ACCESS_TOKEN?.trim() ||
    runtime.instagramSyncTimer
  ) return;

  const refresh = () => {
    void getInstagramFeed().catch(() => {
      console.warn("Sinkronisasi galeri Instagram gagal dijalankan.");
    });
  };

  runtime.instagramSyncTimer = setInterval(refresh, intervalMs);
  runtime.instagramSyncTimer.unref();
  refresh();
}
