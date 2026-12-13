import type { Metadata } from "next";
import { BrandMark } from "@/components/ui/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "ورود · پنل مدیریت HorseTelex" };

export default function LoginPage() {
  return (
    <main className="dotted relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden className="beam pointer-events-none absolute inset-x-0 -top-48 mx-auto h-[40rem] w-[min(64rem,160%)]" />
      <div className="page-enter relative w-full max-w-[420px]">
        <div className="mb-8 text-center">
          <BrandMark className="mx-auto mb-3 size-16 text-forest" />
          <p className="text-4xl font-bold text-forest" dir="ltr">HorseTelex</p>
          <p className="mt-1 text-sm font-semibold text-gold-ink">پنل مدیریت</p>
        </div>
        <div className="glass rounded-3xl p-7 sm:p-9">
          <h1 className="text-xl font-bold">ورود</h1>
          <p className="mb-6 mt-1 text-sm text-charcoal/70">برای دسترسی به پنل مدیریت، اطلاعات حساب خود را وارد کنید.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
