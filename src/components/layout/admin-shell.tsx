"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { logout } from "@/app/login/actions";
import { BrandMark } from "@/components/ui/brand";
import { NAV_ITEMS } from "./nav-config";

const ROW = 40; // item height (px)
const GAP = 4; // gap between items (px)

/** Nav with a single highlight pill that glides to the hovered (or active) item. */
function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const [hover, setHover] = useState<number | null>(null);
  const activeIdx = NAV_ITEMS.findIndex(({ href }) => (href === "/admin" ? pathname === href : pathname.startsWith(href)));
  const idx = hover ?? activeIdx;

  return (
    <nav className="relative flex flex-col px-3" style={{ gap: GAP }} onMouseLeave={() => setHover(null)}>
      {idx >= 0 && (
        <span
          aria-hidden
          className="absolute inset-x-3 top-0 rounded-full bg-white/12 transition-transform duration-300 ease-[var(--ease-out)]"
          style={{ height: ROW, transform: `translateY(${idx * (ROW + GAP)}px)` }}
        />
      )}
      {NAV_ITEMS.map(({ href, label, icon: Icon }, i) => {
        const active = i === activeIdx;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-current={active ? "page" : undefined}
            style={{ height: ROW }}
            className={`press relative z-10 flex items-center gap-3 rounded-full px-4 text-sm font-medium outline-offset-0 focus-visible:outline-white/70 ${i === idx ? "text-white" : "text-white/65"}`}
          >
            <Icon aria-hidden className={`size-[18px] transition-colors ${active ? "text-gold" : ""}`} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-6 py-7 text-white">
      <BrandMark className="size-9 text-ivory" />
      <span dir="ltr" className="text-xl font-bold tracking-wide">HorseTelex</span>
    </div>
  );
}

function SignOut() {
  return (
    <form action={logout} className="mt-auto px-3 pb-4">
      <button type="submit" className="press flex h-10 w-full cursor-pointer items-center gap-3 rounded-full px-4 text-sm font-medium text-white/65 hover:bg-white/8 hover:text-white focus-visible:outline-white/70">
        <LogOut aria-hidden className="size-[18px]" />
        Sign out
      </button>
    </form>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <Brand />
      <Suspense fallback={null}>
        <Nav onNavigate={onNavigate} />
      </Suspense>
      <SignOut />
    </>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>(".spotlight");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--x", `${e.clientX - r.left}px`);
      el.style.setProperty("--y", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => document.removeEventListener("pointermove", move);
  }, []);
  return (
    <div className="dotted min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      {/* Floating, concentric sidebar panel */}
      <aside className="hidden p-3 lg:block">
        <div className="sticky top-3 flex h-[calc(100dvh-1.5rem)] flex-col overflow-y-auto rounded-3xl bg-forest">
          <SidebarBody />
        </div>
      </aside>

      <div className="min-w-0 overflow-x-clip">
        <header className="glass sticky top-0 z-30 flex items-center gap-3 rounded-none border-x-0 border-t-0 px-4 py-3 lg:hidden">
          <button aria-label="Open menu" onClick={() => setOpen(true)} className="press grid size-10 cursor-pointer place-items-center rounded-full hover:bg-soft">
            <Menu aria-hidden className="size-5" />
          </button>
          <span className="flex items-center gap-2 text-lg font-bold text-forest">
            <BrandMark className="size-7 text-forest" />
            <span dir="ltr">HorseTelex</span>
          </span>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Main menu">
          <div className="absolute inset-0 bg-charcoal/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-3 start-3 flex w-64 flex-col overflow-y-auto rounded-3xl bg-forest">
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="press absolute end-3 top-5 grid size-9 cursor-pointer place-items-center rounded-full text-white/70 hover:bg-white/10">
              <X aria-hidden className="size-5" />
            </button>
            <SidebarBody onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </div>
  );
}
