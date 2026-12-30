import {
  Clapperboard,
  Code2,
  Gamepad2,
  Music2,
  PenTool,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { Accent, CategoryId } from "@/data/site";

export const categoryIcon: Record<CategoryId, LucideIcon> = {
  technical: Code2,
  film: Clapperboard,
  digital: PenTool,
  esports: Gamepad2,
  sports: Trophy,
  cultural: Music2,
};

export const accentColor: Record<Accent, string> = {
  lime: "var(--lime)",
  coral: "var(--coral)",
  sky: "var(--sky)",
  cream: "var(--cream)",
};

export const avatarColor: Record<Accent, string> = {
  lime: "var(--lime)",
  coral: "var(--coral)",
  sky: "var(--sky)",
  cream: "var(--cream-2)",
};

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
