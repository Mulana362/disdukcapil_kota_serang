import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const accountUsername = "disdukcapilkotaserang";
export const officialInstagramUrl = `https://www.instagram.com/${accountUsername}/`;

const graphHost = "https://graph.instagram.com";
const defaultGraphVersion = "v27.0";
const refreshInterval = 15 * 60 * 1000;
const pageSize = 25;
const maximumPages = 3;
const childFields = "id,media_type,media_url,thumbnail_url";
const mediaFields = `${childFields},caption,permalink,timestamp,children.limit(50){${childFields}}`;

const mediaSchema = z.object({
  id: z.string(),
  type: z.enum(["IMAGE", "VIDEO", "CAROUSEL_ALBUM"]),
  mediaUrl: z.string().nullable(),
  thumbnailUrl: z.string().nullable(),
});

const postSchema = mediaSchema.extend({
  permalink: z.string(),
  caption: z.string(),
  timestamp: z.string(),
  children: z.array(mediaSchema),
});

const cacheSchema = z.object({
  posts: z.array(postSchema),
  lastAttemptAt: z.string().nullable(),
  lastSuccessAt: z.string().nullable(),
  message: z.string().nullable(),
});

export type InstagramMedia = z.infer<typeof mediaSchema>;
export type InstagramPost = z.infer<typeof postSchema>;

export type InstagramStatus = {
  state: "not_configured" | "pending" | "connected" | "error";
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  message: string | null;
};

export type InstagramFeed = {
  posts: InstagramPost[];
  profileUrl: string;
  status: InstagramStatus;
};

type FeedCache = z.infer<typeof cacheSchema>;
type InstagramConfig = { token: string; version: string; accountId?: string };

const graphId = z
  .union([z.string().regex(/^\d{1,40}$/), z.number().int().positive()])
  .transform(String);

const profileSchema = z.object({ user_id: graphId, username: z.string() });
const graphPageSchema = z.object({
  data: z.array(z.unknown()),
  paging: z
    .object({ next: z.string().optional(), cursors: z.object({ after: z.string().optional() }).optional() })
    .optional(),
});

const graphMediaSchema = z.object({
  id: graphId,
  media_type: mediaSchema.shape.type,
  media_url: z.string().nullish(),
  thumbnail_url: z.string().nullish(),
});

const graphPostSchema = graphMediaSchema.extend({
  permalink: z.string(),
  caption: z.string().nullish(),
  timestamp: z.string(),
  children: z.object({ data: z.array(z.unknown()) }).nullish(),
});

const graphErrorSchema = z.object({ error: z.object({ code: z.number().optional() }) });

const emptyCache: FeedCache = {
  posts: [],
  lastAttemptAt: null,
  lastSuccessAt: null,
  message: null,
};

const runtime = globalThis as typeof globalThis & {
  instagramSync?: Promise<InstagramFeed>;
  instagramMemoryCache?: FeedCache;
};

class InstagramSyncError extends Error {}

function getConfig(): InstagramConfig | null {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  const version = process.env.INSTAGRAM_GRAPH_API_VERSION?.trim() || defaultGraphVersion;
  const accountId = process.env.INSTAGRAM_ACCOUNT_ID?.trim() || undefined;

  if (!token) return null;

  if (/\s/.test(token) || !/^v\d{1,2}\.\d+$/.test(version) || (accountId && !/^\d{1,40}$/.test(accountId))) {
    throw new InstagramSyncError("Periksa pengaturan token, versi API, atau ID akun Instagram di server.");
  }
  return { token, version, accountId };
}

function cachePath() {
  return join(process.cwd(), "storage", "instagram");
}

async function readCache(): Promise<FeedCache> {
  try {
    const file = await readFile(join(cachePath(), "feed.json"), "utf8");
    const disk = cacheSchema.parse(JSON.parse(file));
    const memory = runtime.instagramMemoryCache;
    return memory && (memory.lastAttemptAt ?? "") > (disk.lastAttemptAt ?? "") ? memory : disk;
  } catch {
    return runtime.instagramMemoryCache ?? emptyCache;
  }
}

