"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [show, setShow] = useState(false);

  const field =
    "h-11 w-full rounded-full border border-line-strong bg-white px-5 text-[15px] text-charcoal outline-none transition-colors placeholder:text-charcoal/40 hover:border-sage focus:border-forest focus:ring-2 focus:ring-forest/20";

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="username" className="text-sm font-semibold">نام کاربری</label>
        <input id="username" name="username" type="text" dir="ltr" autoComplete="username" required autoFocus
          defaultValue={state.username} aria-invalid={!!state.error} className={field} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-semibold">رمز عبور</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} dir="ltr" autoComplete="current-password"
            required aria-invalid={!!state.error} className={`${field} ps-12`} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
            className="press absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-full text-charcoal/60 hover:text-forest focus-visible:outline-2 focus-visible:outline-forest">
            {show ? <EyeOff aria-hidden className="size-[18px]" /> : <Eye aria-hidden className="size-[18px]" />}
          </button>
        </div>
      </div>

      <button type="submit" disabled={pending}
        className="press flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-forest text-[15px] font-semibold text-ivory hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-70">
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
        {pending ? "در حال ورود…" : "ورود"}
      </button>
    </form>
  );
}
