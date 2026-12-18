export const themes = {
  dark: {
    canvas: "#07070B", surface: "#15151D", raised: "#232331",
    ink: "#F7F6FF", muted: "#B4B3C5", outline: "#77778D",
    accent: "#BBA6FF", action: "#BBA6FF", onAction: "#211241",
    income: "#5BE3B0", expense: "#FF929D", veil: "rgba(0,0,0,0.62)",
  },
  light: {
    canvas: "#F6F6FA", surface: "#FFFFFF", raised: "#ECECF3",
    ink: "#191822", muted: "#5D5B68", outline: "#757387",
    accent: "#603BBE", action: "#603BBE", onAction: "#FFFFFF",
    income: "#116C4E", expense: "#AD2C49", veil: "rgba(15,12,36,0.45)",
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
const roles = {
  supporting: { fontSize: 13, lineHeight: 19, fontFamily: "InterRegular" },
  body: { fontSize: 16, lineHeight: 24, fontFamily: "InterRegular" },
  primary: { fontSize: 15, lineHeight: 22, fontFamily: "InterSemi" },
  screenTitle: { fontSize: 27, lineHeight: 35, fontFamily: "InterSemi", letterSpacing: -0.45 },
  section: { fontSize: 19, lineHeight: 27, fontFamily: "InterSemi", letterSpacing: -0.25 },
  financial: { fontSize: 34, lineHeight: 44, fontFamily: "InterSemi", letterSpacing: -1 },
  subsection: { fontSize: 16, lineHeight: 23, fontFamily: "InterSemi", letterSpacing: -0.1 },
  metadata: { fontSize: 12, lineHeight: 17, fontFamily: "InterRegular", letterSpacing: 0.15 },
};
export const typeScale = {
  ...roles, caption: roles.supporting, heading: roles.screenTitle,
  display: roles.financial, label: roles.primary,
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
  dialog: 210, sheet: 290, toast: 220, toastExit: 175, exit: 150, hold: 3400,
  settle: { damping: 30, stiffness: 260, mass: 1, overshootClamping: true },
} as const;


export type MaterialRole = "panel" | "control" | "floating" | "selection" | "financial";
type Palette = typeof themes.dark;
export type MaterialOverrideFn = (c:Palette, role:"panel"|"control"|"floating"|"selection")=>Omit<ReturnType<typeof surface>,"backgroundColor"|"borderTopColor"> & {backgroundColor:string; borderTopColor:string};
export type Colors = Palette & { previous?:MaterialOverrideFn };

export const materials = {
  dark:{ canvas:themes.dark.canvas, content:"#16151F", financial:["#413364","#27223F","#191824"],
    dock:"#242136", interactive:"#302B45EB", edge:"#CBBCFF47", selected:"#473574", overlay:"#211F30FA" },
  light:{ canvas:themes.light.canvas, content:"#FFFFFF", financial:["#EEEDF7","#F8F9FC","#FFFFFF"],
    dock:"#F7F7FC", interactive:"#F3F4F9", edge:"#FFFFFF", selected:"#E5DFFA", overlay:"#FCFAFFFC" },
} as const;
export function material(c:Palette) {
  return c.canvas===themes.light.canvas ? materials.light : materials.dark;
}
function surface(c:Palette,role:MaterialRole) {
  const m=material(c);
  const floating=role==="floating";
  const control=role==="control";
  const selected=role==="selection";
  const panel=role==="panel";
  return {
    backgroundColor:panel ? m.content : floating ? m.overlay : selected ? m.selected : control ? m.interactive : m.financial[1],
    borderRadius:control || selected ? radius.md : radius.lg,
    borderWidth:panel || selected ? 0 : 1,
    borderColor:m===materials.light ? c.outline+(control ? "65" : "42") : control ? c.accent+"42" : c.outline+"30",
    borderTopColor:m.edge,
    ...(floating ? elevation.floating : elevation.flat),
    ...(floating && m===materials.light ? {elevation:2,shadowOpacity:0.07,shadowRadius:12} : {}),
  };
}
export function glass(c:Colors,role:MaterialRole="panel") {
  return c.previous ? c.previous(c,role==="financial"?"panel":role) : surface(c,role);
}
