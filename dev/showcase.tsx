import React, { useState } from "react";
import { ScrollView, StatusBar, View } from "react-native";
import { PreviewRoot } from "./preview-root";
import { ArrowDownLeft, ArrowUpRight, Moon, Sun } from "phosphor-react-native";
import Animated from "react-native-reanimated";
import { Button, Field, IconButton, Segments } from "@/components/ui/controls";
import { FinancialCard, Money, TransactionRow } from "@/components/ui/finance";
import { enter, exit, reflow, useMotionPolicy } from "@/components/ui/motion";
import { BottomSheet, EmptyState, ErrorState, Header, ModalContainer, Screen, Skeleton } from "@/components/ui/surfaces";
import { Label, ThemeProvider, useColors } from "@/components/ui/theme";
import { Scheme, space } from "@/components/ui/tokens";

const states = ["Activity", "Loading", "Empty", "Error"] as const;

export default function Showcase() {
  const [scheme, setScheme] = useState<Scheme>("dark");
  return (
    <PreviewRoot>{() => (
      <ThemeProvider scheme={scheme}>
        <StatusBar barStyle={scheme === "dark" ? "light-content" : "dark-content"} />
        <Gallery dark={scheme === "dark"} toggle={() => setScheme(scheme === "dark" ? "light" : "dark")} />
      </ThemeProvider>
    )}</PreviewRoot>
  );
}

function Gallery({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  const { reduced } = useMotionPolicy();
  const c = useColors();
  const [state, setState] = useState<typeof states[number]>("Activity");
  const [panel, setPanel] = useState<"income" | "expense" | "note" | null>(null);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState("");
  const close = () => setPanel(null);
  const ThemeIcon = dark ? Sun : Moon;
  const income = panel === "income";
  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingVertical: space.xl, gap: space.lg }}>
        <Header title="Finote Studio" action={<IconButton label={dark ? "Use light theme" : "Use dark theme"}
          onPress={toggle} icon={<ThemeIcon color={c.accent} size={23} />} />} />
        <FinancialCard title="Sample balance" minor={1284600} currency="INR">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.lg, marginTop: space.md }}>
            <Money minor={1400000} currency="INR" direction="income" />
            <Money minor={115400} currency="INR" direction="expense" />
          </View>
        </FinancialCard>
        <Segments options={states} value={state} onChange={setState} />
        <Animated.View key={state} entering={reduced ? undefined : enter} exiting={reduced ? undefined : exit} style={{ gap: space.sm }}>
          {state === "Activity" && <>
            <TransactionRow title="Morning coffee" detail="Dining · Today" minor={115400} currency="INR"
              direction="expense" icon={<ArrowUpRight color={c.expense} />} onPress={() => setPanel("expense")} />
            <TransactionRow title="Studio invoice" detail="Freelance · Yesterday" minor={1400000} currency="INR"
              direction="income" icon={<ArrowDownLeft color={c.income} />} onPress={() => setPanel("income")} />
          </>}
          {state === "Empty" && <EmptyState title="No activity yet" hint="Transactions will appear here." />}
          {state === "Loading" && <><Skeleton /><Skeleton /></>}
          {state === "Error" && <ErrorState message="Activity could not be loaded." retry={() => setState("Activity")} />}
        </Animated.View>
        <Animated.View layout={reduced ? undefined : reflow} style={{ gap: space.md }}>
          <Field label="Sample note" placeholder="Add a short note" value={note} onChangeText={setNote}
            error={note.length > 60 ? "Use up to 60 characters." : undefined} />
          <Button label="Preview note" disabled={!note.trim() || note.length > 60}
            onPress={() => { setSaved(note); setPanel("note"); }} />
          <Button secondary label="Reset examples" onPress={() => { setNote(""); setState("Activity"); }} />
          <Label variant="caption" tone="muted">Local examples only. Nothing is saved.</Label>
        </Animated.View>
      </ScrollView>
      <BottomSheet visible={panel === "income" || panel === "expense"} onClose={close}
        title={income ? "Studio invoice" : "Morning coffee"}>
        <Money direction={income ? "income" : "expense"} minor={income ? 1400000 : 115400} currency="INR" />
      </BottomSheet>
      <ModalContainer visible={panel === "note"} title="Note preview" onClose={close}>
        <Label>{saved}</Label>
      </ModalContainer>
    </Screen>
  );
}
