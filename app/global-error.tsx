"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body>
        <main style={{ textAlign: "center", padding: "80px 20px", fontFamily: "sans-serif" }}>
          <h2>Terjadi Kesalahan Sistem</h2>
          <p>Silakan coba muat ulang halaman.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              padding: "10px 20px",
              background: "#2B2E35",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Coba Lagi
          </button>
        </main>
      </body>
    </html>
  );
}
