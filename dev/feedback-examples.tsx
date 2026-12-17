import React, { useState } from "react";
import { Benchmark, BenchmarkControls } from "./motion-benchmark";
import { defaultMotionProfile, RefinedMotion, RestoreGestureTiming } from "@/utils/motion-profile";
import { View } from "react-native";
import { EmptyState, Skeleton } from "@/components/ui/surfaces";
import { FinancialCard, Money } from "@/components/ui/finance";
import { Picker } from "@/components/ledger";
import { Button, Field } from "@/components/ui/controls";
import { InlineNotice } from "@/components/ui/notice";
import { Label } from "@/components/ui/theme";
import { useMotionPolicy } from "@/components/ui/motion";
import { useFeedback } from "@/hooks/use-feedback";
import { usePreferences } from "@/context/preferences";
import { outcome, walletNameError } from "@/utils/feedback";

const Compare = React.createContext<(value: number) => void>(() => {});
export function Comparison({ children }: React.PropsWithChildren) {
  const [candidate, set] = useState<number>(defaultMotionProfile);
  return <Compare.Provider value={set}><RefinedMotion.Provider value={candidate !== 0}>
    <RestoreGestureTiming.Provider value={candidate === 2}><Benchmark>
    {children}
  </Benchmark></RestoreGestureTiming.Provider></RefinedMotion.Provider></Compare.Provider>;
}

const options = Array.from({ length: 30 }, (_, i) => ({ id: String(i), name: "Sample " + (i + 1) }));

export function FeedbackExamples() {
  const [open, toggle] = useState(false);
  const [value, choose] = useState("");
  const [name, change] = useState("");
  const replacement = React.useRef(0);
  const [pending, wait] = useState(false);
  const feedback = useFeedback();
  const compare = React.useContext(Compare);
  const { reduced, refined } = useMotionPolicy();
  const prefs = usePreferences();
  const v2 = React.useContext(RestoreGestureTiming);
  const profile = v2 ? "Performance v2" : refined ? "Refined v1" : "Original motion";
  const ask = (destructive: boolean) => feedback.confirm({
    title: destructive ? "Remove sample?" : "Continue preview?",
    message: "Synthetic feedback only. No account data will change.",
    cancel: "Cancel", action: destructive ? "Remove sample" : "Continue", destructive,
    accept: () => feedback.notify("Sample confirmed"),
    reject: () => feedback.notify("Sample kept", "info"),
  });
  return <View style={{ gap: 12 }}>
    <Button secondary label="Feedback examples" onPress={() => toggle(!open)} />
    {open && <>
      <Label variant="label">Motion comparison / {profile}</Label>
      <Button secondary label={refined ? "Use original motion" : "Use refined motion"} onPress={() => compare(refined ? 0 : 1)} />
      <Button secondary label={v2 ? "Return to refined v1" : "Use performance v2"} onPress={() => compare(v2 ? 1 : 2)} />
      <BenchmarkControls profile={profile} />
      <Label>Preview with {prefs?.scheme} theme and {reduced ? "reduced" : "standard"} motion. Change both in Settings.</Label>
      <Button label="Sample success" onPress={() => feedback.notify("Sample saved")} />
      <Button secondary label="Replace motion notice" onPress={() => feedback.notify("Sample update " + ++replacement.current, "info")} />
      <Button secondary label="Repeat notice three times" onPress={() => {
        for (let i = 0; i < 3; i++) feedback.notify("One sample notice", "info");
      }} />
      <Button secondary label="Sample confirmation" onPress={() => ask(false)} />
      <Button secondary label="Sample destructive dialog" onPress={() => ask(true)} />
      <Field label="Sample wallet name" value={name} onChangeText={change} error={walletNameError(name)} />
      <Picker label="Sample sheet" options={options} value={value} onChange={choose} />
      <InlineNotice message={outcome({ success: false, msg: "Insufficient balance" }, "").message} />
      <FinancialCard title="Synthetic maximum" minor={7036874417766399} currency="INR">
        <Money minor={0} currency="INR" direction="expense" />
        <Money minor={-1} currency="USD" />
      </FinancialCard>
      {pending ? <Skeleton label="Motion sample loading" /> : <EmptyState title="Motion sample empty" hint="Toggle the sample response below." />}
      <InlineNotice kind={pending ? "pending" : "critical"}
        message={pending ? "Waiting for sample confirmation..." : outcome(undefined, "").message} />
      <Button secondary label={pending ? "Simulate interrupted response" : "Simulate pending response"}
        onPress={() => wait(!pending)} />
    </>}
  </View>;
}
