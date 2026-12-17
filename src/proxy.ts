import { NextResponse, type NextRequest } from "next/server";

/**
 * Tezkor tekshiruv: sessiya cookie'si bo'lmasa panelga kiritmaydi.
 * Haqiqiy tekshiruv (sessiya bazada bormi, muddati o'tmaganmi) har bir
 * sahifa va server action ichida requireUser() orqali bajariladi.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("sid")) {
    return NextResponse.redirect(new URL("/kirish", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/panel/:path*", "/olam/:path*"] };
