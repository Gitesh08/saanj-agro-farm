import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASS,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (email !== DEMO_ADMIN_EMAIL || password !== DEMO_ADMIN_PASS) {
      return NextResponse.json(
        { error: "Invalid demo credentials. Use devendra@saanj.in / saanj2026." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, "authenticated", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
