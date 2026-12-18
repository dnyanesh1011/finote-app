import React, { createContext, useContext, useMemo } from "react";
import { Text, TextProps, useColorScheme, useWindowDimensions } from "react-native";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Colors, MaterialOverrideFn, layoutFor, Scheme, themes, typeScale } from "./tokens";

const Theme = createContext({ scheme: "dark" as Scheme, fonts: false });

export function ThemeProvider({ scheme, children }: React.PropsWithChildren<{ scheme?: Scheme }>) {
  const system = useColorScheme();
  const [fonts] = useFonts({ InterRegular: Inter_400Regular, InterSemi: Inter_600SemiBold });
  const mode = scheme ?? (system === "light" ? "light" : "dark");
  const value = useMemo(() => ({ scheme: mode, fonts }), [mode, fonts]);
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

export const MaterialOverride = createContext<MaterialOverrideFn|undefined>(undefined);
export function useColors():Colors {
  const palette = themes[useContext(Theme).scheme];
  const previous=useContext(MaterialOverride);
  return useMemo(()=>previous ? {...palette,previous} : palette,[previous,palette]);
}

export function useLayout() {
  const { width, fontScale } = useWindowDimensions();
  return layoutFor(width, fontScale);
}

export function useType(variant: keyof typeof typeScale) {
  const spec = typeScale[variant];
  return useContext(Theme).fonts ? spec : {
    ...spec, fontFamily: undefined,
    fontWeight: spec.fontFamily === "InterSemi" ? "600" as const : "400" as const,
  };
}

export function Label({ variant = "body", tone = "ink", style, ...props }: TextProps & {
  variant?: keyof typeof typeScale;
  tone?: "ink" | "muted" | "income" | "expense" | "accent" | "onAction";
}) {
  return <Text {...props} style={[useType(variant), { color: useColors()[tone] }, style]} />;
}
