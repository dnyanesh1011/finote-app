import { useTabPadding } from "./ui/tab-clearance";
import { CaptureStatus, DeviceLock } from "@/context/device-lock";
import { glass, radius, space } from "./ui/tokens";
import { useFeedback } from "@/hooks/use-feedback";
import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Switch, View } from "react-native";
import { InlineNotice } from "./ui/notice";
import { useDraftExit } from "@/hooks/use-draft-exit";
import Constants from "expo-constants";
import { ArrowLeft, ArrowUpRight, CaretRight, ShieldCheck, Question, Info, FileArrowDown, GearSix,
  MagnifyingGlass, Percent, UsersThree, SignOut } from "phosphor-react-native";
import { usePreferences, useVisibility } from "@/context/preferences";
import { nameError } from "@/utils/account-security";
import type { UserType } from "@/types";
import { inset, Picker, section, Tile } from "./ledger";
import { Button, Field, IconButton, Segments } from "./ui/controls";
import { Header, Screen } from "./ui/surfaces";
import { Label, useColors } from "./ui/theme";

export type Destination = "security" | "profile" | "edit" | "password" | "settings" | "wallet" | "statistics" |
  "help" | "search" | "rates" | "loan" | "split" | "export";
type Navigate = (destination: Destination) => void;
type Back = { back: () => void };

export function Page({ title, back, children, footer }: React.PropsWithChildren<{ footer?:React.ReactNode; title: string; back?: () => void }>) {
  const c = useColors();
  return <Screen>
    <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={[inset,useTabPadding()]}>
      <View style={section}>
        <Header title={title} action={back && <IconButton label="Back" onPress={back}
          icon={<ArrowLeft color={c.ink} size={22} />} />} />
        {children}
      </View>
    </ScrollView>
    {footer}
  </Screen>;
}

function Identity({ user }: { user: UserType }) {
  const c = useColors();
  const name = user?.name?.trim() || "My account";
  return <View style={{ flexDirection: "row", gap: space.lg, alignItems: "center" }}>
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ backgroundColor: c.raised, width: 64, height: 64, borderRadius: radius.pill,
        alignItems: "center", justifyContent: "center" }}>
        <Label variant="heading" tone="accent">{name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase()}</Label>
      </View>
    <View style={{ flex: 1,minWidth:0 }}>
      <Label variant="label">{name}</Label>
      <Label variant="caption" tone="muted">{user?.email}</Label>
    </View>
  </View>;
}

function useSignOut(logout:()=>Promise<boolean>){
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef(true);
  const locked = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const feedback = useFeedback();
  const exit = useDraftExit(false);
  function confirm() {
    if (locked.current) return;
    feedback.confirm({
      title: "Sign out?", message: "You will need to sign in again to access this account.",
      cancel: "Cancel", action: "Sign out", destructive: true, accept: async () => {
        if (!active.current || locked.current || !exit.begin()) return;
        locked.current = true;
        setBusy(true);
        try {
          const ok = await logout();
          if (active.current) setFailed(!ok);
        } catch { if (active.current) setFailed(true); }
        finally { locked.current = false; if (active.current) { exit.retry(); setBusy(false); } }
      },
    });
  }
  return {busy,failed,confirm};
}

function MenuRow({title,icon:Icon,onPress,destructive=false}:{
  title:string; icon:typeof GearSix; onPress:()=>void; destructive?:boolean;
}) {
  const c=useColors();
  const tint=destructive ? c.expense : c.accent;
  return <Tile row label={title} onPress={onPress}>
    <View style={{flexDirection:"row",gap:space.md,alignItems:"center"}}>
      <View style={{padding:6,borderRadius:radius.sm,backgroundColor:tint+"14"}}>
        <Icon size={20} color={tint} />
      </View>
      <Label variant="label" tone={destructive?"expense":"ink"} style={{flex:1}}>{title}</Label>
      <CaretRight color={c.muted} size={16} />
    </View>
  </Tile>;
}

