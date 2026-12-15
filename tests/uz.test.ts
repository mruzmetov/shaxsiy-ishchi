import { describe, expect, it } from "vitest";
import { parseDemo } from "../src/lib/ai/demo";
import { analyzeUz, isFutureTalk, toLatin } from "../src/lib/ai/uz";
import { pickModel } from "../src/lib/world/models";

describe("toLatin", () => {
  it("kirill → lotin", () => {
    expect(toLatin("Айфон оламан")).toBe("Ayfon olaman");
    expect(toLatin("Ўзбекистон, ғалаба, қишлоқ")).toBe("O'zbekiston, g'alaba, qishloq");
    expect(toLatin("iPhone olaman")).toBe("iPhone olaman");
  });
});

describe("analyzeUz: zamon va mayl", () => {
  it.each([
    ["iPhone 18 Pro Max olaman", "kelajak"],
    ["3 yilda uy quraman", "kelajak"],
    ["iPhone 18 sotib oldim", "otgan"],
    ["Uyimni qurib bitirdim", "otgan"],
    ["React o'rganyapman", "hozir"],
    ["Python ni yaxshi bilaman", "hozir"],
    ["Mening mashinam bor", "hozir"],
    ["Har kuni zalga boraman", "hozir"],
  ])("%s → %s", (s, tense) => expect(analyzeUz(s).tense).toBe(tense));

  it("maqsadim so'zi o'tgan zamon emas", () => {
    expect(analyzeUz("Maqsadim: IELTS 7.5").tense).not.toBe("otgan");
    expect(analyzeUz("Maqsadim: IELTS 7.5").mood).toBe("reja");
  });
  it("orzu mayli", () => {
    expect(analyzeUz("Qani endi Teslam bo'lsa edi").mood).toBe("orzu");
    expect(analyzeUz("Dubayga borishni xohlayman").mood).toBe("orzu");
    expect(analyzeUz("Bir kun o'z uyim bo'ladi").mood).toBe("orzu");
  });
  it("kelajak gapmi", () => {
    expect(isFutureTalk("Yaponiyaga sayohat qilmoqchiman")).toBe(true);
    expect(isFutureTalk("Orzuim amalga oshdi: Yaponiyaga bordim")).toBe(false);
    expect(isFutureTalk("Har kuni zalga boraman")).toBe(false);
  });
});

describe("parseDemo: orzu, maqsad va erishilgan", () => {
  it("istak → orzu (bulutda)", () => {
    expect(parseDemo("Qani endi Teslam bo'lsa edi")[0]).toMatchObject({ type: "orzu" });
    expect(parseDemo("Dubayga borishni xohlayman")[0]).toMatchObject({ type: "orzu" });
  });
  it("muddatli reja → maqsad", () => {
    expect(parseDemo("3 yilda o'z uyimni quraman")[0]).toMatchObject({ type: "maqsad", data: { horizon: "orta" } });
    expect(parseDemo("Ingliz tilini o'rganishim kerak")[0]).toMatchObject({ type: "maqsad" });
  });
  it("narxsiz xarid → erishilgan orzu (yerda)", () => {
    const [i] = parseDemo("Yangi iPhone 18 sotib oldim");
    expect(i).toMatchObject({ type: "orzu", data: { title: "Yangi iPhone 18", achieved: true } });
  });
  it("orzu amalga oshdi", () => {
    const [i] = parseDemo("Orzuim amalga oshdi: Yaponiyaga bordim");
    expect(i).toMatchObject({ type: "orzu", data: { achieved: true } });
    if (i.type === "orzu") expect(i.data.title).toBe("Yaponiyaga");
  });
  it("narxli xarid → xarajat", () => {
    expect(parseDemo("Telefonga 5 mln so'm to'ladim")[0]).toMatchObject({ type: "tranzaksiya", data: { kind: "xarajat" } });
  });
  it("hozirgi o'rganish → ko'nikma, kelajak emas", () => {
    expect(parseDemo("React o'rganyapman")[0]).toMatchObject({ type: "konikma" });
  });
  it("kirillda yozilgan orzu", () => {
    const res = parseDemo("Менинг орзуларим бор: Айфон олиш ва Японияга саёҳат");
    expect(res.map((r) => r.type)).toEqual(["orzu", "orzu"]);
    expect(pickModel(res[0].type === "orzu" ? res[0].data.title : "")).toBe("telefon");
  });
});

describe("pickModel: yangi so'zlar", () => {
  it.each([
    ["Nexia 3 olaman", "mashina"],
    ["Ayfon olaman", "telefon"],
    ["Umraga borish", "samolyot"],
    ["Oliygohga kirish", "diplom"],
    ["iPad olaman", "noutbuk"],
  ])("%s → %s", (s, m) => expect(pickModel(s)).toBe(m));
});

describe("parseDemo: pul", () => {
  it("valyutasiz katta son ham pul", () => {
    expect(parseDemo("Bankka 1000000 qo'ydim omonat")[0]).toMatchObject({ type: "omonat", data: { amount: 1_000_000 } });
  });
  it("model raqami pul emas", () => {
    expect(parseDemo("iPhone 18 olaman")[0].type).not.toBe("tranzaksiya");
  });
});

describe("parseDemo: toza nomlar", () => {
  const title = (s: string) => {
    const [i] = parseDemo(s);
    return i && "title" in i.data ? i.data.title : undefined;
  };
  it.each([
    ["3 yilda o'z uyimni quraman", "O'z uyimni qurish"],
    ["Yaponiyaga sayohat qilmoqchiman", "Yaponiyaga sayohat"],
    ["Qani endi Teslam bo'lsa edi", "Tesla"],
    ["iPhone 18 Pro Max olaman", "iPhone 18 Pro Max"],
    ["Kelasi yil Koreyaga boraman", "Koreyaga borish"],
  ])("%s → %s", (s, t) => expect(title(s)).toBe(t));
});
