export const formatMoney = (value: number | string, currency = "UZS") =>
  `${new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;

export const formatDate = (value: string | Date) =>
  new Intl.DateTimeFormat("uz-UZ", { dateStyle: "medium" }).format(
    typeof value === "string" ? new Date(value) : value,
  );

export const formatDateTime = (value: Date) =>
  new Intl.DateTimeFormat("uz-UZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tashkent",
  }).format(value);

export const todayISO = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(new Date());
