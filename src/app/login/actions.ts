"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL_S, createToken, credentialsMatch } from "@/lib/session";

export type LoginState = { error?: string; username?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
    return { error: "ورود روی این سرور پیکربندی نشده است (ADMIN_USERNAME و ADMIN_PASSWORD تنظیم نشده‌اند).", username };
  }
  if (!credentialsMatch(username, password)) {
    return { error: "نام کاربری یا رمز عبور درست نیست.", username };
  }

  (await cookies()).set(SESSION_COOKIE, await createToken(), {
    httpOnly: true,
    sameSite: "lax",
    // Browsers drop Secure cookies on plain-HTTP LAN addresses; mark Secure only when served over HTTPS.
    secure: (await headers()).get("x-forwarded-proto")?.includes("https") ?? false,
    path: "/",
    maxAge: SESSION_TTL_S,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
