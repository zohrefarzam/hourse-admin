import { CollectIcon, HorseIcon, OverviewIcon, PedigreeIcon, StudbookIcon, type NavIcon } from "./nav-icons";

export type NavItem = { href: string; label: string; icon: NavIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: OverviewIcon },
  { href: "/admin/horses", label: "Horses", icon: HorseIcon },
  { href: "/admin/studbooks", label: "Studbooks", icon: StudbookIcon },
  { href: "/admin/breeding", label: "Breeding", icon: PedigreeIcon },
  { href: "/admin/pipeline", label: "Data collection", icon: CollectIcon },
];
