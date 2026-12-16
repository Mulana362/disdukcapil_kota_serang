export const bannerCategories = {
  "hari-nasional": "Hari Nasional",
  "hari-raya": "Hari Raya",
  natal: "Natal",
  "tahun-baru": "Tahun Baru",
  pengumuman: "Pengumuman",
} as const;

export function isBannerCategory(value: string): value is keyof typeof bannerCategories {
  return Object.hasOwn(bannerCategories, value);
}

const bannerDateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function bannerDateInput(date?: Date | null) {
  return date ? bannerDateFormat.format(date).replace(" ", "T") : "";
}

export function parseBannerDate(value: string) {
  if (!value) return null;
  if (!/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    throw new Error("BANNER_SCHEDULE_INVALID");
  }
  const date = new Date(`${value}:00+07:00`);
  if (Number.isNaN(date.valueOf()) || bannerDateInput(date) !== value) {
    throw new Error("BANNER_SCHEDULE_INVALID");
  }
  return date;
}

export type ScheduledBanner = {
  id: number;
  title: string;
  image: string;
  endsAt: number;
};
