import { useDraftExit } from "@/hooks/use-draft-exit"
import { useSubmission } from "@/hooks/use-submission"
import { usePreferences, useVisibility } from "@/context/preferences"
import BackButton from "@/components/back-button"
import ButtonComponent from "@/components/button"
import HeaderComponent from "@/components/header"
import ModalWrapper from "@/components/modal-wrapper"
import TextInputComponent from "@/components/text-input"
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
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native"
import { Dropdown } from "react-native-element-dropdown"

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
    let amount: number
    try {
      amount = parseFinancialInput(draft)
    } catch (error) {
      Alert.alert("Invalid amount", error instanceof Error ? error.message : "Check the amount.")
      return
    }
    const selected = wallets.find(w => w.id === walletId)
    if (walletId && (!selected || !walletCurrency(selected))) {
      Alert.alert("Currency unconfirmed", "Review the wallet and its history before saving.")
      return
    }
    if (
      !type ||
      (type === "expense" && !category) ||
      !date ||
      !walletId
    ) {
      Alert.alert("Transaction", "Please fill in all required fields")
      return
    }
    if (!user?.uid) {
      Alert.alert("Transaction", "Sign in before saving a transaction.")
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
        navigation.goBack()
        Alert.alert(
          "Transaction",
          oldTransaction?.id
            ? "Transaction updated successfully"
            : "Transaction added successfully",
        )
      } else {
        Alert.alert("Transaction", result.msg || "Could not save transaction.")
      }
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
        navigation.goBack()
        Alert.alert("Transaction", "Transaction deleted successfully")
      } else {
        Alert.alert("Transaction", result.msg || "Could not delete transaction.")
      }
    } finally {
      if (!saved) {
        exit.retry()
        submission.retry()
        if (submission.active()) setLoading(false)
      }
    }
  }

  //Function show delete alert for deleting wallet
  const showDeleteAlert = () => {
    Alert.alert(
      "Delete Transaction",
      "Are you sure you want to delete this transaction?  \nThis action will delete all data related to this transaction.",
      [
        { text: "Cancel", onPress: () => {}, style: "cancel" },
        {
          text: "Delete",
          onPress: () => OnDelete(),
          style: "destructive",
        },
      ],
    )
  }

  // const renderLabel = () => {
  //   if (value || isFocus) {
  //     return (
  //       <Text style={[styles.label, isFocus && { color: "blue" }]}>
  //         Dropdown label
  //       </Text>
  //     );
  //   }
  //   return null;
  // };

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
            <Typo color={colors.neutral200} size={16}>
              Type
            </Typo>
            {/* drop down input */}
            <Dropdown
              style={styles.dropDownContainer}
              activeColor={colors.neutral700}
              placeholderStyle={styles.dropdownPlaceholder}
              selectedTextStyle={styles.dropDownSelectedText}
              iconStyle={styles.dropDownIcon}
              data={transactionTypes}
              maxHeight={300}
              labelField="label"
              valueField="value"
              itemTextStyle={styles.dropDownItemText}
              itemContainerStyle={styles.dropdownItemContainer}
              containerStyle={styles.dropDownListContainer}
              value={transaction.type}
              onChange={(item) => {
                setTransactionData({ ...transaction, type: item.value })
              }}
            />
          </View>

          {/* inputContainer */}
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Wallet</Typo>
            {walletLoading && <Typo size={13}>Loading wallets...</Typo>}
            {walletError && (
              <Typo size={13} color={colors.rose}>
                {walletError}
              </Typo>
            )}
            {/* drop down input */}
            <Dropdown
              style={styles.dropDownContainer}
              activeColor={colors.neutral700}
              placeholderStyle={styles.dropdownPlaceholder}
              selectedTextStyle={styles.dropDownSelectedText}
              iconStyle={styles.dropDownIcon}
              data={wallets?.map((wallet) => ({
                label: !walletCurrency(wallet) ? wallet.name + " (currency unconfirmed)" : hidden ? wallet.name : `${wallet?.name} (${amountText({ minor: wallet.amountMinorUnits!, currency: walletCurrency(wallet) ?? "" }, locale)})`,
                value: wallet?.id,
              }))}
              maxHeight={300}
              labelField="label"
              valueField="value"
              itemTextStyle={styles.dropDownItemText}
              itemContainerStyle={styles.dropdownItemContainer}
              containerStyle={styles.dropDownListContainer}
              placeholder={"Select a wallet"}
              value={transaction.walletId}
              onChange={(item) => {
                setTransactionData({
                  ...transaction,
                  walletId: item.value || "",
                })
              }}
            />
          </View>

          {/* expense category Container */}
          {transaction.type === "expense" && (
            <View style={styles.inputContainer}>
              <Typo color={colors.neutral200} size={16}>
                Expense Category
              </Typo>
              {/* drop down input */}
              <Dropdown
                style={styles.dropDownContainer}
                activeColor={colors.neutral700}
                placeholderStyle={styles.dropdownPlaceholder}
                selectedTextStyle={styles.dropDownSelectedText}
                iconStyle={styles.dropDownIcon}
                data={Object.values(expenseCategories)}
                maxHeight={300}
                labelField="label"
                valueField="value"
                itemTextStyle={styles.dropDownItemText}
                itemContainerStyle={styles.dropdownItemContainer}
                containerStyle={styles.dropDownListContainer}
                placeholder={"Select a category"}
                value={transaction.category}
                onChange={(item) => {
                  setTransactionData({
                    ...transaction,
                    category: item.value || "",
                  })
                }}
              />
            </View>
          )}

          {/* input Container end */}

          {/* Date picker */}
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200} size={16}>
              Date
            </Typo>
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
            <Typo color={colors.neutral200} size={16}>
              Amount
            </Typo>
            <TextInputComponent
              editable={!loading}
              keyboardType="decimal-pad"
              value={draft}
              onChangeText={setDraft}
            />
          </View>

          {/* description of transaction */}

          <View style={styles.inputContainer}>
            <View style={styles.flexRow}>
              <Typo color={colors.neutral200} size={16}>
                Description
              </Typo>
              <Typo color={colors.neutral500} size={14}>
                {" "}
                (Optional)
              </Typo>
            </View>
            <TextInputComponent
              editable={!loading}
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
              <Typo color={colors.neutral200} size={16}>
                Receipt
              </Typo>
            </View>
            <Typo color={colors.neutral350} size={14}>
              {transaction.image ? "Existing receipt retained." : "Uploads unavailable pending private storage."}
            </Typo>
          </View>
        </ScrollView>
      </View>
      {/* footer area*/}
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
  androidDropDown: {
    height: verticalScale(54),
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    fontSize: verticalScale(14),
    color: colors.white,
    borderColor: colors.neutral350,
    borderRadius: radius._17,
    borderCurve: "continuous",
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
  dropDownContainer: {
    height: verticalScale(54),
    borderWidth: 1,
    borderColor: colors.neutral350,
    paddingHorizontal: spacingX._15,
    borderRadius: radius._15,
    borderCurve: "continuous",
  },
  dropDownItemText: {
    color: colors.white,
  },
  dropDownSelectedText: {
    color: colors.white,
    fontSize: verticalScale(14),
  },
  dropDownListContainer: {
    backgroundColor: colors.neutral900,
    borderRadius: radius._15,
    borderCurve: "continuous",
    paddingVertical: spacingY._7,
    top: 5,
    borderColor: colors.neutral500,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 5,
  },
  dropdownPlaceholder: {
    color: colors.white,
  },
  dropdownItemContainer: {
    borderRadius: radius._15,
    marginHorizontal: spacingX._7,
  },
  dropDownIcon: {
    height: verticalScale(30),
    tintColor: colors.neutral350,
  },
  transactionDesc: {
    flexDirection: "row",
    height: verticalScale(100),
    alignItems: "flex-start",
    paddingVertical: 15,
  },
})

export default TransactionModal
