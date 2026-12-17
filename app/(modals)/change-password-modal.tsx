import { passwordError } from "@/utils/feedback"
import { InlineNotice } from "@/components/ui/notice"
import { useFeedback } from "@/hooks/use-feedback"
import BackButton from "@/components/back-button"
import Button from "@/components/button"
import Header from "@/components/header"
import Input from "@/components/input"
import ModalWrapper from "@/components/modal-wrapper"
import Typo from "@/components/typo"
import { colors, spacingX, spacingY } from "@/constants/theme"
import { useAuth } from "@/context/auth-context"
import { scale, verticalScale } from "@/utils/styling"
import { useRouter } from "expo-router"
import * as Icons from "phosphor-react-native"
import React, { useState } from "react"
import { ScrollView, StyleSheet, View } from "react-native"

const ChangePasswordModal = () => {
  const { updatePassword } = useAuth()
  const router = useRouter()
  const [passwords, setPasswords] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const feedback = useFeedback()
  const [error, report] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (loading) return
    report("")
    const { oldPassword, newPassword, confirmPassword } = passwords

    const issue = passwordError(oldPassword, newPassword, confirmPassword)
    if (issue) return report(issue)
    setLoading(true)
    try {
      const res = await updatePassword(oldPassword, newPassword)
      if (!feedback.active()) return
      if (res.success) {
        feedback.notify("Password updated")
        router.back()
      } else report("Check your current password and connection, then try again.")
    } catch {
      report("Check your connection and verify your password before retrying.")
    } finally { setLoading(false) }
  }

  return (
    <ModalWrapper>
      <View style={styles.container}>
        <Header
          title="Change password"
          leftIcon={<BackButton />}
          style={{ marginBottom: spacingY._10 }}
        />
        <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Old password</Typo>
            <Input
              placeholder="Enter old password"
              value={passwords.oldPassword}
              onChangeText={(value) =>
                setPasswords({ ...passwords, oldPassword: value })
              }
              type="password"
              icon={
                <Icons.Lock
                  size={verticalScale(26)}
                  color={colors.neutral350}
                  weight="fill"
                />
              }
            />
          </View>
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>New password</Typo>
            <Input
              placeholder="Enter new password"
              value={passwords.newPassword}
              type="password"
              onChangeText={(value) =>
                setPasswords({ ...passwords, newPassword: value })
              }
              icon={
                <Icons.Lock
                  size={verticalScale(26)}
                  color={colors.neutral350}
                  weight="fill"
                />
              }
            />
          </View>
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Confirm new password</Typo>
            <Input
              placeholder="Enter new password again"
              value={passwords.confirmPassword}
              type="password"
              onChangeText={(value) =>
                setPasswords({ ...passwords, confirmPassword: value })
              }
              icon={
                <Icons.Lock
                  size={verticalScale(26)}
                  color={colors.neutral350}
                  weight="fill"
                />
              }
            />
          </View>
        </ScrollView>
      </View>
      <InlineNotice message={error} />
      <View style={styles.footer}>
        <Button onPress={handleSubmit} loading={loading} style={{ flex: 1 }}>
          <Typo color={colors.white} fontWeight={"700"}>
            Update
          </Typo>
        </Button>
      </View>
    </ModalWrapper>
  )
}

export default ChangePasswordModal

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacingY._20,
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: spacingX._20,
    gap: scale(12),
    paddingTop: spacingY._15,
    borderTopColor: colors.neutral700,
    marginBottom: spacingY._5,
    borderTopWidth: 1,
  },
  form: {
    gap: spacingY._30,
    marginTop: spacingY._15,
  },
  inputContainer: {
    gap: spacingY._10,
  },
})
