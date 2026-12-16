import { RefreshCw } from "lucide-react";
import { syncInstagramAction } from "@/app/admin/instagram-actions";
import { getInstagramStatus } from "@/lib/instagram";

const statusLabels = {
  not_configured: "Ditunda (Belum Dikonfigurasi)",
  pending: "Belum disinkronkan",
  connected: "Terhubung",
  error: "Sinkronisasi gagal",
};

const time = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export async function AdminInstagramPanel({ canSync }: { canSync: boolean }) {
  const status = await getInstagramStatus();

  return (
    <section className="card card-body mb-5" id="instagram" aria-labelledby="instagram-title">
      <h2 id="instagram-title" className="text-lg font-bold">Instagram Galeri Infografis</h2>
      <p className="mt-2">
        <strong>{statusLabels[status.state]}</strong>
        {" · "}
        <span>@disdukcapilkotaserang</span>
      </p>
      <p className="meta mt-2">
        Galeri Infografis dan slideshow Beranda menampilkan dokumentasi berstatus Published dari CMS.
      </p>
      {status.message && <p className="mt-1" role={status.state === "error" ? "status" : undefined}>{status.message}</p>}
      {status.lastAttemptAt && (
        <p className="meta mt-2">Upaya terakhir {time.format(new Date(status.lastAttemptAt))} WIB</p>
      )}
      {status.lastSuccessAt && (
        <p className="meta">Sinkronisasi berhasil {time.format(new Date(status.lastSuccessAt))} WIB</p>
      )}
      {canSync && status.state !== "not_configured" && (
        <form action={syncInstagramAction} className="mt-3">
          <button className="btn outline sm" type="submit">
            <RefreshCw size={15} aria-hidden="true" /> Sinkronkan sekarang
          </button>
        </form>
      )}
    </section>
  );
}
