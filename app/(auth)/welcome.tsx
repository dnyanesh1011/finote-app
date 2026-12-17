import ButtonComponent from "@/components/button"
import ScreenWrapper from "@/components/screen-wrapper"
import Typo from "@/components/typo"
import { colors, spacingX, spacingY } from "@/constants/theme"
import { verticalScale } from "@/utils/styling"
import { StyleSheet, TouchableOpacity, View } from "react-native"
import { enter, useMotionPolicy } from "@/components/ui/motion"
import Animated from "react-native-reanimated"

import { useRouter } from "expo-router"

const Welcome = () => {
  const { reduced } = useMotionPolicy()
  const router = useRouter()
  return (
    <ScreenWrapper>
      <View style={styles.container}>
        {/* Login button & Image */}
        <View>
          <TouchableOpacity
            onPress={() => router.navigate("/(auth)/login")}
            style={styles.loginbutton}
          >
            <Typo fontWeight={"500"} color={colors.textLight}>
              Login
            </Typo>
          </TouchableOpacity>

          <Animated.Image
            source={require("@/public/images/welcome.png")}
            style={styles.welcomeImage}
            resizeMode="contain"
          />
        </View>

        {/* footer area */}
        <Animated.View entering={reduced ? undefined : enter} style={styles.footer}>
          <View
            style={{ alignItems: "center" }}
          >
            <Typo size={30} fontWeight={"800"} color={colors.textLight}>
              Always take control
            </Typo>
            <Typo size={30} fontWeight={"800"} color={colors.textLight}>
              of your finances
            </Typo>
          </View>
          <View
            style={{ alignItems: "center", gap: 2 }}
          >
            <Typo size={16} color={colors.textLight}>
              Finances must be arranged to set a better
            </Typo>
            <Typo size={16} color={colors.textLight}>
              lifestyle in future
            </Typo>
          </View>
          <View
            style={styles.buttonContainer}
          >
            {/* custom buttom from components */}
            <ButtonComponent onPress={() => router.navigate("/(auth)/sign-up")}>
              <Typo size={22} color={colors.textLight} fontWeight={"600"}>
                Get Started
              </Typo>
            </ButtonComponent>
          </View>
        </Animated.View>
      </View>
    </ScreenWrapper>
  )
}

export default Welcome

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingTop: spacingY._7,
  },
  welcomeImage: {
    width: "100%",
    height: verticalScale(300),
    alignSelf: "center",
    marginTop: verticalScale(100),
  },
  loginbutton: {
    alignSelf: "flex-end",
    marginRight: spacingX._20,
  },
  footer: {
    backgroundColor: colors.neutral900,
    alignItems: "center",
    paddingTop: verticalScale(30),
    paddingBottom: verticalScale(45),
    gap: spacingY._20,
    // shadowColor: "white",
    // shadowOffset: { width: 0, height: -10 },
    // shadowOpacity: 0.15,
    // shadowRadius: 25,
    // elevation: 10,
  },
  buttonContainer: {
    width: "100%",
    paddingHorizontal: spacingX._25,
  },
})
