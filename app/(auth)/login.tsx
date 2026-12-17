import { InlineNotice } from "@/components/ui/notice"
import { useFeedback } from "@/hooks/use-feedback"
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native"
import React, { useState } from "react"
import ScreenWrapper from "@/components/screen-wrapper"
import Typo from "@/components/typo"
import { colors, spacingX, spacingY } from "@/constants/theme"
import { verticalScale } from "@/utils/styling"
import Input from "@/components/input"
import * as Icons from "phosphor-react-native"
import Button from "@/components/button"
import { useRouter } from "expo-router"
import { useAuth } from "@/context/auth-context"
import { z, ZodError } from "zod"

const loginSchema = z.object({
  email: z.email({ message: "Please enter a valid email address" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
})

const Login = () => {
  const router = useRouter()
  const { login: loginUser } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const feedback = useFeedback()
  const [error, report] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (loading) return
    report("")
    try {
      const parsed = loginSchema.parse({ email, password })
      setLoading(true)
      const res = await loginUser(parsed.email.trim(), parsed.password)
      if (!res.success) {
        report("Check your email, password and connection.")
      } else if (feedback.active()) {
        router.replace("/(tabs)")
      }
    } catch (err) {
      if (err instanceof ZodError) {
        report(err.issues[0].message)
      } else {
        report("Check your connection and try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScreenWrapper>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.logoContainer}>
          <Image
            source={require("@/public/images/splash-icon.png")}
            style={styles.logo}
          />
          <Typo size={42} fontWeight={"800"}>
            Finote
          </Typo>
          <Typo size={18} color={colors.neutral400}>
            Spend smarter, Live easy
          </Typo>
        </View>

        <View style={styles.form}>
          <Input
            placeholder="Enter your email"
            onChangeText={(value) => {
              setEmail(value)
            }}
            icon={
              <Icons.At
                size={verticalScale(26)}
                color={colors.neutral350}
                weight="fill"
              />
            }
          />
          <Input
            placeholder="Enter your password"
            type="password"
            onChangeText={(value) => {
              setPassword(value)
            }}
            icon={
              <Icons.Lock
                size={verticalScale(26)}
                color={colors.neutral350}
                weight="fill"
              />
            }
          />
          <InlineNotice message={error} />
          <Button onPress={handleSubmit} loading={loading}>
            <Typo fontWeight={"700"} color={colors.white} size={21}>
              Login
            </Typo>
          </Button>
          <View style={styles.authOptions}>
            <Pressable onPress={() => router.navigate("/(auth)/sign-up")}>
              <Typo size={15} color={colors.primary} fontWeight={"700"}>
                Create an account
              </Typo>
            </Pressable>
            <Pressable
              onPress={() => router.navigate("/(auth)/forgot-password")}
            >
              <Typo size={15} color={colors.primary} fontWeight={"700"}>
                Forgot password
              </Typo>
            </Pressable>
          </View>
        </View>

        {/* <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Typo size={15}>Or login with</Typo>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.socialButtonContainer}>
          <Pressable>
            <Image
              source={require("@/public/images/google.png")}
              style={styles.socialButton}
            />
          </Pressable>
        </View> */}
      </ScrollView>
    </ScreenWrapper>
  )
}

export default Login

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingBottom: spacingY._30,
    gap: spacingY._30,
    paddingHorizontal: spacingX._20,
  },
  logoContainer: {
    gap: 5,
    marginTop: spacingY._30,
    marginBottom: spacingY._10,
    alignItems: "center",
  },
  logo: {
    width: verticalScale(100),
    height: verticalScale(100),
  },
  form: {
    gap: spacingY._20,
  },
  authOptions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  divider: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  dividerLine: {
    height: 1,
    flex: 1,
    backgroundColor: colors.neutral700,
    marginHorizontal: spacingX._10,
  },
  socialButtonContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 32,
  },
  socialButton: {
    width: verticalScale(40),
    height: verticalScale(40),
  },
})
