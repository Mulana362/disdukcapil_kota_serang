import Link from "next/link";
import {
  CheckCircle2,
  Star,
  Mail,
  LockKeyhole,
  LogOut,
  ShieldCheck,
  ArrowRight,
  Info,
} from "lucide-react";
import { PageHeading } from "@/components/public-ui";
import {
  currentDevSurveyOtp,
  currentSurveyVerification,
  currentSurveyVoter,
  getTodaySurveyByEmail,
  isSmtpConfigured,
  surveyVerificationAttempts,
  surveyVerificationMinutes,
} from "@/lib/survey";
import {
  surveyLoginAction,
  surveyLogoutAction,
  submitSurvey,
  verifySurveyEmail,
} from "@/lib/survey-actions";

export const dynamic = "force-dynamic";

const surveyLabels: Record<number, string> = {
  1: "Sangat Kurang",
  2: "Kurang",
  3: "Cukup Baik",
  4: "Baik",
  5: "Sangat Baik",
};

const serviceOptions = [
  "Pelayanan Administrasi Umum",
  "KTP Elektronik (KTP-el)",
  "Kartu Keluarga (KK)",
  "Kartu Identitas Anak (KIA)",
  "Akta Kelahiran & Pencatatan Sipil",
  "Perpindahan Penduduk (SKPWNI)",
  "Identitas Kependudukan Digital (IKD)",
  "Portal Informasi Website Disdukcapil",
];

const authMessages = new Map([
  ["email", "Periksa nama dan format alamat email Anda."],
  ["required", "Verifikasi alamat email Anda sebelum mengirim penilaian."],
  ["send", "Kode verifikasi belum dapat dikirim melalui server email. Pastikan konfigurasi SMTP aktif atau coba kembali."],
  ["wait", "Mohon tunggu 15 detik sebelum meminta pengiriman ulang kode verifikasi."],
  ["code", "Kode verifikasi salah atau sudah kedaluwarsa. Periksa kode 6 digit atau minta kode baru."],
  ["db", "Basis data belum terhubung. Pastikan layanan MySQL/MariaDB (port 3307) aktif, lalu coba kembali."],
  ["logout", "Anda telah keluar dari browser ini. Pengakhiran sesi di server belum dapat dikonfirmasi."],
]);

function maskEmail(email: string) {
  const [user, domain = ""] = email.split("@");
  const visible = user.slice(0, Math.min(2, user.length));
  return `${visible}${"*".repeat(Math.max(3, user.length - visible.length))}@${domain}`;
}

