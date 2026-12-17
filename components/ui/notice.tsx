import React from "react";
import { View } from "react-native";
import { Label, useColors } from "./theme";
import { radius, space } from "./tokens";

export function InlineNotice({ message, kind = "error" }: {
  message?: string; kind?: "pending" | "error" | "critical" | "info";
}) {
  const c = useColors();
  if (!message) return null;
  const error = kind === "error" || kind === "critical";
  const prefix = kind === "critical" ? "Check before retrying. " : error ? "Attention. " : "";
  return <View style={{ padding: space.md, borderRadius: radius.md, backgroundColor: c.raised }}>
    <Label accessibilityRole={error ? "alert" : "text"} accessibilityLiveRegion={error ? "assertive" : "polite"}
      accessibilityState={{ busy: kind === "pending" }} tone={error ? "expense" : "ink"}>{prefix}{message}</Label>
  </View>;
}
