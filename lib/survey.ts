import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { hashToken, shouldUseSecureCookie } from "./auth";
import { prisma } from "./prisma";

export const surveySessionCookie = "dukcapil_survey_verified";
export const surveyVerificationCookie = "dukcapil_survey_verification";
export const surveyDevCodeCookie = "dukcapil_survey_dev_otp";
export const surveyVerificationMinutes = 10;
export const surveyVerificationAttempts = 5;
export const surveySessionSeconds = 7 * 24 * 60 * 60;

export async function getSurveyCookieOptions(cookiePath: "/" | "/survei" = "/") {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: await shouldUseSecureCookie(),
    path: cookiePath,
  };
}

function devOtpSecret() {
  return process.env.CMS_SETUP_TOKEN || process.env.DATABASE_URL || "dukcapil-local-dev";
}

export function signDevSurveyOtp(verificationToken: string, code: string) {
  const sig = createHmac("sha256", devOtpSecret())
    .update(`${verificationToken}:${code}`)
    .digest("hex");
  return `${code}.${sig}`;
}

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_FROM?.trim());
}

export function isSurveyDevSimulationActive() {
  return (
    process.env.NODE_ENV !== "production" &&
    !isSmtpConfigured() &&
    process.env.DISABLE_LOCAL_OTP_FALLBACK !== "true"
  );
}

export async function currentDevSurveyOtp() {
  if (!isSurveyDevSimulationActive()) {
    return null;
  }
  const jar = await cookies();
  const token = jar.get(surveyVerificationCookie)?.value;
  const raw = jar.get(surveyDevCodeCookie)?.value;
  if (!token || !raw) return null;

  const [code, sig] = raw.split(".");
  if (!code || !sig || !/^\d{6}$/.test(code)) return null;
  const expected = createHmac("sha256", devOtpSecret())
    .update(`${token}:${code}`)
    .digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? code : null;
}

export const verifiedSurveyFilter = { emailVerifiedAt: { not: null } };

const jakartaDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function surveyVoteKey(email: string, submittedAt: Date) {
  return hashToken(`${email.trim().toLowerCase()}:${jakartaDay.format(submittedAt)}`);
}

export async function currentSurveyVoter() {
  const token = (await cookies()).get(surveySessionCookie)?.value;
  if (!token) return null;
  return prisma.surveySession.findFirst({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    select: { email: true, name: true, verifiedAt: true },
  });
}

export async function currentSurveyVerification() {
  const token = (await cookies()).get(surveyVerificationCookie)?.value;
  if (!token) return null;
  return prisma.surveyVerification.findFirst({
    where: { tokenHash: hashToken(token), usedAt: null, expiresAt: { gt: new Date() } },
    select: { email: true, name: true, attempts: true },
  });
}

export async function getTodaySurveyByEmail(email: string) {
  return prisma.survey.findUnique({
    where: { voteKey: surveyVoteKey(email, new Date()) },
    select: { id: true, service: true, rating: true, createdAt: true },
  });
}

export async function hasEmailVotedToday(email: string) {
  return Boolean(await getTodaySurveyByEmail(email));
}
