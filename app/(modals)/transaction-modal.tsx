import { useFeedback } from "@/hooks/use-feedback";
import { InlineNotice } from "@/components/ui/notice";
import { Picker } from "@/components/ledger"
import { outcome, reviewHelp } from "@/utils/feedback"
import { useDraftExit } from "@/hooks/use-draft-exit"
import { useSubmission } from "@/hooks/use-submission"
import { usePreferences, useVisibility } from "@/context/preferences"
import BackButton from "@/components/back-button"
import ButtonComponent from "@/components/button"
import HeaderComponent from "@/components/header"
import ModalWrapper from "@/components/modal-wrapper"
import TextInputComponent from "@/components/text-input"
import { Label } from "@/components/ui/theme"
import Typo from "@/components/typo"
import { expenseCategories, transactionTypes } from "@/constants/data"
import { colors, radius, spacingX, spacingY } from "@/constants/theme"
import { useAuth } from "@/context/auth-context"
import { useWallets } from "@/context/wallet-feed"
import { walletCurrency } from "@/utils/analytics"
import { amountText } from "@/components/ui/amount"
import {
  createTransactionId,
  createOrUpdateTransaction,
  deleteTransaction,
} from "@/services/transaction-service"
import { TransactionType } from "@/types"
import { scale, verticalScale } from "@/utils/styling"
import {
  parseFinancialInput,
} from "@/utils/money"
import {
  formatUtcCalendarDate,
  utcCalendarDateForPicker,
  utcMidnightFromPickerDate,
} from "@/utils/reporting-date"
import DateTimePicker from "@react-native-community/datetimepicker"
import { useLocalSearchParams, useNavigation } from "expo-router"
import * as Icons from "phosphor-react-native"
import React, { useEffect, useState } from "react"
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native"


