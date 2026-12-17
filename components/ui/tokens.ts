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
// Supplemental series colors follow the theme's accent, income and expense.
export const chartColors = {
  dark: ["#65D3FF", "#FFD078", "#F199E8", "#8BAAFF", "#C2DF73", "#F8AB76", "#77DBC9", "#E1A4FF", "#AAD0F2"],
  light: ["#006C95", "#855200", "#9A307F", "#364FB1", "#4B6400", "#A04B09", "#006D69", "#8841A1", "#36678B"],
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
  quick: 130, standard: 210, tab: 170, modal: 280, layout: 200,
  pressScale: 0.97, pressedOpacity: 0.8, disabledOpacity: 0.55,
  retention: 12, repeatGuard: 330,
  easing: [0.2, 0, 0, 1] as const,
  spring: { damping: 20, stiffness: 340, mass: 0.7 },
};
export const typeScale = {
  caption: { fontSize: 13, lineHeight: 19, fontFamily: "InterRegular" },
  body: { fontSize: 16, lineHeight: 24, fontFamily: "InterRegular" },
  label: { fontSize: 15, lineHeight: 22, fontFamily: "InterSemi" },
  heading: { fontSize: 24, lineHeight: 33, fontFamily: "InterSemi", letterSpacing: -0.45 },
  section: { fontSize: 19, lineHeight: 27, fontFamily: "InterSemi", letterSpacing: -0.25 },
  display: { fontSize: 36, lineHeight: 46, fontFamily: "InterSemi", letterSpacing: -1 },
};

export function layoutFor(width: number, fontScale: number) {
  const gutter = width < 360 ? space.md : width < 600 ? space.lg : space.xxl;
  return {
    gutter, fontScale,
    contentWidth: Math.max(0, Math.min(width - gutter * 2, 720)),
    stacked: width < 360 || fontScale > 1.25,
  };
}

export const navigationMotion = {
  forward: motion.standard, close: motion.standard, cancel: motion.quick,
  auth: "fade", tab: "none", nativeModal: motion.modal,
} as const;

export const feedbackMotion = {
  dialog: 210, sheet: 290, toast: 190, exit: 150, hold: 3400,
  settle: { damping: 30, stiffness: 260, mass: 1, overshootClamping: true },
} as const;
