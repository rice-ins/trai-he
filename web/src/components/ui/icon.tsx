import {
  Award,
  BadgeCheck,
  CalendarCheck,
  Clock,
  FileCheck,
  Globe,
  GraduationCap,
  Handshake,
  Headset,
  HeartHandshake,
  IdCard,
  Languages,
  Megaphone,
  Plane,
  Route,
  School,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * Ánh xạ tên icon trong content/*.json → component icon.
 * Thêm icon mới: thêm vào đây và vào src/lib/constants/icon-options.ts.
 */
const icons: Record<string, LucideIcon> = {
  shield: ShieldCheck,
  handshake: Handshake,
  route: Route,
  plane: Plane,
  school: School,
  graduation: GraduationCap,
  users: Users,
  megaphone: Megaphone,
  globe: Globe,
  languages: Languages,
  passport: IdCard,
  wallet: Wallet,
  calendar: CalendarCheck,
  badge: BadgeCheck,
  headset: Headset,
  heart: HeartHandshake,
  file: FileCheck,
  search: Search,
  clock: Clock,
  award: Award,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const Cmp = icons[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden />;
}
