import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

// ログイン必須。未認証は /login へリダイレクト。
// /login・認証API・静的アセットは matcher で除外している。
export async function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = await verifySessionToken(token);

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const from = request.nextUrl.pathname + request.nextUrl.search;
    if (from && from !== "/") url.searchParams.set("from", from);
    // API 呼び出しには 401 を返す(リダイレクトHTMLを返さない)
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
    }
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // /login, /api/login, /api/logout, 静的アセットは除外
  matcher: [
    "/((?!login|api/login|api/logout|_next/static|_next/image|favicon.ico|robots.txt).*)",
  ],
};
