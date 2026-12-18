import { elevation, radius, themes } from "@/components/ui/tokens";
export function previousMaterial(c: typeof themes.dark, role: "panel" | "control" | "floating" | "selection" = "panel") {
  const floating = role === "floating";
  const selected = role === "selection";
  return {
    backgroundColor: (role === "control" || selected ? c.raised : c.surface) + (floating ? "F7" : "FA"),
    borderWidth: 1, borderColor: selected ? c.accent : c.outline + "45",
    borderTopColor: selected ? c.accent : c.outline + "75",
    borderRadius: role === "panel" || floating ? radius.lg : radius.md,
    ...(floating ? elevation.floating : elevation.flat),
  };
}
