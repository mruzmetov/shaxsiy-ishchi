import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPrivate = (path: string) => /^\/(panel|olam)(\/|$)/.test(path);

/**
 * Clerk sessiyasini o'qiydi va kirmagan foydalanuvchini /kirish ga yuboradi (tezkor tekshiruv).
 * Haqiqiy himoya har bir sahifa va server action ichida requireUser() orqali bajariladi.
 */
export default clerkMiddleware(async (auth, request) => {
  if (!isPrivate(request.nextUrl.pathname)) return;
  const { userId } = await auth();
  if (!userId) return NextResponse.redirect(new URL("/kirish", request.url));
});

export const config = {
  matcher: [
    // Next.js ichki fayllari va statik fayllardan tashqari hamma sahifa
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