export default async function SurveiPage({
  searchParams,
}: {
  searchParams: Promise<{
    ok?: string;
    already?: string;
    verified?: string;
    logged_out?: string;
    error?: string;
    code_sent?: string;
    auth_error?: string;
  }>;
}) {
  const query = await searchParams;
  const session = await Promise.all([
    currentSurveyVoter(),
    currentSurveyVerification(),
    currentDevSurveyOtp(),
  ])
    .then(async ([voter, pending, devOtp]) => ({
      voter,
      pending,
      devOtp,
      todayVote: voter ? await getTodaySurveyByEmail(voter.email) : null,
    }))
    .catch(() => null);
  const voter = session?.voter;
  const pending = session?.pending;
  const devOtp = session?.devOtp;
  const smtpActive = isSmtpConfigured();
  const todayVote = session?.todayVote ?? null;
  const votedToday = Boolean(todayVote);
  const attemptsExhausted = pending && pending.attempts >= surveyVerificationAttempts;
  const authError = attemptsExhausted
    ? "Batas percobaan kode tercapai. Minta kode verifikasi baru."
    : authMessages.get(query.auth_error ?? "");

  return (
    <>
      <PageHeading
        title="Survei Kepuasan Masyarakat"
        description="Sampaikan penilaian Anda sebagai bahan evaluasi peningkatan mutu informasi dan pelayanan administrasi kependudukan Kota Serang."
      />

      <section className="wrap section">
        {/* Step Progress Strip */}
        <div className="survey-steps-bar" aria-label="Tahapan Pengisian Survei">
          <div className={`survey-step-pill ${!voter ? "active" : "done"}`}>
            <span className="survey-step-num">{voter ? "✓" : "1"}</span>
            <span>Verifikasi Email</span>
          </div>
          <span className="survey-step-divider" aria-hidden="true" />
          <div
            className={`survey-step-pill ${
              voter && !votedToday
                ? "active"
                : votedToday
                  ? "done"
                  : ""
            }`}
          >
            <span className="survey-step-num">
              {votedToday ? "✓" : "2"}
            </span>
            <span>Isi Penilaian</span>
          </div>
          <span className="survey-step-divider" aria-hidden="true" />
          <div
            className={`survey-step-pill ${
              votedToday ? "active done" : ""
            }`}
          >
            <span className="survey-step-num">{votedToday ? "✓" : "3"}</span>
            <span>Tersimpan</span>
          </div>
        </div>

        {!session ? (
          <p className="error-msg" role="alert">
            Survei belum dapat dimuat. Silakan muat ulang halaman dan coba lagi.
          </p>
        ) : !voter ? (
          <div className="card form-card narrow survey-auth-card">
            <div className="survey-auth-header">
              <span className="survey-auth-icon" aria-hidden="true">
                <Mail size={24} />
              </span>
              <div>
                <div className="eyebrow" style={{ marginBottom: "4px" }}>
                  <LockKeyhole size={13} aria-hidden="true" /> VERIFIKASI RESPONDEN
                </div>
                <h2>{pending ? "Masukkan Kode Verifikasi" : "Verifikasi Email untuk Mengisi Survei"}</h2>
              </div>
            </div>

            {authError && <p className="error-msg" role="alert">{authError}</p>}
            {query.logged_out === "1" && !pending && !authError && (
              <p className="success-msg" role="status">
                Sesi verifikasi email telah diakhiri. Anda dapat memasukkan alamat email lain.
              </p>
            )}

            {pending ? (
              <>
                <p className="survey-auth-desc" role={query.code_sent ? "status" : undefined}>
                  {smtpActive ? "Kode enam digit telah dikirim ke" : "Kode enam digit diterbitkan untuk"}{" "}
                  <strong>{maskEmail(pending.email)}</strong> dan berlaku selama {surveyVerificationMinutes} menit.
                  {smtpActive ? " Periksa juga folder Spam/Promosi." : ""}
                </p>
                {devOtp && (
                  <div className="survey-info-inline" role="status" style={{ marginBottom: "14px" }}>
                    <Info size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
                    <span>
                      Kode verifikasi Anda:{" "}
                      <strong style={{ fontSize: "0.98rem", letterSpacing: "0.14em" }}>{devOtp}</strong>{" "}
                      (terisi otomatis — tekan <strong>Verifikasi Email</strong> untuk melanjutkan).
                    </span>
                  </div>
                )}
                {!attemptsExhausted && (
                  <form action={verifySurveyEmail} className="survey-login-form">
                    <label>
                      Kode Verifikasi (6 Digit)
                      <input
                        key={devOtp || "manual"}
                        type="text"
                        name="code"
                        defaultValue={devOtp || ""}
                        placeholder="Masukkan 6 digit kode"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                      />
                    </label>
                    <button type="submit" className="btn primary survey-submit-btn">
                      Verifikasi Email
                    </button>
                  </form>
                )}
                <div className="survey-completed-actions">
                  <form action={surveyLoginAction}>
                    <input type="hidden" name="name" value={pending.name} />
                    <input type="hidden" name="email" value={pending.email} />
                    <button type="submit" className="btn outline">Kirim Ulang Kode</button>
                  </form>
                  <form action={surveyLogoutAction}>
                    <button type="submit" className="btn outline">Ganti Email</button>
                  </form>
                </div>
              </>
            ) : (
              <form action={surveyLoginAction} className="survey-login-form">
                <label>
                  Nama Lengkap Responden
                  <input
                    type="text"
                    name="name"
                    placeholder="Masukkan nama lengkap Anda"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={120}
                  />
                </label>

                <label>
                  Alamat Email Aktif
                  <input
                    type="email"
                    name="email"
                    inputMode="email"
                    placeholder="nama@gmail.com"
                    autoComplete="email"
                    required
                    maxLength={191}
                  />
                </label>

                <button
                  type="submit"
                  className="btn primary survey-submit-btn"
                >
                  <Mail size={17} aria-hidden="true" /> Kirim Kode Verifikasi
                </button>
              </form>
            )}

            <div className="survey-privacy-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Alamat email digunakan untuk verifikasi responden dan hanya dapat dilihat oleh pengelola survei.
              </span>
            </div>
          </div>
        ) : (
          <div className="card form-card narrow">
            <div className="survey-user-bar">
              <div className="survey-user-info">
                <span className="survey-user-avatar" aria-hidden="true">
                  {voter.name.charAt(0).toUpperCase()}
                </span>
                <div className="survey-user-meta">
                  <strong>{voter.name}</strong>
                  <span>
                    <CheckCircle2 size={13} aria-hidden="true" /> {maskEmail(voter.email)}
                  </span>
                </div>
              </div>

              {!votedToday && (
                <form action={surveyLogoutAction}>
                  <button type="submit" className="btn outline sm survey-logout-btn">
                    <LogOut size={14} aria-hidden="true" /> Ganti Email / Keluar
                  </button>
                </form>
              )}
            </div>

            {authError && <p className="error-msg" role="alert">{authError}</p>}
            {query.verified === "1" && !votedToday && !authError && (
              <p className="success-msg" role="status">
                Alamat email berhasil diverifikasi. Silakan pilih layanan dan tingkat kepuasan Anda.
              </p>
            )}

            {votedToday && todayVote ? (
              <div className="survey-completed-box">
                <div style={{ marginBottom: "14px" }}>
                  <h2>Terima Kasih!</h2>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginTop: "4px" }}>
                    Apresiasi dan masukan Anda sangat berarti bagi peningkatan kualitas pelayanan kami.
                  </p>
                </div>

                <div
                  className="success-msg"
                  role="status"
                  style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}
                >
                  <CheckCircle2 size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong style={{ display: "block", marginBottom: "4px" }}>
                      Penilaian Anda berhasil dikirim dan telah tersimpan di sistem.
                    </strong>
                    <span>
                      Partisipasi melalui email <strong>{maskEmail(voter.email)}</strong> untuk layanan{" "}
                      <strong>{todayVote.service || "Pelayanan Umum"}</strong> telah tercatat sebagai bahan
                      evaluasi resmi Disdukcapil Kota Serang (batas pengisian: 1 penilaian per email setiap hari).
                    </span>
                  </div>
                </div>

                <div className="survey-completed-actions">
                  <Link className="btn primary" href="/layanan" prefetch={true}>
                    Lihat Katalog Layanan <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link className="btn outline" href="/" prefetch={true}>
                    Kembali ke Beranda
                  </Link>
                  <form action={surveyLogoutAction} style={{ display: "contents" }}>
                    <button type="submit" className="btn outline">
                      <Mail size={15} aria-hidden="true" /> Isi Survei dengan Email Lain
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <form action={submitSurvey} className="survey-vote-form">
                {query.error && (
                  <p className="error-msg" role="alert">
                    {query.error === "rating"
                      ? "Silakan pilih tingkat kepuasan dari 1 hingga 5."
                      : "Penilaian belum bisa disimpan. Silakan coba lagi."}
                  </p>
                )}

                <div>
                  <h2>Penilaian Kualitas Layanan</h2>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.91rem", marginTop: "4px" }}>
                    Pilih jenis pelayanan dan berikan penilaian sesuai pengalaman Anda.
                  </p>
                </div>

                <label>
                  Jenis Layanan yang Dinilai
                  <select name="serviceName" defaultValue={serviceOptions[0]}>
                    {serviceOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                <fieldset className="survey-fieldset">
                  <legend className="survey-legend">
                    Pilih Tingkat Kepuasan Anda:
                  </legend>
                  <div className="survey-rating-grid">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <label key={n} className="survey-rating-option">
                        <input type="radio" name="rating" value={n} required />
                        <span className="survey-rating-box">
                          <span className="survey-rating-top">
                            <Star size={19} aria-hidden="true" className="survey-star-icon" />
                            <strong>{n}</strong>
                          </span>
                          <small>{surveyLabels[n]}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label>
                  Saran atau Masukan Peningkatan Layanan (Opsional)
                  <textarea
                    name="comment"
                    rows={3}
                    maxLength={300}
                    placeholder="Tuliskan saran konstruktif terkait kejelasan informasi atau pelayanan loket..."
                  />
                </label>

                <div className="survey-info-inline">
                  <Info size={15} aria-hidden="true" />
                  <span>Setiap alamat email dapat mengirim satu penilaian per hari (WIB).</span>
                </div>

                <button type="submit" className="btn primary survey-submit-btn">
                  Kirim Penilaian Survei
                </button>
              </form>
            )}
          </div>
        )}
      </section>
    </>
  );
}
