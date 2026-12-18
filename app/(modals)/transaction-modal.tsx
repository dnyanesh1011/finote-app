import { useFeedback } from "@/hooks/use-feedback";
import { InlineNotice } from "@/components/ui/notice";
import { Picker,Tile } from "@/components/ledger"
import { outcome, reviewHelp } from "@/utils/feedback"
import { useDraftExit } from "@/hooks/use-draft-exit"
import { useSubmission } from "@/hooks/use-submission"
import { usePreferences, useVisibility } from "@/context/preferences"
import { Field, Button, IconButton, Segments } from "@/components/ui/controls"
import { Screen, Header } from "@/components/ui/surfaces"
import { Label, useColors, useType } from "@/components/ui/theme"
import { glass, space } from "@/components/ui/tokens"
import { hints, eligibleWallet } from "@/utils/transaction-defaults"
import { expenseCategories } from "@/constants/data"
import { useAuth } from "@/context/auth-context"
import { useWallets } from "@/context/wallet-feed"
import { walletCurrency } from "@/utils/analytics"
import { walletLabel,amountText } from "@/components/ui/amount"
import {
  createTransactionId,
  createOrUpdateTransaction,
  deleteTransaction,
} from "@/services/transaction-service"
import { TransactionType } from "@/types"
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
  ScrollView,
  View,
} from "react-native"


const TransactionModal = () => {
  const { hidden } = useVisibility()
  const prefs = usePreferences()
  const c = useColors()
  const large = useType("display")
  const locale = prefs?.locale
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
  const [note, expand] = useState(!!oldTransaction.description)
  const defaultWallet = React.useRef<string | null>(null)
  const exit = useDraftExit(draft !== String(oldTransaction.amount ?? "") ||
    transaction.type !== (oldTransaction.type === "income" ? "income" : "expense") ||
    transaction.walletId !== (oldTransaction.walletId ?? defaultWallet.current ?? "") ||
    transaction.description !== (oldTransaction.description ?? "") ||
    transaction.category !== (oldTransaction.category ?? "") ||
    (transaction.date as Date).toDateString() !== (originalDate as Date).toDateString())

  const { data: wallets, loading: walletLoading, error: walletError, retry: retryWallets, cached: walletCached } = useWallets()

  const uid = user?.uid
  useEffect(() => {
    if (!uid || oldTransaction.id || walletLoading || walletError || defaultWallet.current !== null || transaction.walletId) return
    const id = hints.pick(wallets,uid)?.id ?? ""
    defaultWallet.current = id
    if (id) setTransactionData(prev => ({...prev,walletId:id}))
  },[uid,oldTransaction.id,walletLoading,walletError,wallets,transaction.walletId])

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
    if (walletId && (walletLoading || walletError || !selected || !eligibleWallet(selected,uid))) {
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
        if (selected && !oldTransaction.id) hints.remember(selected,user.uid,type === "expense" ? category : undefined)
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
  const eligible = wallets.filter(w => eligibleWallet(w,uid))
  const selected = eligible.find(w => w.id === transaction.walletId)
  const expense = transaction.type === "expense"
  const editing = !!oldTransaction.id
  const categories = Object.values(expenseCategories).sort((a,b) =>
    hints.frequency(uid,b.value) - hints.frequency(uid,a.value))
  return <Screen>
    <Header title={editing ? "Edit transaction" : "New transaction"} action={
      <IconButton label="Back" disabled={loading} icon={<Icons.ArrowLeft color={c.ink} size={22} />}
        onPress={() => navigation.goBack()} />} />
    <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
      <View pointerEvents={loading ? "none" : "auto"} accessibilityElementsHidden={loading}
        importantForAccessibility={loading ? "no-hide-descendants" : "auto"} style={{ gap:space.sm,paddingVertical:space.md }}>
        <Segments options={["Expense","Income"] as const} value={expense ? "Expense" : "Income"}
          onChange={type => { report(""); setTransactionData({...transaction,type:type.toLowerCase(),category:""}) }} />
        <View style={c.previous ? {...glass(c),padding:space.md} : {paddingVertical:space.sm}}>
          <Field label={"Amount " + (selected?.currencyCode ?? "(choose wallet)")} value={draft}
            keyboardType="decimal-pad" autoCorrect={false} editable={!loading} placeholder="0.00"
            style={{ ...large,fontVariant:["tabular-nums"],color:expense ? c.expense : c.income }}
            error={amountError} onChangeText={value=>{setDraft(value); setAmountError(""); report("")}} />
        </View>
        {walletLoading && <InlineNotice kind="pending" message="Loading wallets..." />}
        {walletError && <Button secondary label="Retry loading wallets" onPress={retryWallets} />}
        {walletCached && <InlineNotice kind="info" message="Wallet data may be out of date. Reconnect before saving." />}
        {eligible.length !== wallets.length && <InlineNotice kind="info" message={reviewHelp.blocked} />}
        <View style={{...glass(c),overflow:"hidden"}}>
        {eligible.length ? <Picker label="Wallet" value={transaction.walletId}
          options={eligible.map(w=>({id:w.id,name:walletLabel(w.name,walletCurrency(w)!,hidden ? undefined :
            amountText({minor:w.amountMinorUnits!,currency:walletCurrency(w)!},locale))}))}
          onChange={walletId=>{report(""); setTransactionData({...transaction,walletId})}} /> :
          !walletLoading && !walletError && !walletCached && <Label>Create or confirm a wallet before saving.</Label>}
        {expense && <Picker label="Expense category" value={transaction.category ?? ""}
          options={categories.map(item=>({id:item.value,name:item.label}))}
          onChange={category=>{report("");setTransactionData({...transaction,category})}} />}
        <Tile row label={"Date / "+formatUtcCalendarDate(utcMidnightFromPickerDate(transaction.date as Date))} onPress={()=>setShowDatePicker(!showDatePicker)}>
          <View style={{flexDirection:"row",alignItems:"center",gap:space.sm}}>
            <Label variant="caption" tone="muted">Date</Label>
            <Label variant="label" style={{flex:1}}>{formatUtcCalendarDate(transaction.date as Date)}</Label>
            <Label tone="accent">{showDatePicker ? "Done" : "\u203a"}</Label>
          </View>
        </Tile>
        {showDatePicker && <DateTimePicker themeVariant={prefs?.scheme} textColor={c.ink}
          value={transaction.date as Date} mode="date" display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onDateChange} />}
        <Tile row label={note ? "Hide note" : transaction.description ? "Show note" : "Add note"} onPress={()=>expand(!note)}>
          <Label tone="accent" variant="label">{note ? "Hide note" : transaction.description ? "Show note" : "+ Add note"}</Label>
        </Tile>
        </View>
        {note && <Field label="Note (optional)" editable={!loading} value={transaction.description} multiline
          onChangeText={description=>setTransactionData({...transaction,description})} />}
        <Label variant="caption" tone="muted">{transaction.image ? "Existing receipt retained." : "Receipts / uploads unavailable"}</Label>
        {editing && <Button secondary label="Delete transaction" disabled={loading} onPress={showDeleteAlert} />}
      </View>
    </ScrollView>
    <InlineNotice message={amountError ? "" : error} />
    <Button label={editing ? "Save changes" : expense ? "Save expense" : "Save income"}
      loading={loading} onPress={onSubmit} />
  </Screen>
}

export default TransactionModal