const TransactionModal = () => {
  const { hidden } = useVisibility()
  const locale = usePreferences()?.locale
  const { user } = useAuth()
  const oldTransaction: any = useLocalSearchParams()
  const [revision] = useState(() => Number(oldTransaction.revision))
  const [transaction, setTransactionData] = useState<TransactionType>({
    type: oldTransaction.type === "income" ? "income" : "expense",
    amount: 0,
    description: "",
    category: "",
    date: new Date(),
    walletId: "",
    image: null,
  })

  const [draft, setDraft] = useState(String(oldTransaction.amount ?? ""))
  const feedback = useFeedback()
  const [error, report] = useState("")
  const [amountError, setAmountError] = useState("")
  const [loading, setLoading] = useState(false)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [submissionId] = useState(createTransactionId)
  const navigation = useNavigation()
  const submission = useSubmission(user?.uid, () => navigation.isFocused())
  const [originalDate] = useState(() => oldTransaction.id
    ? utcCalendarDateForPicker(new Date(oldTransaction.date)) : transaction.date)
  const exit = useDraftExit(draft !== String(oldTransaction.amount ?? "") ||
    transaction.type !== (oldTransaction.type === "income" ? "income" : "expense") ||
    transaction.walletId !== (oldTransaction.walletId ?? "") ||
    transaction.description !== (oldTransaction.description ?? "") ||
    transaction.category !== (oldTransaction.category ?? "") ||
    (transaction.date as Date).toDateString() !== (originalDate as Date).toDateString())

  const { data: wallets, loading: walletLoading, error: walletError } = useWallets()

  const onDateChange = (event: any, selectedDate: any) => {
    const currentDate = selectedDate || transaction.date
    setTransactionData({ ...transaction, date: currentDate })
    setShowDatePicker(Platform.OS === "ios" ? true : false)
  }

  useEffect(() => {
    if (oldTransaction?.id) {
      setTransactionData({
        type: oldTransaction?.type,
        amount: Number(oldTransaction?.amount),
        description: oldTransaction.description || "",
        category: oldTransaction.category || "",
        date: utcCalendarDateForPicker(new Date(oldTransaction.date)),
        walletId: oldTransaction.walletId,
        image: oldTransaction?.image,
      })
    }
  }, [
    oldTransaction?.amount,
    oldTransaction.category,
    oldTransaction.date,
    oldTransaction.description,
    oldTransaction?.id,
    oldTransaction?.image,
    oldTransaction?.type,
    oldTransaction.walletId,
  ])

  const onSubmit = async () => {
    if (!submission.active()) return
    const { type, description, category, date, walletId, image } =
      transaction
    report("")
    setAmountError("")
    if (Array.from(description ?? "").length > 500) return report("Description must be 500 characters or fewer.")
    let amount: number
    try {
      amount = parseFinancialInput(draft)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Check the amount."
      setAmountError(message)
      report(message)
      return
    }
    const selected = wallets.find(w => w.id === walletId)
    if (walletId && (!selected || !walletCurrency(selected))) {
      report(reviewHelp.blocked)
      return
    }
    if (
      !type ||
      (type === "expense" && !category) ||
      !date ||
      !walletId
    ) {
      report(!walletId ? "Choose a wallet." : !category ? "Choose an expense category." : "Check the type and date.")
      return
    }
    if (!user?.uid) {
      report("Sign in again before saving.")
      return
    }
    let transactionData: TransactionType = {
      type,
      amount,
      currencyCode: selected?.currencyCode,
      description,
      category,
      date: utcMidnightFromPickerDate(date as Date),
      walletId,
      image: image ? image : null,
      uid: user?.uid,
    }

    // include transaction id
    if (oldTransaction?.id) {
      transactionData.id = oldTransaction.id
      transactionData.revision = revision
    }
    if (!submission.active() || !exit.begin() || !submission.begin()) return
    let saved = false
    setLoading(true)
    try {
      const result = await createOrUpdateTransaction(
        transactionData,
        submissionId,
      )
      saved = result.success
      if (!submission.active()) return
      if (saved) {
        exit.saved()
        feedback.notify(oldTransaction?.id ? "Transaction updated" : "Transaction saved")
        navigation.goBack()
      } else {
        report(outcome(result, "").message)
      }
    } catch {
      if (!saved && submission.active()) report(outcome(undefined, "").message)
    } finally {
      if (!saved) {
        exit.retry()
        submission.retry()
        if (submission.active()) setLoading(false)
      }
    }
  }

  const OnDelete = async () => {
    if (!oldTransaction?.id) return
    if (!submission.active() || !exit.begin() || !submission.begin()) return
    let saved = false
    setLoading(true)
    try {
      const result = await deleteTransaction(oldTransaction.id, revision)
      saved = result.success
      if (!submission.active()) return
      if (saved) {
        exit.saved()
        feedback.notify("Transaction deleted")
        navigation.goBack()
      } else {
        report(outcome(result, "").message)
      }
    } catch {
      if (!saved && submission.active()) report(outcome(undefined, "").message)
    } finally {
      if (!saved) {
        exit.retry()
        submission.retry()
        if (submission.active()) setLoading(false)
      }
    }
  }

  const showDeleteAlert = () => feedback.confirm({
    title: "Delete transaction?", message: "This removes the entry and reverses its effect on the wallet. You cannot undo this action.",
    cancel: "Keep transaction", action: "Delete transaction", destructive: true, accept: OnDelete,
  })

  if (!submission.valid) return null
  return (
    <ModalWrapper>
      <View style={styles.container}>
        <HeaderComponent
          title={oldTransaction?.id ? "Update transaction" : "New Transaction"}
          leftIcon={<BackButton />}
          style={{ marginBottom: spacingY._10 }}
        />

        {/* Form */}
        <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.form}
        >
          {/* inputContainer */}
          <View style={styles.inputContainer}>
            <Picker label="Type" value={transaction.type}
              options={transactionTypes.map(item => ({ id: item.value, name: item.label }))}
              onChange={type => setTransactionData({ ...transaction, type })} />
          </View>

          {/* inputContainer */}
          <View style={styles.inputContainer}>
            {walletLoading && <Typo size={13}>Loading wallets...</Typo>}
            {walletError && (
              <Typo size={13} color={colors.rose}>
                {walletError}
              </Typo>
            )}
            <Picker label="Wallet" value={transaction.walletId}
              options={wallets.map(wallet => ({ id: wallet.id,
                name: !walletCurrency(wallet) ? wallet.name + " (currency unconfirmed)" : hidden ? wallet.name :
                  wallet.name + " (" + amountText({ minor: wallet.amountMinorUnits!, currency: walletCurrency(wallet) ?? "" }, locale) + ")" }))}
              onChange={walletId => { report(""); setTransactionData({ ...transaction, walletId }) }} />
          </View>

          {/* expense category Container */}
          {transaction.type === "expense" && (
            <View style={styles.inputContainer}>
              <Picker label="Expense category" value={transaction.category ?? ""}
                options={Object.values(expenseCategories).map(item => ({ id: item.value, name: item.label }))}
                onChange={category => { report(""); setTransactionData({ ...transaction, category }) }} />
            </View>
          )}

          {/* input Container end */}

          {/* Date picker */}
          <View style={styles.inputContainer}>
            <Label variant="label" style={{ color: colors.neutral200 }}>Date</Label>
            {!showDatePicker && (
              <Pressable
                style={styles.dateInput}
                onPress={() => setShowDatePicker(true)}
              >
                <Typo size={14}>
                  {formatUtcCalendarDate(transaction.date as Date)}
                </Typo>
              </Pressable>
            )}
            {showDatePicker && (
              <View style={Platform.OS === "ios" && styles.iosDatePicker}>
                <DateTimePicker
                  themeVariant="dark"
                  value={transaction.date as Date}
                  textColor={colors.white}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={onDateChange}
                />
                {Platform.OS === "ios" && (
                  <TouchableOpacity
                    style={styles.datePickerButton}
                    onPress={() => setShowDatePicker(false)}
                  >
                    <Typo size={15} color={colors.primary} fontWeight={"500"}>
                      Confirm
                    </Typo>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* amount expense - income */}
          <View style={styles.inputContainer}>
            <Label variant="label" style={{ color: colors.neutral200 }}>Amount</Label>
            <TextInputComponent
              editable={!loading}
              inputStyle={{ fontVariant: ["tabular-nums"] }}
              keyboardType="decimal-pad"
              accessibilityLabel="Amount" accessibilityHint={amountError || undefined}
              value={draft}
              onChangeText={value => { setDraft(value); if (amountError) { setAmountError(""); report("") } }}
            />
          </View>

          {/* description of transaction */}

          <View style={styles.inputContainer}>
            <View style={styles.flexRow}>
              <Label variant="label" style={{ color: colors.neutral200 }}>Description</Label>
              <Typo color={colors.neutral500} size={14}>
                {" "}
                (Optional)
              </Typo>
            </View>
            <TextInputComponent
              editable={!loading}
              accessibilityLabel="Description" accessibilityHint="Optional, up to 500 characters"
              value={transaction.description}
              maxLength={500}
              multiline
              containerStyle={styles.transactionDesc}
              onChangeText={(value) =>
                setTransactionData({
                  ...transaction,
                  description: value,
                })
              }
            />
          </View>

          <View style={styles.inputContainer}>
            <View style={styles.flexRow}>
              <Label variant="label" style={{ color: colors.neutral200 }}>Receipt</Label>
            </View>
            <Typo color={colors.neutral350} size={14}>
              {transaction.image ? "Existing receipt retained." : "Uploads unavailable pending private storage."}
            </Typo>
          </View>
        </ScrollView>
      </View>
      <InlineNotice kind={loading ? "pending" : "error"} message={loading ? "Waiting for confirmation..." : error} />
      <View style={styles.footer}>
        {oldTransaction?.id && !loading && (
          <ButtonComponent
            accessibilityRole="button" accessibilityLabel="Delete transaction"
            onPress={showDeleteAlert}
            style={{
              backgroundColor: colors.rose,
              paddingHorizontal: spacingX._15,
            }}
          >
            <Icons.Trash
              color={colors.white}
              size={verticalScale(24)}
              weight="bold"
            />
          </ButtonComponent>
        )}
        <ButtonComponent
          onPress={onSubmit}
          loading={loading}
          style={{ flex: 1 }}
        >
          <Typo color={colors.white} fontWeight={"800"}>
            {oldTransaction?.id ? "Update" : "Submit"}
          </Typo>
        </ButtonComponent>
      </View>
    </ModalWrapper>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacingY._20,
  },
  form: {
    gap: spacingY._20,
    paddingVertical: spacingY._15,
    paddingBottom: spacingY._40,
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: spacingX._20,
    gap: scale(12),
    paddingTop: spacingX._15,
    borderTopColor: colors.neutral700,
    borderTopWidth: 1,
  },
  inputContainer: {
    gap: spacingY._10,
  },
  flexRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacingX._5,
  },
  dateInput: {
    flexDirection: "row",
    height: verticalScale(54),
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.neutral350,
    borderRadius: radius._17,
    borderCurve: "continuous",
    paddingHorizontal: spacingX._15,
  },
  iosDatePicker: {},
  datePickerButton: {
    backgroundColor: colors.neutral700,
    alignSelf: "flex-end",
    padding: spacingY._7,
    marginRight: spacingX._7,
    paddingHorizontal: spacingY._15,
    borderRadius: radius._10,
  },
  transactionDesc: {
    flexDirection: "row",
    height: verticalScale(100),
    alignItems: "flex-start",
    paddingVertical: 15,
  },
})

export default TransactionModal
