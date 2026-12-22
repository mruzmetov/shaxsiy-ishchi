import "server-only";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Amazon S3. Bucket yopiq: fayl faqat qisqa muddatli imzolangan havola orqali yuklanadi va ochiladi,
 * shuning uchun katta fayllar Vercel funksiyasidan o'tmaydi.
 */
const env = () => ({
  region: process.env.S3_REGION,
  bucket: process.env.S3_BUCKET,
  accessKeyId: process.env.S3_ACCESS_KEY_ID,
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
});

export const s3Enabled = () => Object.values(env()).every(Boolean);

let client: S3Client | undefined;
function s3() {
  const { region, accessKeyId, secretAccessKey } = env();
  if (!s3Enabled()) throw new Error("S3 sozlanmagan");
  return (client ??= new S3Client({
    region,
    credentials: { accessKeyId: accessKeyId!, secretAccessKey: secretAccessKey! },
    // Aks holda SDK imzolangan havolaga bo'sh faylning checksum'ini qo'shadi va yuklash rad etiladi
    requestChecksumCalculation: "WHEN_REQUIRED",
    // Faqat lokal sinov yoki S3'ga mos boshqa ombor uchun
    ...(process.env.S3_ENDPOINT && { endpoint: process.env.S3_ENDPOINT, forcePathStyle: true }),
  }));
}
const Bucket = () => env().bucket!;

/** Yuklash havolasi. Hajm va tur imzoga kiradi: boshqa hajm yoki turdagi faylni S3 qabul qilmaydi. */
export const uploadUrl = (Key: string, mime: string, size: number) =>
  getSignedUrl(s3(), new PutObjectCommand({ Bucket: Bucket(), Key, ContentType: mime, ContentLength: size }), {
    expiresIn: 10 * 60,
    signableHeaders: new Set(["host", "content-type", "content-length"]),
  });

export const downloadUrl = (Key: string, mime: string, disposition: string) =>
  getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: Bucket(),
      Key,
      ResponseContentType: mime,
      ResponseContentDisposition: disposition,
    }),
    { expiresIn: 5 * 60 },
  );

/** Yuklangan faylning haqiqiy hajmi (fayl bo'lmasa xato beradi). */
export async function objectSize(Key: string) {
  return (await s3().send(new HeadObjectCommand({ Bucket: Bucket(), Key }))).ContentLength ?? 0;
}

export const deleteObject = (Key: string) => s3().send(new DeleteObjectCommand({ Bucket: Bucket(), Key }));
