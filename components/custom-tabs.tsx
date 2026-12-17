import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import Animated from "react-native-reanimated";
import { tabEnter, useMotionPolicy, useSelection } from "./ui/motion";
import { motion } from "./ui/tokens";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Icons from "phosphor-react-native";
import {
	Platform,
	StyleSheet,
	Text, // Import Text for the labels
	Pressable,
	View,
} from "react-native";
import { useColors } from "./ui/theme";
import { usePreferences } from "@/context/preferences";
import { scale, verticalScale } from "@/utils/styling";

export default function CustomTabs({ state, descriptors, navigation }: BottomTabBarProps) {
	const tick = useSelection();
	const { reduced, refined, indicator } = useMotionPolicy();
	const { bottom, left, right } = useSafeAreaInsets();
	const c = useColors();
	const scheme = usePreferences()?.scheme ?? "dark";
	const tabbarIcons: any = {
		index: (isFocused: boolean) => (
			<Icons.House
				size={28} // Slightly smaller size to accommodate label
				weight={isFocused ? "fill" : "regular"}
				color={isFocused ? c.accent : c.muted}
			/>
		),
		statistics: (isFocused: boolean) => (
			<Icons.ChartBar
				size={28}
				weight={isFocused ? "fill" : "regular"}
				color={isFocused ? c.accent : c.muted}
			/>
		),
		wallet: (isFocused: boolean) => (
			<Icons.Wallet
				size={28}
				weight={isFocused ? "fill" : "regular"}
				color={isFocused ? c.accent : c.muted}
			/>
		),
		more: (isFocused: boolean) => (
			<Icons.SquaresFour
				size={28}
				weight={isFocused ? "fill" : "regular"}
				color={isFocused ? c.accent : c.muted}
			/>
		),
	};

	return (
		<View style={{ backgroundColor: c.canvas, paddingBottom: Math.max(bottom, verticalScale(12)),
			paddingLeft: Math.max(left ?? 0, scale(20)), paddingRight: Math.max(right ?? 0, scale(20)) }}>
			<View style={styles.tabBarShadow}>
				<View style={styles.tabBarContainer}>

					{Platform.OS === "ios" ? (
						<BlurView style={styles.blurView} intensity={85} tint={scheme} />
					) : (
						<View style={[styles.androidFallback, { backgroundColor: c.surface }]} />
					)}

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
							<Pressable
								key={route.name}
								accessibilityState={isFocused ? { selected: true } : {}}
								accessibilityRole="tab"
								accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
								testID={options.tabBarButtonTestID}
								onPress={onPress}
								onLongPress={onLongPress}
								pressRetentionOffset={motion.retention}
								style={({ pressed }) => [styles.tabBarItem, pressed && { opacity: motion.pressedOpacity }]}
							>
								<Animated.View key={refined ? route.key : String(isFocused)} entering={isFocused && !reduced && !refined ? tabEnter : undefined}>
									{tabbarIcons[route.name]?.(isFocused)}
								</Animated.View>
								{isFocused && indicator && <Animated.View pointerEvents="none" entering={indicator} style={{ position: "absolute", top: 0, height: 2, width: 20, borderRadius: 2, backgroundColor: c.accent }} />}
								<Text style={[styles.labelText, { color: textColor }]}>
									{label}
								</Text>
							</Pressable>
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
		minHeight: Math.max(64, verticalScale(75)),
		shadowColor: "#000",
		shadowOffset: {
			width: 0,
			height: 5,
		},
		shadowOpacity: 0.1,
		shadowRadius: 15,
		elevation: 10,
	},
	tabBarContainer: {
		flexDirection: "row",
		flexGrow: 1,
		justifyContent: "space-around",
		alignItems: "center",
		borderRadius: 37.5,
		overflow: "hidden",
	},
	blurView: {
		...StyleSheet.absoluteFillObject,
		zIndex: -1,
	},
	androidFallback: {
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
		fontSize: Math.max(11, scale(10)),
		fontWeight: "500",
		marginTop: verticalScale(4),
		letterSpacing: 0.5,
	},
});
