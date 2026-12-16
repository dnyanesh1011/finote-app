import { StyleSheet, View, Image } from "react-native";
import { useColors } from "@/components/ui/theme";

const Index = () => {
  const c = useColors();
  return (
    <View style={[styles.container, { backgroundColor: c.canvas }]}>
      <Image
        style={styles.logo}
        source={require("../public/images/splash-icon.png")}
        resizeMode="contain"
      />
    </View>
  );
};

export default Index;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    height: "20%",
    aspectRatio: 1,
  },
});
