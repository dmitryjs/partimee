import { type NextRequest, NextResponse } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

function buildLoginRedirect(request: NextRequest, sessionResponse: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";

  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  if (nextPath.startsWith("/") && !nextPath.startsWith("//")) {
    url.searchParams.set("next", nextPath);
  }

  const redirectResponse = NextResponse.redirect(url);
  sessionResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie.name, cookie.value);
  });

  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  const { response, hasUser } = await updateSession(request);

  if (request.nextUrl.pathname.startsWith("/admin") && !hasUser) {
    return buildLoginRedirect(request, response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