function MenuGroup({title,children}:React.PropsWithChildren<{title:string}>){
  const c=useColors();
  return <View style={{gap:space.xs}}>
    <Label accessibilityRole="header" variant="caption" tone="muted">{title}</Label>
    <View style={{...glass(c),overflow:"hidden"}}>{children}</View>
  </View>;
}

export function More({ user, go, extra, logout }: { user: UserType; go: Navigate; extra?: React.ReactNode; logout:()=>Promise<boolean> }) {
  const {busy,failed,confirm}=useSignOut(logout);
  const [about,expand]=useState(false);
  return <Page title="More">
    <Tile label={"Open profile, " + (user?.name || user?.email || "My account")} onPress={() => go("profile")}>
      <Identity user={user} />
      <Label variant="caption" tone="accent">View and edit profile</Label>
    </Tile>
    {extra}
    <MenuGroup title="Preferences">
      <MenuRow title="Settings" icon={GearSix} onPress={()=>go("settings")} />
      <MenuRow title="Security and privacy" icon={ShieldCheck} onPress={()=>go("security")} />
    </MenuGroup>
    <MenuGroup title="Financial tools">
      <MenuRow title="Search transactions" icon={MagnifyingGlass} onPress={()=>go("search")} />
      <MenuRow title="Exchange rates" icon={ArrowUpRight} onPress={()=>go("rates")} />
      <MenuRow title="Loan calculator" icon={Percent} onPress={()=>go("loan")} />
      <MenuRow title="Split bill" icon={UsersThree} onPress={()=>go("split")} />
      <MenuRow title="Export transactions" icon={FileArrowDown} onPress={()=>go("export")} />
    </MenuGroup>
    <MenuGroup title="Support">
      <MenuRow title="Get Help" icon={Question} onPress={()=>go("help")} />
      <MenuRow title="About Finote" icon={Info} onPress={()=>expand(value=>!value)} />
      {about && <Label accessibilityLiveRegion="polite" style={{padding:space.md}}>Finote {Constants.expoConfig?.version ?? ""} / Personal finance. Reports use UTC. Wallet totals stay separate by currency.</Label>}
    </MenuGroup>
    <MenuGroup title="Account actions">
      {busy ? <InlineNotice kind="pending" message="Signing out..." /> :
        <MenuRow title="Sign out" icon={SignOut} destructive onPress={confirm} />}
      {failed && <InlineNotice message="Sign-out unconfirmed. Check your connection and retry." />}
    </MenuGroup>
  </Page>;
}

function Group({ title, children }: React.PropsWithChildren<{ title: string }>) {
  const c = useColors();
  return <View style={{ padding: space.md, gap: space.xs, ...glass(c),
    borderRadius: radius.lg }}>
    <Label accessibilityRole="header" variant="section">{title}</Label>
    {children}
  </View>;
}

