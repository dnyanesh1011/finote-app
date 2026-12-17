import { InlineNotice } from "@/components/ui/notice"
import { useFeedback } from "@/hooks/use-feedback"
import { ScrollView, StyleSheet, View } from "react-native";
import React, { useState } from "react";
import ScreenWrapper from "@/components/screen-wrapper";
import Typo from "@/components/typo";
import { colors, spacingX, spacingY } from "@/constants/theme";
import { verticalScale } from "@/utils/styling";
import BackButton from "@/components/back-button";
import Input from "@/components/input";
import * as Icons from "phosphor-react-native";
import Button from "@/components/button";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "expo-router";

const ForgotPassword = () => {
  const router = useRouter();
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const feedback = useFeedback()
  const [error, report] = useState("")
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (loading) return
    report("")
    if (!email.trim()) return report("Enter your email address.")
    setLoading(true)
    try {
      const res = await forgotPassword(email.trim())
      if (!feedback.active()) return
      if (res.success) {
        feedback.notify("Check your email for reset instructions.", "info")
        router.back()
      } else report("Check your email address and connection before trying again.")
    } catch { report("Check your connection before trying again.") }
    finally { setLoading(false) }
  };

  return (
    <ScreenWrapper>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <BackButton iconSize={28} />

        <View style={styles.headerContainer}>
          <Typo size={24} fontWeight={"800"}>
            Forgot Password
          </Typo>
          <Typo style={{ textAlign: "center" }}>
            Please enter your email address, we will send you a link to reset
            your password.
          </Typo>
        </View>

        <View style={styles.form}>
          <Input
            placeholder="Enter your email"
            value={email}
            onChangeText={(value: string) => {
              setEmail(value);
            }}
            icon={
              <Icons.At
                size={verticalScale(26)}
                color={colors.neutral350}
                weight="fill"
              />
            }
          />
          <InlineNotice message={error} />
          <Button onPress={handleSubmit} loading={loading}>
            <Typo fontWeight={"700"} color={colors.white} size={21}>
              Reset Password
            </Typo>
          </Button>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
};

export default ForgotPassword;

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingBottom: spacingY._30,
    gap: spacingY._30,
    paddingHorizontal: spacingX._20,
  },
  headerContainer: {
    gap: spacingY._20,
    marginBottom: spacingY._10,
    alignItems: "center",
  },
  form: {
    gap: spacingY._20,
  },
});
