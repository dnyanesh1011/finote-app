import { requirements } from "@/utils/password-policy";
import React, { useEffect, useRef, useState } from "react";
import { AppState, Keyboard, View } from "react-native";
import type { AuthContextType } from "@/types";
import { useDraftExit } from "@/hooks/use-draft-exit";
import { useFeedback } from "@/hooks/use-feedback";
import { passwordError } from "@/utils/feedback";
import { recoveryEmail, resetAccepted } from "@/utils/account-security";
import { Page } from "./account";
import { Button, Field } from "./ui/controls";
import { InlineNotice } from "./ui/notice";
import { Label, useLayout } from "./ui/theme";
import { space } from "./ui/tokens";

const empty = { current: "", next: "", repeat: "" };
const labels = { current: "Current password", next: "New password", repeat: "Confirm new password" };
type Key = keyof typeof empty;

export function Checklist({ value, email, repeat }: { value:string; email:string; repeat:string }) {
  const missing: string[] = requirements(value,email).filter(([ok]) => !ok).map(([,label]) => label);
  if (value !== repeat) missing.push("Matching confirmation");
  return <View style={{ gap:space.xs }}>
    <Label variant="caption" tone="muted">16+ characters recommended. Symbols optional.</Label>
    <Label variant="caption" accessibilityLiveRegion="polite" tone={missing.length ? "muted" : "income"}>
      {missing.length ? missing.join(" / ") : "Password requirements met"}
    </Label>
  </View>;
}

export function PasswordForm({ update, back, email = "" }: { email?: string; update: AuthContextType["updatePassword"]; back: () => void }) {
  const { stacked } = useLayout();
  const [values, set] = useState(empty);
  const [visible, reveal] = useState<Partial<Record<Key, boolean>>>({});
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const feedback = useFeedback();
  const exit = useDraftExit(!!(values.current || values.next || values.repeat));
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active") reveal({});
      if (state === "background") set(empty);
    });
    return () => sub.remove();
  }, []);
  async function submit() {
    if (lock.current || !feedback.active()) return;
    const issue = passwordError(values.current, values.next, values.repeat, email);
    if (issue) return report(issue);
    if (!exit.begin()) return report("Finish the pending action before trying again.");
    lock.current = true;
    report("");
    wait(true);
    Keyboard.dismiss();
    reveal({});
    set(empty);
    try {
      const result = await update(values.current, values.next);
      if (!feedback.active()) return;
      if (result.success) {
        exit.saved();
        feedback.notify("Password updated");
        back();
        return;
      }
      report(result.msg || "Password change unconfirmed. Check your sign-in before retrying.");
    } catch {
      if (feedback.active()) report("Password change unconfirmed. Reconnect and check your sign-in.");
    }
    if (feedback.active()) { lock.current = false; exit.retry(); wait(false); }
  }
  return <Page title="Change password" back={back} footer={<>
    <InlineNotice message={error} />
    {busy && <InlineNotice kind="pending" message="Verifying your identity and requesting the change..." />}
    <Button label="Update password" loading={busy} onPress={submit} />
  </>}>
    <Label tone="muted">Verify this change with your current password.</Label>
    {(Object.keys(labels) as Key[]).map(key => {
      const shown = !!visible[key];
      return <View key={key} style={{ flexDirection: stacked ? "column" : "row", alignItems: stacked ? "stretch" : "flex-end", gap:space.sm }}>
        <View style={stacked ? undefined : {flex:1}}><Field label={labels[key]} value={values[key]} secureTextEntry={!shown} editable={!busy}
          autoCapitalize="none" autoCorrect={false} importantForAutofill="yes"
          returnKeyType={key === "repeat" ? "done" : "default"} onSubmitEditing={key === "repeat" ? submit : undefined}
          autoComplete={key === "current" ? "current-password" : "new-password"}
          textContentType={key === "current" ? "password" : "newPassword"}
          onChangeText={text => { set(old => ({ ...old, [key]: text })); report(""); }} /></View>
        <Button icon={<Label variant="label" tone="accent">{shown ? "Hide" : "Show"}</Label>} secondary disabled={busy} label={(shown ? "Hide " : "Show ") + labels[key].toLowerCase()}
          onPress={() => reveal(previous => ({ ...previous, [key]: !previous[key] }))} />
      </View>;
    })}
    {!busy && <Checklist value={values.next} repeat={values.repeat} email={email} />}
    <Label variant="caption" tone="muted">Fields clear on submission or when you leave the app. Forgotten your password? Sign out and choose Forgot password on the login screen.</Label>
  </Page>;
}

export function RecoveryForm({ request, back }: { request: AuthContextType["forgotPassword"]; back: () => void }) {
  const [email, set] = useState("");
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const [accepted, done] = useState(false);
  const lock = useRef(false);
  const feedback = useFeedback();
  async function submit() {
    if (lock.current || !feedback.active()) return;
    const address = email.trim();
    if (!recoveryEmail.safeParse(address).success) return report("Enter a valid email address.");
    lock.current = true;
    Keyboard.dismiss();
    wait(true);
    report("");
    try {
      const result = await request(address);
      if (!feedback.active()) return;
      if (result.success) { done(true); set(""); }
      else report(result.msg || "Request unconfirmed. Check your connection and try again.");
    } catch {
      if (feedback.active()) report("Request unconfirmed. Check your connection and try again.");
    } finally {
      if (feedback.active()) { lock.current = false; wait(false); }
    }
  }
  return <Page title="Reset password" back={back}>
    {accepted ? <>
      <InlineNotice kind="info" message={resetAccepted} />
      <Button label="Return to login" onPress={back} />
      <Button secondary label="Use another email" onPress={() => done(false)} />
    </> : <>
      <Label tone="muted">Request a reset link for your sign-in email. You can go back while waiting. A submitted request cannot be withdrawn.</Label>
      <Field label="Email address" value={email} keyboardType="email-address" autoComplete="email" onSubmitEditing={submit} returnKeyType="send"
        autoCapitalize="none" autoCorrect={false} editable={!busy}
        onChangeText={value => { set(value); report(""); }} />
      <InlineNotice message={error} />
      {busy && <InlineNotice kind="pending" message="Requesting instructions..." />}
      <Button label="Request reset link" loading={busy} onPress={submit} />
    </>}
  </Page>;
}
