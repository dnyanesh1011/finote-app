import React,{ useContext, useState } from "react";
import { MeasureTab } from "./ui/tab-clearance";
import { glass, material, motion } from "./ui/tokens";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Capsule,LiveTab } from "./live-tab";
import { dockFrame,Frame } from "@/utils/tab-motion";
import { Covered } from "@/context/device-lock";
import { useMotionPolicy, usePressFeedback, useSelection } from "./ui/motion";

import Animated from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
	Platform,
	StyleSheet,
	Text,
	Pressable,
	View,
} from "react-native";
import { useColors,useType } from "./ui/theme";
import { usePreferences } from "@/context/preferences";
import { scale, verticalScale } from "@/utils/styling";

function DockButton({children,...props}:React.PropsWithChildren<Omit<React.ComponentProps<typeof Pressable>,"children">>){
  const feedback=usePressFeedback(useContext(Covered));
  return <Pressable {...props} onPressIn={()=>feedback.press(true)} onPressOut={()=>feedback.press(false)}>
    <Animated.View style={[{alignItems:"center"},feedback.style]}>{children}</Animated.View>
  </Pressable>;
}

export default function CustomTabs({ state, descriptors, navigation }: BottomTabBarProps) {
	const caption=useType("metadata");
	const measure=useContext(MeasureTab);
	const tick = useSelection();
	const covered=useContext(Covered);
	const reduced=useMotionPolicy().reduced || covered;
	const [frames,record]=useState<Record<string,Frame>>({});
	const { bottom, left, right } = useSafeAreaInsets();
	const c = useColors();
	const scheme = usePreferences()?.scheme ?? "dark";
	return (
		<View pointerEvents="box-none" onLayout={event=>measure(event.nativeEvent.layout.height)}
      style={{ position:"absolute", bottom:0, left:0, right:0, paddingBottom: Math.max(bottom, verticalScale(12)),
			paddingLeft: Math.max(left ?? 0, scale(20)), paddingRight: Math.max(right ?? 0, scale(20)) }}>
			<View style={styles.tabBarShadow}>
				<View style={[glass(c,"floating"),styles.tabBarContainer,{backgroundColor:c.previous ? c.surface : material(c).dock}]}>

					{Platform.OS === "ios" ? (
						<BlurView style={styles.blurView} intensity={32} tint={scheme} />
					) : null}

					<Capsule reduced={reduced} frame={frames[state.routes[state.index].key]} />
          {state.routes.map((route, index) => {
						const { options } = descriptors[route.key];
						const label = typeof options.tabBarLabel === "string" ? options.tabBarLabel : options.title ?? route.name;

						const isFocused = state.index === index;

						const onPress = () => {
							const event = navigation.emit({
								type: "tabPress",
								target: route.key,
								canPreventDefault: true,
							});

							if (!isFocused && !event.defaultPrevented) {
								tick();
								navigation.navigate(route.name, route.params);
							}
						};

						const onLongPress = () => {
							navigation.emit({
								type: "tabLongPress",
								target: route.key,
							});
						};

						const textColor = isFocused ? c.accent : c.muted;

						return (
							<DockButton
								key={route.key}
                onLayout={event=>{const frame=event.nativeEvent.layout; record(old=>dockFrame(old,route.key,frame));}}
								accessibilityState={isFocused ? { selected: true } : {}}
								accessibilityRole="tab"
								accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
								testID={options.tabBarButtonTestID}
								onPress={onPress}
								onLongPress={onLongPress}
								pressRetentionOffset={motion.retention}
								style={({ pressed }) => [styles.tabBarItem, pressed && { opacity: motion.pressedOpacity }]}
							>
								<LiveTab name={route.name} color={textColor} selected={isFocused} reduced={reduced} />
								<Text style={[caption,styles.labelText, { color: textColor }]}>
									{label}
								</Text>
							</DockButton>
						);
					})}
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	tabBarShadow: {
		flexShrink: 0,
		minHeight: 64,
	},
	tabBarContainer: {
		flexDirection: "row",
		flexGrow: 1,
		justifyContent: "space-around",
		alignItems: "center",
		borderRadius: 32, padding: 5,
		overflow: "hidden",
	},
	blurView: {
		...StyleSheet.absoluteFillObject,
		zIndex: -1,
	},

	tabBarItem: {
		flex: 1,
		justifyContent: "center",
		alignItems: "center",
		minHeight: 48,
		paddingVertical: 4,
	},
	labelText: {
		textAlign: "center",
		marginTop: verticalScale(4),
		letterSpacing: 0.1,
	},
});