export function Profile({ user, go, back, logout, retryProfile }: Back & {
  user: UserType; go: Navigate; logout: () => Promise<boolean>; retryProfile?: () => void;
}) {
  const {busy,failed,confirm}=useSignOut(logout);
  return <Page title="Profile" back={back}>
    <Group title="Account">
      <Identity user={user} />
      {user?.profileLoading && <InlineNotice kind="pending" message="Loading saved profile..." />}
      {user?.profileUnavailable && <>
        <InlineNotice message="Saved profile unavailable. Reconnect and try again." />
        {retryProfile && <Button secondary label="Retry profile" disabled={busy} onPress={retryProfile} />}
      </>}
      <Button label="Edit profile" disabled={busy || user?.profileLoading || user?.profileUnavailable} onPress={() => go("edit")} />
    </Group>
    <Group title="Security">
      <Label variant="label">{user?.emailVerified == null || !user.email ? "Email status unavailable" :
        user.emailVerified ? "Email verified" : "Email not verified"}</Label>
      <Label tone="muted" variant="caption">Email status reflects the current sign-in session.</Label>
      {user?.passwordLinked ? <>
        <Label>Email and password linked</Label>
        <Button secondary label="Change password" disabled={busy} onPress={() => go("password")} />
        <Label variant="caption" tone="muted">For recovery, sign out and select Forgot password on the login screen.</Label>
      </> : <Label tone="muted">Password management is unavailable for this sign-in method.</Label>}
    </Group>
    <Group title="Privacy and data">
      <Button secondary label="Settings" disabled={busy} onPress={() => go("settings")} />
      <Button secondary label="Export transactions" disabled={busy} onPress={() => go("export")} />
      <Label tone="muted" variant="caption">Account deletion is unavailable. Signing out leaves your account, financial records and saved files intact.</Label>
    </Group>
    {failed && <InlineNotice message="Could not confirm sign-out. Check your account and try again." />}
    {busy && <InlineNotice kind="pending" message="Signing out..." />}
    <Button secondary label="Sign out" loading={busy} onPress={confirm} />
  </Page>;
}

export function EditProfile({ user, back, save }: Back & { user: UserType; save: (name: string) => Promise<boolean> }) {
  const feedback = useFeedback();
  const [draft, change] = useState<string>();
  const name = draft ?? user?.name ?? "";
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef(true);
  const locked = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const dirty = name.trim() !== (user?.name ?? "").trim();
  const exit = useDraftExit(dirty);
  const issue = nameError(name);
  async function submit() {
    if (!dirty || issue || !active.current || locked.current || !exit.begin()) return;
    locked.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const ok = await save(name.trim());
      if (active.current) {
        if (ok) { exit.saved(); feedback.notify("Profile updated"); back(); return; }
        else setFailed(true);
      }
    } catch { if (active.current) setFailed(true); }
    if (active.current) { locked.current = false; exit.retry(); setBusy(false); }
  }
  return <Page title="Edit profile" back={back}>
    <Group title="Saved profile"><Identity user={user} /></Group>
    <Field label="Display name" value={name} onChangeText={value => { change(value); setFailed(false); }}
      autoComplete="name" autoCapitalize="words" error={draft !== undefined ? issue : undefined} editable={!busy} />
    <Label tone="muted" variant="caption">{dirty ? "Unsaved changes" : "Matches saved name"} / up to 80 characters</Label>
    {busy && <InlineNotice kind="pending" message="Saving your name..." />}
    {failed && <InlineNotice message="Save unconfirmed. Check your connection and saved profile before retrying." />}
    <Button label="Save name" disabled={!dirty || !!issue} onPress={submit} loading={busy} />
  </Page>;
}

function Toggle({ label, checked, change, disabled }: {
  label: string; checked: boolean; change: (value: boolean) => void; disabled?: boolean;
}) {
  const c = useColors();
  return <View style={{ flexDirection: "row", gap: space.sm, alignItems: "center", minHeight: 48 }}>
    <Label variant="primary" style={{ flex: 1 }}>{label}</Label>
    <Switch accessibilityLabel={label} disabled={disabled} value={checked}
      thumbColor={checked ? c.onAction : c.surface} ios_backgroundColor={c.outline} trackColor={{ true: c.action, false: c.outline }} hitSlop={10} onValueChange={change} />
  </View>;
}

const formats = [
  { id: "currency", name: "By currency" }, { id: "en-IN", name: "India · 1,23,456.78" },
  { id: "en-US", name: "US · 123,456.78" },
];

