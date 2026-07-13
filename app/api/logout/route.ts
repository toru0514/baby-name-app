import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

function clear(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

// POST: fetch からのログアウト
export async function POST() {
  return clear(NextResponse.json({ ok: true }));
}

// GET: リンクからのログアウト(→ /login へ)
export async function GET(request: Request) {
  const url = new URL("/login", request.url);
  return clear(NextResponse.redirect(url));
}
