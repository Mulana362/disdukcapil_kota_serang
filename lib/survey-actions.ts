"use server";

import { randomBytes, randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hashToken } from "./auth";
import { prisma } from "./prisma";
import {
  currentSurveyVoter,
  getSurveyCookieOptions,
  hasEmailVotedToday,
  isSurveyDevSimulationActive,
  signDevSurveyOtp,
  surveyDevCodeCookie,
  surveySessionCookie,
  surveySessionSeconds,
  surveyVerificationAttempts,
  surveyVerificationCookie,
  surveyVerificationMinutes,
  surveyVoteKey,
} from "./survey";
import { sendSurveyCode, type SurveyMailDelivery } from "./survey-mail";
import { invalidateDataCache } from "./data";

const emailAddress = z.email().max(191);
const codeResendDelay = 15_000;
const newToken = () => randomBytes(32).toString("hex");
const verificationCodeHash = (token: string, code: string) => hashToken(`${token}:${code}`);

function isDuplicateError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const rec = error as { code?: unknown; errno?: unknown; message?: unknown };
  if (rec.code === "P2002" || rec.code === "ER_DUP_ENTRY" || rec.errno === 1062) {
    return true;
  }
  const msg = typeof rec.message === "string" ? rec.message : "";
  return /Unique constraint|Duplicate entry/i.test(msg);
}

function isRedirectError(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === "object" &&
      "digest" in err &&
      String((err as { digest?: string }).digest).startsWith("NEXT_REDIRECT"),
  );
}

