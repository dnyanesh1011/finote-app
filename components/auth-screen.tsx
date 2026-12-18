import React, { useEffect, useRef, useState } from "react";
import { AppState, Keyboard, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/context/auth-context";
import { useFeedback } from "@/hooks/use-feedback";
import { recoveryEmail, nameError } from "@/utils/account-security";
import { policyError } from "@/utils/password-policy";
import { Page } from "./account";
import { Checklist } from "./account-credentials";
import { Button, Field } from "./ui/controls";
import { Label, useColors } from "./ui/theme";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "./ui/surfaces";
import { glass, material, space } from "./ui/tokens";
import { InlineNotice } from "./ui/notice";

export function Welcome() {
  const c = useColors();
  return <Screen>
    <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ flexGrow:1,justifyContent:"space-between",paddingVertical:space.xxl,gap:space.xl }}>
      <View style={{flexDirection:"row",alignItems:"center",gap:space.md}}>
        <View accessible={false} style={{width:36,height:36,justifyContent:"center",gap:4}}>
          {[34,24,14].map((width,i)=><View key={width} style={{width,height:7,borderRadius:4,
            backgroundColor:c.accent,opacity:1-i*0.18,transform:[{skewX:"-18deg"}]}} />)}
        </View>
        <Label variant="section">Finote</Label>
      </View>
      <View style={{gap:space.lg}}>
        <View accessible={false} importantForAccessibility="no-hide-descendants" style={{height:154,marginHorizontal:space.xl}}>
          <View style={{...glass(c,"selection"),position:"absolute",top:10,left:10,right:0,bottom:26,transform:[{rotate:"8deg"}]}} />
          <LinearGradient colors={material(c).financial} start={{x:0,y:0}} end={{x:1,y:1}}
            style={{...glass(c,"financial"),position:"absolute",top:20,left:0,right:12,bottom:8,
              transform:[{rotate:"-6deg"}],padding:space.xl,justifyContent:"flex-end"}}>
            <View style={{flexDirection:"row",gap:6,alignItems:"flex-end"}}>
              {[18,32,25,48,38,62].map(height=><View key={height} style={{width:12,height,borderRadius:6,backgroundColor:c.accent}} />)}
            </View>
          </LinearGradient>
        </View>
        <Label accessibilityRole="header" variant="display">Your money,{"\n"}at a glance.</Label>
        <Label tone="muted">See what came in, what went out and what each wallet holds.</Label>
      </View>
      <View style={{gap:space.sm}}>
        <Button label="Sign in" onPress={() => router.navigate("/(auth)/login")} />
        <Button secondary label="Create account" onPress={() => router.navigate("/(auth)/sign-up")} />
      </View>
    </ScrollView>
  </Screen>;
}

export function Access({ register = false }: { register?:boolean }) {
  const { login, signUp } = useAuth();
  const feedback = useFeedback();
  const [email,address] = useState("");
  const [name,rename] = useState("");
  const [value,set] = useState("");
  const [repeat,confirm] = useState("");
  const [shown,reveal] = useState(false);
  const [busy,wait] = useState(false);
  const [error,report] = useState("");
  const pending = useRef(false);
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active") reveal(false);
      if (state === "background") { set(""); confirm(""); }
    });
    return () => sub.remove();
  },[]);
  const title = register ? "Create account" : "Sign in";
  async function submit() {
    if (pending.current || !feedback.active()) return;
    if (register && nameError(name)) return report(nameError(name));
    if (!recoveryEmail.safeParse(email.trim()).success) return report("Enter a valid email address.");
    if (!value) return report("Enter your password.");
    if (register && policyError(value,email)) return report(policyError(value,email));
    if (register && repeat !== value) return report("Passwords do not match.");
    pending.current = true;
    wait(true);
    report("");
    Keyboard.dismiss();
    reveal(false);
    try {
      const result = register ? await signUp(email.trim(),value,name.trim()) : await login(email.trim(),value);
      if (feedback.active() && !result.success) report(result.msg || "Check your details and connection.");
    } catch {
      if (feedback.active()) report("Check your connection and try again.");
    } finally {
      pending.current = false;
      if (feedback.active()) { wait(false); set(""); confirm(""); }
    }
  }
  return <Page title={title} back={() => router.back()}>
    <View style={{ paddingVertical:space.md, gap:space.md }}>
      <Label variant="label" tone="accent">Finote</Label>
      {register && <Field label="Display name" value={name} autoComplete="name" editable={!busy} onChangeText={rename} />}
      <Field label="Email address" value={email} keyboardType="email-address" autoComplete="email"
        autoCapitalize="none" autoCorrect={false} editable={!busy} onChangeText={address} />
      <Field label="Password" value={value} secureTextEntry={!shown} autoCapitalize="none" autoCorrect={false}
        importantForAutofill="yes" autoComplete={register ? "new-password" : "current-password"}
        editable={!busy} onChangeText={set} onSubmitEditing={register ? undefined : submit} />
      {register && <>
        <Field label="Confirm password" value={repeat} editable={!busy} onChangeText={confirm} secureTextEntry={!shown}
          autoComplete="new-password" autoCapitalize="none" autoCorrect={false} onSubmitEditing={submit} />
        <Checklist value={value} email={email} repeat={repeat} />
      </>}
      <Button secondary label={(shown ? "Hide" : "Show") + (register ? " passwords" : " password")}
        disabled={busy} onPress={() => reveal(!shown)} />
      <InlineNotice message={error} />
      <Button label={title} loading={busy} onPress={submit} />
    </View>
    {!register && <Button secondary label="Forgot password" disabled={busy} onPress={() => router.navigate("/(auth)/forgot-password")} />}
    <Button secondary disabled={busy} label={register ? "Sign in" : "Create account"}
      onPress={() => router.replace(register ? "/(auth)/login" : "/(auth)/sign-up")} />
  </Page>;
}
