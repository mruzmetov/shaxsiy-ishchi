"use client";

import { useRef, useState, useTransition } from "react";
import { FILE_TYPES, formatBytes, isAllowedType, MAX_FILE_BYTES } from "@/config/fayllar";
import { finishUpload, startUpload } from "./actions";

async function upload(file: File): Promise<string | undefined> {
  // Serverdagi tekshiruvning tezkor nusxasi: noto'g'ri fayl uchun so'rov yuborilmaydi
  if (!isAllowedType(file.type)) return "bu turdagi fayl qo'llab-quvvatlanmaydi";
  if (file.size > MAX_FILE_BYTES) return `hajmi ${formatBytes(MAX_FILE_BYTES)} dan katta`;
  const start = await startUpload({ name: file.name, mime: file.type, size: file.size });
  if ("error" in start) return start.error;
  const res = await fetch(start.url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
  if (!res.ok) return "ombor faylni qabul qilmadi";
  return (await finishUpload(start.id)).error;
}

export function Uploader() {
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [current, setCurrent] = useState("");
  const [pending, startTransition] = useTransition();

  const onChange = (list: FileList | null) => {
    const chosen = [...(list ?? [])];
    if (!chosen.length) return;
    setErrors([]);
    startTransition(async () => {
      for (const file of chosen) {
        setCurrent(file.name);
        const error = await upload(file).catch(() => "internet yoki ombor bilan aloqa uzildi");
        if (error) setErrors((e) => [...e, `${file.name}: ${error}`]);
      }
      if (input.current) input.current.value = "";
    });
  };

  return (
    <div className="grid gap-3">
      <label className="grid gap-1 text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">Fayl tanlang</span>
        <input
          ref={input}
          type="file"
          multiple
          disabled={pending}
          accept={Object.keys(FILE_TYPES).join(",")}
          onChange={(e) => onChange(e.target.files)}
          className="w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-3 file:py-2 file:font-medium file:text-white disabled:opacity-50"
        />
      </label>
      <p className="text-xs text-zinc-500">Rasm, PDF, Word, Excel, matn. Har biri {formatBytes(MAX_FILE_BYTES)} gacha.</p>
      {pending && (
        <p role="status" className="truncate text-sm text-zinc-500">
          Yuklanmoqda: {current}
        </p>
      )}
      {errors.map((e) => (
        <p key={e} role="alert" className="text-sm break-words text-red-600">
          {e}
        </p>
      ))}
    </div>
  );
}
