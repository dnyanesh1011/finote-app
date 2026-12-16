import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Icons from "phosphor-react-native";
import {
	Platform,
	StyleSheet,
	Text, // Import Text for the labels
	TouchableOpacity,
	View,
} from "react-native";
import { useColors } from "./ui/theme";
import { usePreferences } from "@/context/preferences";
import { scale, verticalScale } from "@/utils/styling";

export default function CustomTabs({ state, descriptors, navigation }: any) {
	const { bottom } = useSafeAreaInsets();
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
		<View style={[styles.tabBarShadow, { bottom: Math.max(bottom, verticalScale(20)) }]}>
			<View style={styles.tabBarContainer}>

				{Platform.OS === "ios" ? (
					<BlurView style={styles.blurView} intensity={85} tint={scheme} />
				) : (
					<View style={[styles.androidFallback, { backgroundColor: c.surface }]} />
				)}

				{state.routes.map((route: any, index: any): any => {
					const { options } = descriptors[route.key];
					const label =
						options.tabBarLabel !== undefined
							? options.tabBarLabel
							: options.title !== undefined
								? options.title
								: route.name;

					const isFocused = state.index === index;

					const onPress = () => {
						const event = navigation.emit({
							type: "tabPress",
							target: route.key,
							canPreventDefault: true,
						});

						if (!isFocused && !event.defaultPrevented) {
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
						<TouchableOpacity
							key={route.name}
							accessibilityState={isFocused ? { selected: true } : {}}
							accessibilityRole="tab"
							accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
							testID={options.tabBarButtonTestID}
							onPress={onPress}
							onLongPress={onLongPress}
							style={styles.tabBarItem}
						>
							{tabbarIcons[route.name] && tabbarIcons[route.name](isFocused)}
							{/* Re-enabled labels for a standard iOS feel */}
							<Text style={[styles.labelText, { color: textColor }]}>
								{label}
							</Text>
						</TouchableOpacity>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	tabBarShadow: {
		position: "absolute",
		left: scale(20),
		right: scale(20),
		height: Math.max(64, verticalScale(75)),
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
		height: "100%",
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
		fontSize: scale(10),
		fontWeight: "500",
		marginTop: verticalScale(4),
		letterSpacing: 0.5,
	},
});