function text(form: FormData, field: string, max: number) {
  const value = form.get(field);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function surveyLoginAction(form: FormData) {
  const email = text(form, "email", 192).toLowerCase();
  const name = text(form, "name", 120);
  if (name.length < 2 || !emailAddress.safeParse(email).success) {
    redirect("/survei?auth_error=email");
  }

  const token = newToken();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const sentAt = new Date();
  const data = {
    email,
    name,
    tokenHash: hashToken(token),
    codeHash: verificationCodeHash(token, code),
    expiresAt: new Date(sentAt.getTime() + surveyVerificationMinutes * 60_000),
    sentAt,
  };

  let delivery: SurveyMailDelivery | null = null;
  try {
    await Promise.all([
      prisma.surveyVerification.deleteMany({ where: { expiresAt: { lte: sentAt } } }),
      prisma.surveySession.deleteMany({ where: { expiresAt: { lte: sentAt } } }),
    ]);

    const existing = await prisma.surveyVerification.findUnique({
      where: { email },
      select: { sentAt: true, usedAt: true, expiresAt: true },
    });

    if (
      existing &&
      !existing.usedAt &&
      existing.expiresAt > sentAt &&
      sentAt.getTime() - existing.sentAt.getTime() < codeResendDelay
    ) {
      redirect("/survei?auth_error=wait");
    }

    await prisma.surveyVerification.upsert({
      where: { email },
      create: data,
      update: { ...data, attempts: 0, usedAt: null },
    });
  } catch (err) {
    if (isRedirectError(err)) throw err;
    console.error("Gagal menyimpan verifikasi survei ke database:", err);
    redirect("/survei?auth_error=db");
  }

  try {
    delivery = await sendSurveyCode(email, code);
  } catch (err) {
    console.error("Gagal mengirim kode verifikasi survei:", err);
    await prisma.surveyVerification
      .deleteMany({ where: { tokenHash: data.tokenHash } })
      .catch(() => undefined);
    redirect("/survei?auth_error=send");
  }

  const jar = await cookies();
  const rootOpts = await getSurveyCookieOptions("/");
  const legacyOpts = await getSurveyCookieOptions("/survei");
  jar.set(surveyVerificationCookie, "", { ...legacyOpts, maxAge: 0, expires: new Date(0) });
  jar.set(surveyVerificationCookie, token, { ...rootOpts, expires: data.expiresAt });
  if (delivery?.mode === "dev" && isSurveyDevSimulationActive()) {
    jar.set(surveyDevCodeCookie, signDevSurveyOtp(token, delivery.code), {
      ...rootOpts,
      expires: data.expiresAt,
    });
  } else {
    jar.set(surveyDevCodeCookie, "", { ...rootOpts, maxAge: 0, expires: new Date(0) });
  }
  revalidatePath("/survei");
  redirect("/survei?code_sent=1");
}

export async function verifySurveyEmail(form: FormData) {
  const jar = await cookies();
  const token = jar.get(surveyVerificationCookie)?.value;
  const code = text(form, "code", 7);
  if (!token || !/^\d{6}$/.test(code)) redirect("/survei?auth_error=code");

  const now = new Date();
  const eligible = {
    tokenHash: hashToken(token),
    usedAt: null,
    expiresAt: { gt: now },
    attempts: { lt: surveyVerificationAttempts },
  };
  const sessionToken = newToken();
  const sessionExpiry = new Date(now.getTime() + surveySessionSeconds * 1_000);
  let verified = false;

  try {
    const codeHash = verificationCodeHash(token, code);
    verified = await prisma.$transaction(async (tx) => {
      const claimed = await tx.surveyVerification.updateMany({
        where: { ...eligible, codeHash },
        data: { usedAt: now, codeHash: "" },
      });
      if (!claimed.count) {
        await tx.surveyVerification.updateMany({
          where: { ...eligible, codeHash: { not: codeHash } },
          data: { attempts: { increment: 1 } },
        });
        return false;
      }

      const { email, name } = await tx.surveyVerification.findUniqueOrThrow({
        where: { tokenHash: eligible.tokenHash },
        select: { email: true, name: true },
      });
      await tx.surveySession.create({
        data: {
          tokenHash: hashToken(sessionToken), email, name, verifiedAt: now, expiresAt: sessionExpiry,
        },
      });
      return true;
    });
  } catch {
    redirect("/survei?auth_error=db");
  }
  if (!verified) redirect("/survei?auth_error=code");

  const rootOpts = await getSurveyCookieOptions("/");
  const legacyOpts = await getSurveyCookieOptions("/survei");
  jar.set(surveyVerificationCookie, "", { ...rootOpts, maxAge: 0, expires: new Date(0) });
  jar.set(surveyVerificationCookie, "", { ...legacyOpts, maxAge: 0, expires: new Date(0) });
  jar.set(surveyDevCodeCookie, "", { ...rootOpts, maxAge: 0, expires: new Date(0) });
  jar.set(surveySessionCookie, "", { ...legacyOpts, maxAge: 0, expires: new Date(0) });
  jar.set(surveySessionCookie, sessionToken, { ...rootOpts, expires: sessionExpiry });
  revalidatePath("/survei");
  redirect("/survei?verified=1");
}

export async function surveyLogoutAction() {
  const jar = await cookies();
  const token = jar.get(surveySessionCookie)?.value;
  const pendingToken = jar.get(surveyVerificationCookie)?.value;
  const rootOpts = await getSurveyCookieOptions("/");
  const legacyOpts = await getSurveyCookieOptions("/survei");
  let revoked = true;
  try {
    await Promise.all([
      token
        ? prisma.surveySession.deleteMany({ where: { tokenHash: hashToken(token) } })
        : Promise.resolve(),
      pendingToken
        ? prisma.surveyVerification.deleteMany({ where: { tokenHash: hashToken(pendingToken) } })
        : Promise.resolve(),
    ]);
  } catch {
    revoked = false;
  } finally {
    for (const opts of [rootOpts, legacyOpts]) {
      jar.set(surveySessionCookie, "", { ...opts, maxAge: 0, expires: new Date(0) });
      jar.set(surveyVerificationCookie, "", { ...opts, maxAge: 0, expires: new Date(0) });
      jar.set(surveyDevCodeCookie, "", { ...opts, maxAge: 0, expires: new Date(0) });
    }
  }
  revalidatePath("/survei");
  redirect(revoked ? "/survei?logged_out=1" : "/survei?auth_error=logout");
}

export async function submitSurvey(form: FormData) {
  const rating = Number(text(form, "rating", 8));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) redirect("/survei?error=rating");

  const voter = await currentSurveyVoter().catch(() => redirect("/survei?error=db"));
  if (!voter) redirect("/survei?auth_error=required");

  const alreadyVoted = await hasEmailVotedToday(voter.email).catch(() => false);
  if (alreadyVoted) redirect("/survei?already=1");

  const now = new Date();
  let savedId = 0;
  try {
    const saved = await prisma.$transaction(async (tx) => {
      const survey = await tx.survey.create({
        data: {
          rating,
          voteKey: surveyVoteKey(voter.email, now),
          email: voter.email.trim().toLowerCase(),
          name: voter.name,
          service: text(form, "serviceName", 120) || "Pelayanan Umum",
          comment: text(form, "comment", 300),
          emailVerifiedAt: voter.verifiedAt,
          createdAt: now,
        },
      });
      await tx.auditLog.create({
        data: {
          action: "SURVEY_SUBMIT",
          detail: `${voter.name} (${voter.email}) menilai ${rating}/5`,
        },
      });
      return survey;
    });
    savedId = saved.id;
  } catch (error) {
    if (isDuplicateError(error)) redirect("/survei?already=1");
    console.error("Gagal menyimpan hasil survei:", error);
    redirect("/survei?error=db");
  }
  if (!savedId) redirect("/survei?error=db");

  invalidateDataCache();
  revalidatePath("/survei");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/survei");
  revalidatePath("/admin/audit");
  redirect("/survei?ok=1");
}
