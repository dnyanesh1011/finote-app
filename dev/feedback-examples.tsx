import React, { useState } from "react";
import { View } from "react-native";
import { Picker } from "@/components/ledger";
import { Button, Field } from "@/components/ui/controls";
import { InlineNotice } from "@/components/ui/notice";
import { Label } from "@/components/ui/theme";
import { useMotionPolicy } from "@/components/ui/motion";
import { useFeedback } from "@/hooks/use-feedback";
import { usePreferences } from "@/context/preferences";
import { outcome, walletNameError } from "@/utils/feedback";

const options = Array.from({ length: 30 }, (_, i) => ({ id: String(i), name: "Sample " + (i + 1) }));

export function FeedbackExamples() {
  const [open, toggle] = useState(false);
  const [value, choose] = useState("");
  const [name, change] = useState("");
  const [pending, wait] = useState(false);
  const feedback = useFeedback();
  const { reduced } = useMotionPolicy();
  const prefs = usePreferences();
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
      <Label>Preview with {prefs?.scheme} theme and {reduced ? "reduced" : "standard"} motion. Change both in Settings.</Label>
      <Button label="Sample success" onPress={() => feedback.notify("Sample saved")} />
      <Button secondary label="Repeat notice three times" onPress={() => {
        for (let i = 0; i < 3; i++) feedback.notify("One sample notice", "info");
      }} />
      <Button secondary label="Sample confirmation" onPress={() => ask(false)} />
      <Button secondary label="Sample destructive dialog" onPress={() => ask(true)} />
      <Field label="Sample wallet name" value={name} onChangeText={change} error={walletNameError(name)} />
      <Picker label="Sample sheet" options={options} value={value} onChange={choose} />
      <InlineNotice message={outcome({ success: false, msg: "Insufficient balance" }, "").message} />
      <InlineNotice kind={pending ? "pending" : "critical"}
        message={pending ? "Waiting for sample confirmation..." : outcome(undefined, "").message} />
      <Button secondary label={pending ? "Simulate interrupted response" : "Simulate pending response"}
        onPress={() => wait(!pending)} />
    </>}
  </View>;
}
