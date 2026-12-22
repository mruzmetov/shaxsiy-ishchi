/** Fayllar bo'limi sozlamalari: server ham, brauzer ham shu qiymatlardan foydalanadi. */
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_USER_BYTES = 500 * 1024 * 1024;

/** Ruxsat etilgan turlar. HTML va SVG ataylab yo'q: ular ichida skript bo'lishi mumkin. */
export const FILE_TYPES: Record<string, { label: string; inline?: boolean }> = {
  "image/jpeg": { label: "Rasm", inline: true },
  "image/png": { label: "Rasm", inline: true },
  "image/webp": { label: "Rasm", inline: true },
  "image/gif": { label: "Rasm", inline: true },
  "image/heic": { label: "Rasm" },
  "application/pdf": { label: "PDF", inline: true },
  "application/msword": { label: "Word" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { label: "Word" },
  "application/vnd.ms-excel": { label: "Excel" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { label: "Excel" },
  "text/plain": { label: "Matn" },
  "text/csv": { label: "CSV" },
};

export const isAllowedType = (mime: string) => Object.hasOwn(FILE_TYPES, mime);

export const formatBytes = (n: number) =>
  n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;

/** Content-Disposition sarlavhasi: nomdagi maxsus belgilar sarlavhani buzmaydi. */
export function contentDisposition(name: string, inline: boolean) {
  const ascii = name.replace(/[^\w.\- ]/g, "_");
  const utf8 = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}