export function Settings({ back, go, securityOnly=false }: Back & {go?:Navigate; securityOnly?:boolean}) {
  const prefs = usePreferences()!;
  const [details,expand]=useState(false);
  const capture=React.useContext(CaptureStatus);
  const update=prefs.update;
  const visibility = useVisibility();
  const security = React.useContext(DeviceLock);
  return <Page title={securityOnly ? "Security and privacy" : "Settings"} back={back}>
    {!securityOnly && <Group title="Appearance">
    <Label variant="subsection">Theme</Label>
    <Segments options={["System", "Light", "Dark"] as const}
      value={prefs.theme === "system" ? "System" : prefs.theme === "light" ? "Light" : "Dark"}
      onChange={mode => update({ theme: mode === "System" ? "system" : mode === "Light" ? "light" : "dark" })} />
      <Toggle label="Reduce motion" checked={prefs.reduceMotion} change={reduceMotion => update({ reduceMotion })} />
      <Label variant="caption" tone="muted">System motion restrictions always apply.</Label>
    </Group>}
    <Group title="Security">
      {go && <Button label="Account security" secondary onPress={()=>go("profile")} />}
      {capture.protect && capture.phase==="error" && <InlineNotice message="Finote could not confirm screenshot and recording protection." />}
      {security && <>
        {security.unavailable ? <Label tone="muted">{security.unavailable}</Label> :
          <Toggle label="Enable biometrics" checked={security.delay !== null} disabled={security.busy}
            change={enabled=>security.configure(enabled ? 0 : null)} />}
        {security.delay !== null && <>
          <Label variant="label">Lock after backgrounding</Label>
          {security.delay>0 && <Label accessibilityLiveRegion="polite" variant="supporting" tone="expense">Anyone can reopen Finote during this delay.</Label>}
          {!security.unavailable && !security.busy && <Segments options={["Immediately","1 minute","5 minutes"] as const}
            value={security.delay === 0 ? "Immediately" : security.delay === 1 ? "1 minute" : "5 minutes"}
            onChange={value=>security.configure(value === "Immediately" ? 0 : value === "1 minute" ? 1 : 5)} />}
        </>}
        {!!security.message && <Label accessibilityLiveRegion="polite">{security.message}</Label>}
      </>}
      <Pressable accessibilityRole="button" accessibilityLabel="Security details" accessibilityState={{expanded:details}}
        onPress={()=>expand(value=>!value)} style={{minHeight:48,justifyContent:"center"}}>
        <Label variant="primary" tone="accent">{details ? "Hide security details" : "Security details"}</Label>
      </Pressable>
      {details && <>
        <Label variant="supporting">Strong biometrics only. Password fallback requires internet. Local PIN unavailable in this build.</Label>
        <Label variant="supporting" tone="muted">{!capture.protect ? "Screenshots and recordings are allowed." : capture.phase==="acknowledged" ? "Capture blocking requested. Protection varies by device." : "Finote could not confirm screenshot and recording protection."} External cameras can still record your screen.</Label>
      </>}
    </Group>
    <Group title="Privacy">
      <Toggle label="Hide financial amounts" checked={visibility.hidden} disabled={!visibility.ready}
        change={visibility.setHidden} />
      <Label variant="caption" tone="muted">This account only. Forms, notes and exports can reveal amounts.</Label>
    </Group>
    {securityOnly && visibility.failed && <InlineNotice message="Privacy preference could not be saved." />}
    {!securityOnly && <><Group title="Preferences">
    <Label variant="caption" tone="muted">Device preferences apply to all accounts.</Label>
    <Toggle label="Haptic feedback" checked={prefs.haptics} change={haptics => update({ haptics })} />
    <Picker label="Numbers" value={prefs.locale} options={formats}
      onChange={locale => { if (locale === "currency" || locale === "en-IN" || locale === "en-US") update({ locale }); }} />
    {(prefs.failed || visibility.failed) && <Label accessibilityRole="alert" tone="expense">
      Preferences may not be saved. Check device storage and try changing the setting again.
    </Label>}
    </Group>
    <Group title="Support">
    {go && <Button label="Get Help" secondary onPress={()=>go("help")} />}
    <Label tone="muted" variant="caption">Finote · {Constants.expoConfig?.version ?? "Version unavailable"}</Label>
    </Group></>}
  </Page>;
}
