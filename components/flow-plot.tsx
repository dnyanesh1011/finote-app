import React, { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, G, Line, Polyline, Rect, Text as Caption } from "react-native-svg";
import { domain, type Bucket } from "@/utils/chart-series";
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useMotionPolicy } from "./ui/motion";
import { enterCurve, refinement } from "@/utils/motion-profile";
import { useColors, useLayout } from "./ui/theme";
import { space } from "./ui/tokens";

export type FlowPoint = Bucket & {
  net: number; title: string; incomeText: string; expenseText: string; netText: string;
};

const top = 10;
const height = 126;
const bottom = top + height;
const axis = 58;

// Move only the focus band. All values, ticks, bars and line points switch atomically.
function FocusBand({ selected, step, color }: { selected: number; step: number; color: string }) {
  const x = useSharedValue(selected * step);
  React.useLayoutEffect(() => {
    x.value = withTiming(selected * step, { duration: refinement.selection, easing: enterCurve });
  }, [selected, step, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 2, left: axis + step * 0.02,
    width: step * 0.96, height: bottom + 4, borderRadius: 6, backgroundColor: color, opacity: 0.12 }, style]} />;
}

export function FlowPlot({ points, selected, select, trend = false, locale }: {
  points: FlowPoint[]; selected: number; select: (index: number) => void; trend?: boolean; locale: string;
}) {
  const c = useColors();
  const { refined, reduced } = useMotionPolicy();
  const glide = refined && !reduced;
  const { contentWidth } = useLayout();
  const width = Math.max(180, contentWidth - 2 * space.lg - space.sm);
  const step = (width - axis) / points.length;
  const center = (i: number) => axis + step * (i + 0.5);
  const bar = Math.min(15, step * 0.32);
  const { ticks, position } = useMemo(() => {
    const values = points.flatMap(p => trend ? [p.net] : [p.incomeMinorUnits, p.expenseMinorUnits]);
    const scale = domain(values);
    const formatter = new Intl.NumberFormat(locale, { notation: "compact", maximumSignificantDigits: 3 });
    const scientific = new Intl.NumberFormat(locale, { notation: "scientific", maximumSignificantDigits: 2 });
    return { position: scale.position, ticks: scale.ticks.map(value => {
      const label = formatter.format(value / 100);
      return { value, label: label.length > 8 ? scientific.format(value / 100) : label };
    }) };
  }, [points, trend, locale]);
  const y = (minor: number) => top + height * position(minor);
  const line = useMemo(() => trend ? points.map((p, i) =>
    (axis + step * (i + 0.5)) + "," + (top + height * position(p.net))).join(" ") : "",
    [points, position, step, trend]);
  const stride = Math.max(1, Math.ceil(32 / step));
  return <View style={{ height: bottom + 26 }}>
    {glide && <FocusBand selected={selected} step={step} color={c.accent} />}
    <Svg accessible={false} pointerEvents="none" width="100%" height="100%"
      viewBox={"0 0 " + (width + space.sm) + " " + (bottom + 26)} preserveAspectRatio="none">
      {!glide && <Rect x={center(selected) - step * 0.48} y={2} width={step * 0.96} height={bottom + 4}
        rx={6} fill={c.accent} opacity={0.12} />}
      {ticks.map(({ value, label }) => <G key={value}>
        <Line x1={axis} x2={width} y1={y(value)} y2={y(value)} stroke={c.outline}
          strokeDasharray={value ? "3 4" : undefined} opacity={value ? 0.36 : 0.85} />
        {(!value || Math.abs(y(value) - y(0)) > 14) &&
          <Caption x={axis - 7} y={y(value) + 4} textAnchor="end" fontSize={11} fill={c.muted}>{label}</Caption>}
      </G>)}
      {trend && <Polyline fill="none" stroke={c.accent} strokeWidth={2.5} strokeLinejoin="round"
        points={line} />}
      {points.map((p, i) => {
        const active = i === selected;
        const x = center(i);
        return <G key={p.key}>
          {trend ? <>
            {active && <Line x1={x} x2={x} y1={top} y2={bottom} stroke={c.accent} strokeDasharray="2 3" />}
            <Circle cx={x} cy={y(p.net)} r={active ? 5 : 3} fill={active ? c.accent : c.surface}
              stroke={active ? c.ink : c.accent} strokeWidth={1.8} />
          </> : [p.incomeMinorUnits, p.expenseMinorUnits].map((value, side) =>
            value > 0 && <Rect key={side} x={x + (side ? 1 : -bar - 1)} width={bar}
              y={y(value)} height={bottom - y(value)} rx={Math.min(3, (bottom - y(value)) / 2)}
              fill={side ? c.expense : c.income} opacity={active ? 1 : 0.75} />)}
          {(active || (i % stride === 0 && Math.abs(selected - i) >= stride)) &&
            <Caption x={x} y={bottom + 19} fontSize={11} textAnchor="middle"
              fill={active ? c.accent : c.muted}>{p.label.slice(0, 3)}</Caption>}
        </G>;
      })}
    </Svg>
    <View style={[StyleSheet.absoluteFill, { left: axis, right: space.sm, flexDirection: "row" }]}>
      {points.map((p, i) => <Pressable key={p.key} accessibilityRole="button"
        accessibilityState={{ selected: i === selected }}
        accessibilityLabel={p.title + (trend ? ", net cash flow " + p.netText :
          ", income " + p.incomeText + ", expenses " + p.expenseText)}
        onPress={() => select(i)} style={{ flex: 1 }} />)}
    </View>
  </View>;
}
