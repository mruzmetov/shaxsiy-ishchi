import { describe, expect, it } from "vitest";
import { contentDisposition, isAllowedType } from "@/config/fayllar";

describe("fayllar", () => {
  it("skript bo'lishi mumkin bo'lgan turlarni rad etadi", () => {
    expect(isAllowedType("application/pdf")).toBe(true);
    for (const t of ["text/html", "image/svg+xml", "", "constructor"]) expect(isAllowedType(t)).toBe(false);
  });

  it("fayl nomi sarlavhani buza olmaydi", () => {
    const h = contentDisposition('chek "1"\r\nX-Evil: 1; o\'zbekcha.pdf', false);
    expect(h).not.toMatch(/[\r\n]/);
    expect(h.match(/"/g)).toHaveLength(2);
    expect(h).toMatch(/^attachment; filename="chek _1___X-Evil_ 1_ o_zbekcha\.pdf"; filename\*=UTF-8''chek%20%221%22%0D%0A/);
  });
});