async function writeCache(cache: FeedCache) {
  const directory = cachePath();
  const temporary = join(directory, `${randomUUID()}.tmp`);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  try {
    await writeFile(temporary, JSON.stringify(cache), { mode: 0o600, flag: "wx" });
    await rename(temporary, join(directory, "feed.json"));
  } finally {
    await rm(temporary, { force: true });
  }
}

function safeHttpsUrl(value: string | null | undefined, allowed: (hostname: string) => boolean) {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || !allowed(url.hostname)) {
      return null;
    }
    if (url.searchParams.has("access_token")) url.searchParams.delete("access_token");
    return url.href;
  } catch {
    return null;
  }
}

function mediaUrl(value: string | null | undefined) {
  return safeHttpsUrl(value, (hostname) => /(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(hostname));
}

function postPermalink(value: string) {
  const safeUrl = safeHttpsUrl(value, (hostname) => /^(www\.)?instagram\.com$/.test(hostname));
  if (!safeUrl) return null;
  const url = new URL(safeUrl);
  if (!/^\/(?:[A-Za-z0-9_.]+\/)?(?:p|reel|reels|tv)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return null;
  return `https://www.instagram.com${url.pathname}`;
}

function normalizeMedia(media: z.infer<typeof graphMediaSchema>): InstagramMedia {
  return {
    id: media.id,
    type: media.media_type,
    mediaUrl: mediaUrl(media.media_url),
    thumbnailUrl: mediaUrl(media.thumbnail_url),
  };
}

function normalizePost(value: unknown): InstagramPost | null {
  const parsed = graphPostSchema.safeParse(value);
  if (!parsed.success) return null;

  const post = parsed.data;
  const permalink = postPermalink(post.permalink);
  const timestamp = Date.parse(post.timestamp);
  if (!permalink || !Number.isFinite(timestamp)) return null;

  const children = (post.children?.data ?? []).flatMap((item) => {
    const media = graphMediaSchema.safeParse(item);
    return media.success ? [normalizeMedia(media.data)] : [];
  });

  return {
    ...normalizeMedia(post),
    permalink,
    timestamp: new Date(timestamp).toISOString(),
    caption: post.caption ?? "",
    children,
  };
}

function graphError(code?: number) {
  if (code === 190 || code === 102) return "Token Instagram ditolak atau sudah kedaluwarsa. Perbarui token di server.";
  if (code === 10 || code === 200) return "Meta menolak izin membaca media. Periksa izin instagram_business_basic.";
  if (code === 4 || code === 17 || code === 32 || code === 613) return "Batas permintaan Meta tercapai. Coba lagi setelah beberapa saat.";
  return "Meta tidak dapat menyinkronkan publikasi. Periksa konfigurasi akun dan coba lagi.";
}

async function graphGet(config: InstagramConfig, path: string, parameters: Record<string, string>, signal: AbortSignal) {
  const url = new URL(`/${config.version}/${path}`, graphHost);
  url.search = new URLSearchParams(parameters).toString();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${config.token}` },
    cache: "no-store",
    redirect: "error",
    signal,
  });
  const body: unknown = await response.json();
  const problem = graphErrorSchema.safeParse(body);
  if (!response.ok || problem.success) {
    throw new InstagramSyncError(graphError(problem.success ? problem.data.error.code : undefined));
  }
  return body;
}

async function fetchPosts(config: InstagramConfig) {
  const signal = AbortSignal.timeout(8000);
  const profileBody = await graphGet(config, "me", { fields: "user_id,username" }, signal);
  const profileEnvelope = z.object({ data: z.array(profileSchema).length(1) }).safeParse(profileBody);
  const profile = profileEnvelope.success ? profileEnvelope.data.data[0] : profileSchema.parse(profileBody);
  if (profile.username.toLowerCase() !== accountUsername || (config.accountId && config.accountId !== profile.user_id)) {
    throw new InstagramSyncError("Token belum terhubung ke akun resmi @disdukcapilkotaserang.");
  }

  const posts = new Map<string, InstagramPost>();
  let hasPosts = false;
  let after: string | undefined;
  for (let page = 0; page < maximumPages; page += 1) {
    const parameters = { fields: mediaFields, limit: String(pageSize), ...(after ? { after } : {}) };
    const result = graphPageSchema.parse(await graphGet(config, `${profile.user_id}/media`, parameters, signal));
    hasPosts ||= result.data.length > 0;
    for (const item of result.data) {
      const post = normalizePost(item);
      if (post) posts.set(post.id, post);
    }
    const next = result.paging?.next && result.paging.cursors?.after;
    if (!next || next === after) break;
    after = next;
  }
  if (hasPosts && !posts.size) {
    throw new InstagramSyncError("Meta mengembalikan publikasi dalam format yang tidak dapat ditampilkan.");
  }
  return [...posts.values()]
    .sort((left, right) => right.timestamp.localeCompare(left.timestamp))
    .slice(0, pageSize * maximumPages);
}

function toFeed(cache: FeedCache, state: InstagramStatus["state"], message = cache.message): InstagramFeed {
  return {
    posts: cache.posts,
    profileUrl: officialInstagramUrl,
    status: { state, lastAttemptAt: cache.lastAttemptAt, lastSuccessAt: cache.lastSuccessAt, message },
  };
}

function connection(cache: FeedCache) {
  try {
    if (!getConfig()) {
      return toFeed(
        cache,
        "not_configured",
        "Integrasi otomatis Instagram ditunda karena akses API resmi Dinas (@disdukcapilkotaserang) belum tersedia. Publikasi Galeri Infografis dikelola melalui unggahan manual CMS.",
      );
    }
  } catch (error) {
    return toFeed(cache, "error", error instanceof InstagramSyncError ? error.message : null);
  }
  return toFeed(cache, cache.message ? "error" : cache.lastSuccessAt ? "connected" : "pending");
}

async function synchronize(config: InstagramConfig, previous: FeedCache) {
  const lastAttemptAt = new Date().toISOString();
  let cache: FeedCache;

  try {
    const posts = await fetchPosts(config);
    cache = { posts, lastAttemptAt, lastSuccessAt: new Date().toISOString(), message: null };
  } catch (error) {
    const message = error instanceof InstagramSyncError ? error.message : "Tidak dapat menghubungi Meta atau membaca responsnya.";
    const latest = await readCache();
    cache = (latest.lastSuccessAt ?? "") > (previous.lastSuccessAt ?? "")
      ? { ...latest, lastAttemptAt, message }
      : { ...previous, lastAttemptAt, message };
  }

  try {
    await writeCache(cache);
    runtime.instagramMemoryCache = undefined;
  } catch {
    cache.message ||= "Publikasi tersinkron di sesi ini. Server gagal menyimpan cache Instagram.";
    runtime.instagramMemoryCache = cache;
  }
  return connection(cache);
}

export async function getInstagramStatus(): Promise<InstagramStatus> {
  return connection(await readCache()).status;
}

export async function syncInstagramFeed(): Promise<InstagramFeed> {
  if (runtime.instagramSync) return runtime.instagramSync;
  const cache = await readCache();
  if (runtime.instagramSync) return runtime.instagramSync;

  let config: InstagramConfig | null;
  try {
    config = getConfig();
  } catch {
    return connection(cache);
  }
  if (!config) return connection(cache);

  runtime.instagramSync = synchronize(config, cache);
  try {
    return await runtime.instagramSync;
  } finally {
    runtime.instagramSync = undefined;
  }
}

export async function getInstagramFeed(): Promise<InstagramFeed> {
  const cache = await readCache();
  if (Date.now() - Date.parse(cache.lastAttemptAt ?? "") < refreshInterval) return connection(cache);
  return syncInstagramFeed();
}
