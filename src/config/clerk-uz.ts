import type { ClerkProvider } from "@clerk/nextjs";
import type { ComponentProps } from "react";

/** Clerk'da tayyor o'zbekcha tarjima yo'q, shuning uchun kirish oynasida ko'rinadigan matnlar shu yerda. */
export const clerkUz: ComponentProps<typeof ClerkProvider>["localization"] = {
  locale: "uz-UZ",
  socialButtonsBlockButton: "{{provider|titleize}} bilan davom etish",
  dividerText: "yoki",
  formButtonPrimary: "Davom etish",
  formFieldLabel__emailAddress: "Email",
  formFieldInputPlaceholder__emailAddress: "Email manzilingiz",
  signIn: {
    start: {
      title: "Kirish",
      titleCombined: "Kirish",
      subtitle: "Google hisobingiz bilan bir bosishda kiring",
      subtitleCombined: "Google hisobingiz bilan bir bosishda kiring",
      actionText: "Hisobingiz yo'qmi?",
      actionLink: "Ro'yxatdan o'tish",
    },
  },
  signUp: {
    start: {
      title: "Ro'yxatdan o'tish",
      titleCombined: "Ro'yxatdan o'tish",
      subtitle: "Google hisobingiz bilan davom eting",
      subtitleCombined: "Google hisobingiz bilan davom eting",
      actionText: "Hisobingiz bormi?",
      actionLink: "Kirish",
    },
  },
};
