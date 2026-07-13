import { NextResponse } from "next/server";
import {
  verifyCredentials,
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    /* noop */
  }
  const username = String(body?.username ?? "");
  const password = String(body?.password ?? "");

  if (!verifyCredentials(username, password)) {
    return NextResponse.json(
      { error: "ユーザー名またはパスワードが違います" },
      { status: 401 }
    );
  }

  const token = await createSessionToken(username);
  const res = NextResponse.json({ ok: true, username });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}
