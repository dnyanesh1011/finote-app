import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Fingerprint, LockKey } from "phosphor-react-native";
import { StatusBar } from "expo-status-bar";
import { usePreferences } from "@/context/preferences";
import { Button,Field } from "./ui/controls";
import { Reveal, Screen } from "./ui/surfaces";
import { Label,useColors } from "./ui/theme";
import { glass,space } from "./ui/tokens";

type Props = {
  passwordLinked:boolean; busy:boolean; unavailable:string; message:string;
  verify:(password?:string)=>void;
};
export function LockScreen({passwordLinked,busy,unavailable,message,verify}:Props) {
  const [online,choose]=React.useState(false);
  const [password,set]=React.useState("");
  const c=useColors();
  const scheme=usePreferences()?.scheme;
  const Icon=online ? LockKey : Fingerprint;
  function submit(){
    if (!password || busy) return;
    verify(password);
    set("");
  }
  return <Screen>
    <StatusBar style={scheme==="light"?"dark":"light"} />
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":"height"}>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,justifyContent:"center",gap:space.xl,paddingVertical:space.xl}}>
        <View style={{alignItems:"center",gap:space.md}}>
          <Label tone="accent" variant="section">Finote</Label>
          <View accessible={false} style={{...glass(c,"floating"),borderRadius:64,padding:space.xl}}>
            <Reveal key={String(online)}><Icon size={56} color={c.accent} weight="duotone" /></Reveal>
          </View>
          <Label variant="heading" accessibilityRole="header">Finote is locked</Label>
          <Label style={{textAlign:"center"}} tone="muted">{online ? "Verify your account online to unlock." :
            unavailable || "Use your enrolled biometric to continue."}</Label>
        </View>
        <Reveal key={online ? "online" : "local"} style={{gap:space.md}}>
          {online ? <>
            <Field label="Account password" secureTextEntry autoCapitalize="none" autoCorrect={false}
              editable={!busy} value={password} onChangeText={set} autoComplete="current-password" onSubmitEditing={submit} />
            <Button label="Verify online and unlock" loading={busy} disabled={!password} onPress={submit} />
            <Button secondary disabled={busy} label="Back to biometrics" onPress={()=>{set("");choose(false);}} />
          </> : <>
            {!unavailable && <Button label="Unlock with biometrics" loading={busy} onPress={()=>verify()} />}
            {passwordLinked && <Button secondary disabled={busy} label="Use account password" onPress={()=>choose(true)} />}
          </>}
          <Label accessibilityLiveRegion="polite" style={{textAlign:"center"}} tone={busy?"muted":"expense"}>
            {busy ? "Verifying..." : message}
          </Label>
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  </Screen>;
}
