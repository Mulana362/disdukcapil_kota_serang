export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startInstagramSync } = await import("@/lib/instagram-schedule");
    startInstagramSync();
  }
}
