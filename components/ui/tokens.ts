export const themes = {
  dark: {
    canvas: "#07070B", surface: "#15151D", raised: "#232331",
    ink: "#F7F6FF", muted: "#B4B3C5", outline: "#77778D",
    accent: "#BBA6FF", action: "#BBA6FF", onAction: "#211241",
    income: "#5BE3B0", expense: "#FF929D", veil: "rgba(0,0,0,0.62)",
  },
  light: {
    canvas: "#F5F5FA", surface: "#FFFFFF", raised: "#EAE9F4",
    ink: "#191826", muted: "#555467", outline: "#757387",
    accent: "#5934BE", action: "#5934BE", onAction: "#FFFFFF",
    income: "#006846", expense: "#AF213F", veil: "rgba(15,12,36,0.45)",
  },
};
export type Scheme = keyof typeof themes;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const elevation = {
  flat: { elevation: 0 },
  floating: {
    elevation: 6, shadowColor: "#000000", shadowOpacity: 0.16,
    shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
  },
};
export const motion = {
  quick: 130, standard: 210, pressScale: 0.97,
  spring: { damping: 20, stiffness: 340, mass: 0.7 },
};
export const typeScale = {
  caption: { fontSize: 13, lineHeight: 19, fontFamily: "InterRegular" },
  body: { fontSize: 16, lineHeight: 24, fontFamily: "InterRegular" },
  label: { fontSize: 15, lineHeight: 22, fontFamily: "InterSemi" },
  heading: { fontSize: 24, lineHeight: 32, fontFamily: "InterSemi", letterSpacing: -0.6 },
  display: { fontSize: 36, lineHeight: 46, fontFamily: "InterSemi", letterSpacing: -1 },
};

export function layoutFor(width: number, fontScale: number) {
  const gutter = width < 360 ? space.md : width < 600 ? space.lg : space.xxl;
  return {
    gutter,
    contentWidth: Math.max(0, Math.min(width - gutter * 2, 720)),
    stacked: width < 360 || fontScale > 1.25,
  };
}
