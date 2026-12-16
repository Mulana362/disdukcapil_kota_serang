import nodemailer from "nodemailer";
import { isSurveyDevSimulationActive, surveyVerificationMinutes } from "./survey";

export type SurveyMailDelivery =
  | { mode: "smtp" }
  | { mode: "dev"; code: string };

export async function sendSurveyCode(
  email: string,
  code: string,
): Promise<SurveyMailDelivery> {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 587);

  if (!host || !from) {
    if (isSurveyDevSimulationActive()) {
      console.info(
        `[Disdukcapil Survei - Development] Kode verifikasi untuk ${email}: ${code}`,
      );
      return { mode: "dev", code };
    }
    throw new Error("Konfigurasi SMTP survei belum lengkap.");
  }

  if (
    Boolean(user) !== Boolean(pass) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("Konfigurasi SMTP survei tidak valid.");
  }

  const secure =
    process.env.SMTP_SECURE === undefined
      ? port === 465
      : process.env.SMTP_SECURE === "true";
  const transport = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure && process.env.SMTP_REQUIRE_TLS !== "false",
    auth: user && pass ? { user, pass } : undefined,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 10_000,
  });

  const delivery = await transport.sendMail({
    from,
    to: { name: "", address: email },
    subject: "Kode Verifikasi Survei — Disdukcapil Kota Serang",
    text: `Kode verifikasi survei Anda: ${code}\n\nKode ini berlaku selama ${surveyVerificationMinutes} menit dan hanya dapat digunakan satu kali. Jika Anda tidak meminta kode ini, abaikan pesan ini.`,
    html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e4e2dc;border-radius:12px;color:#1e2025">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6e5a3d;font-weight:700">Disdukcapil Pemerintah Kota Serang</p>
      <h2 style="margin:0 0 12px;font-size:20px;color:#1e2025">Kode Verifikasi Survei Kepuasan Masyarakat</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a4f5b">Gunakan kode 6 digit berikut untuk memverifikasi alamat email Anda pada halaman Survei Kepuasan Masyarakat:</p>
      <div style="padding:16px;text-align:center;background:#f5f4f1;border:1px solid #d8d4cb;border-radius:10px;font-size:28px;font-weight:800;letter-spacing:0.22em;color:#1e2025">${code}</div>
      <p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#686e7c">Kode ini berlaku selama ${surveyVerificationMinutes} menit dan hanya dapat digunakan satu kali. Abaikan email ini apabila Anda tidak merasa melakukan permintaan verifikasi.</p>
    </div>`,
  });
  if (!delivery.accepted.length) {
    throw new Error("SMTP gagal menerima alamat email responden.");
  }
  return { mode: "smtp" };
}
