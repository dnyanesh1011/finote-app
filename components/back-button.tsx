import { useNavigation, useRouter } from "expo-router";
import { CaretLeft } from "phosphor-react-native";
import { StyleSheet, TouchableOpacity } from "react-native";
import { colors, radius } from "@/constants/theme";
import { verticalScale } from "@/utils/styling";

const BackButton = ({
  size = 26,
  color = "white",
  weight = "bold",
  style,
}: any) => {
  const router = useRouter();

  const navigation = useNavigation();
  const handleBack = () => {
    if (navigation.isFocused() && router.canGoBack()) router.back();
  };

  return (
    <TouchableOpacity
      accessibilityRole="button" accessibilityLabel="Back" onPress={handleBack}
      style={[styles.button, style]}
      activeOpacity={0.7}
    >
      <CaretLeft size={verticalScale(size)} color={color} weight={weight} />
    </TouchableOpacity>
  );
};

export default BackButton;

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.neutral600,
    alignSelf: "flex-start",
    borderRadius: radius._12,
    borderCurve: "continuous",
    padding: 5, minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center",
  },
});
