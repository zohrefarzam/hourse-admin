import { CollectIcon, HorseIcon, OverviewIcon, PedigreeIcon, StudbookIcon, type NavIcon } from "./nav-icons";

export type NavItem = { href: string; label: string; icon: NavIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "نمای کلی", icon: OverviewIcon },
  { href: "/admin/horses", label: "اسب‌ها", icon: HorseIcon },
  { href: "/admin/studbooks", label: "دفترهای نژاد", icon: StudbookIcon },
  { href: "/admin/breeding", label: "اصلاح نژاد", icon: PedigreeIcon },
  { href: "/admin/pipeline", label: "جمع‌آوری داده", icon: CollectIcon },
];
