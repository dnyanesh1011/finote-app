import { useFeedback } from "@/hooks/use-feedback";
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, Switch, View } from "react-native";
import { Image } from "expo-image";
import Constants from "expo-constants";
import { ArrowLeft, ArrowUpRight, CaretRight, ChartBar, FileArrowDown, GearSix,
  MagnifyingGlass, Percent, UsersThree, Wallet } from "phosphor-react-native";
import { usePreferences, useVisibility } from "@/context/preferences";
import { isCloudinarySecureUrl } from "@/utils/money";
import type { UserType } from "@/types";
import { inset, Picker, section, Tile } from "./ledger";
import { Button, Field, IconButton, Segments } from "./ui/controls";
import { Header, Screen } from "./ui/surfaces";
import { Label, useColors } from "./ui/theme";
import { radius, space } from "./ui/tokens";

export type Destination = "profile" | "edit" | "password" | "settings" | "wallet" | "statistics" |
  "search" | "rates" | "loan" | "split" | "export";
type Navigate = (destination: Destination) => void;
type Back = { back: () => void };

export function Page({ title, back, children }: React.PropsWithChildren<{ title: string; back?: () => void }>) {
  const c = useColors();
  return <Screen>
    <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={inset}>
      <View style={section}>
        <Header title={title} action={back && <IconButton label="Back" onPress={back}
          icon={<ArrowLeft color={c.ink} size={21} />} />} />
        {children}
      </View>
    </ScrollView>
  </Screen>;
}

function Identity({ user }: { user: UserType }) {
  const c = useColors();
  const [failed, setFailed] = useState(false);
  const name = user?.name?.trim() || "My account";
  return <View style={{ flexDirection: "row", gap: space.lg, alignItems: "center" }}>
    {!failed && typeof user?.image === "string" && isCloudinarySecureUrl(user.image) ?
      <Image source={user.image} onError={() => setFailed(true)} cachePolicy="none"
        style={{ width: 64, height: 64, borderRadius: 32 }} /> :
      <View style={{ backgroundColor: c.raised, width: 64, height: 64, borderRadius: radius.pill,
        alignItems: "center", justifyContent: "center" }}>
        <Label variant="heading" tone="accent">{Array.from(name)[0].toUpperCase()}</Label>
      </View>}
    <View style={{ flex: 1 }}>
      <Label variant="label">{name}</Label>
      <Label variant="caption" tone="muted">{user?.email}</Label>
    </View>
  </View>;
}

const groups = [
  ["Overview", [["wallet", "Wallets", Wallet], ["statistics", "Statistics", ChartBar],
    ["search", "Search transactions", MagnifyingGlass]]],
  ["Tools", [["rates", "Exchange rates", ArrowUpRight], ["loan", "Loan calculator", Percent],
    ["split", "Split bill", UsersThree], ["export", "Export transactions", FileArrowDown]]],
  ["Preferences", [["settings", "Settings", GearSix]]],
] as const;

export function More({ user, go, extra }: { user: UserType; go: Navigate; extra?: React.ReactNode }) {
  const c = useColors();
  return <Page title="More">
    <Tile label={"Open profile, " + (user?.name || user?.email || "My account")} onPress={() => go("profile")}>
      <Identity user={user} />
      <Label variant="caption" tone="accent">View and edit profile</Label>
    </Tile>
    {extra}
    {groups.map(([title, entries]) => <View key={title} style={{ gap: space.sm }}>
      <Label variant="label" accessibilityRole="header" tone="muted">{title}</Label>
      {entries.map(([key, title, Icon]) => <Tile key={key} label={title} onPress={() => go(key)}>
        <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
          <Icon color={c.accent} size={23} />
          <Label variant="label" style={{ flex: 1 }}>{title}</Label>
          <CaretRight size={16} color={c.muted} />
        </View>
      </Tile>)}
    </View>)}
  </Page>;
}

export function Profile({ user, go, back, logout }: Back & {
  user: UserType; go: Navigate; logout: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef(true);
  const locked = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const feedback = useFeedback();
  function confirm() {
    feedback.confirm({
      title: "Sign out?", message: "You will need to sign in again to access this account.",
      cancel: "Cancel", action: "Sign out", destructive: true, accept: async () => {
        if (!active.current || locked.current) return;
        locked.current = true;
        setBusy(true);
        try {
          const ok = await logout();
          if (active.current) setFailed(!ok);
        } catch { if (active.current) setFailed(true); }
        finally { locked.current = false; if (active.current) setBusy(false); }
      },
    });
  }
  return <Page title="Profile" back={back}>
    <Identity user={user} />
    <Button label="Edit profile" onPress={() => go("edit")} />
    <Button secondary label="Change password" onPress={() => go("password")} />
    <Button secondary label="Settings" onPress={() => go("settings")} />
    {failed && <Label accessibilityRole="alert" tone="expense">Could not sign out. Try again.</Label>}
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
  async function submit() {
    if (!name.trim() || !active.current || locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      const ok = await save(name.trim());
      if (active.current) {
        if (ok) { feedback.notify("Profile updated"); back(); }
        else setFailed(true);
      }
    } catch { if (active.current) setFailed(true); }
    finally { locked.current = false; if (active.current) setBusy(false); }
  }
  return <Page title="Edit profile" back={back}>
    <Identity user={user} />
    <Field label="Display name" value={name} onChangeText={change} maxLength={80} editable={!busy} />
    {failed && <Label accessibilityRole="alert" tone="expense">Name could not be saved. Try again.</Label>}
    <Button label="Save name" disabled={!name.trim()} onPress={submit} loading={busy} />
  </Page>;
}

function Toggle({ label, checked, change, disabled }: {
  label: string; checked: boolean; change: (value: boolean) => void; disabled?: boolean;
}) {
  const c = useColors();
  return <View style={{ flexDirection: "row", gap: space.sm, alignItems: "center", minHeight: 52 }}>
    <Label style={{ flex: 1 }}>{label}</Label>
    <Switch accessibilityLabel={label} disabled={disabled} value={checked}
      trackColor={{ true: c.accent, false: c.outline }} hitSlop={10} onValueChange={change} />
  </View>;
}

const formats = [
  { id: "currency", name: "By currency" }, { id: "en-IN", name: "India · 1,23,456.78" },
  { id: "en-US", name: "US · 123,456.78" },
];

export function Settings({ back }: Back) {
  const prefs = usePreferences()!;
  const feedback = useFeedback();
  const update = (patch: Parameters<typeof prefs.update>[0]) =>
    prefs.update(patch, () => feedback.notify("Preferences saved"));
  const visibility = useVisibility();
  const c = useColors();
  return <Page title="Settings" back={back}>
    <Label variant="label">Appearance</Label>
    <Segments options={["System", "Light", "Dark"] as const}
      value={prefs.theme === "system" ? "System" : prefs.theme === "light" ? "Light" : "Dark"}
      onChange={mode => update({ theme: mode === "System" ? "system" : mode === "Light" ? "light" : "dark" })} />
    <View style={{ backgroundColor: c.surface, borderRadius: radius.md, padding: space.lg }}>
      <Toggle label="Hide financial amounts" checked={visibility.hidden} disabled={!visibility.ready}
        change={visibility.setHidden} />
      <Label variant="caption" tone="muted">For this account on this device. Editing forms and exports still contain amounts.</Label>
      <Toggle label="Haptic feedback" checked={prefs.haptics} change={haptics => update({ haptics })} />
      <Toggle label="Reduce motion" checked={prefs.reduceMotion} change={reduceMotion => update({ reduceMotion })} />
      <Label variant="caption" tone="muted">System motion restrictions always apply.</Label>
    </View>
    <Picker label="Numbers" value={prefs.locale} options={formats}
      onChange={locale => { if (locale === "currency" || locale === "en-IN" || locale === "en-US") update({ locale }); }} />
    {(prefs.failed || visibility.failed) && <Label accessibilityRole="alert" tone="expense">
      Preferences may not be saved. Check device storage and try changing the setting again.
    </Label>}
    <Label tone="muted" variant="caption">English · Reports use UTC</Label>
    <Label tone="muted" variant="caption">Finote · {Constants.expoConfig?.version ?? "Version unavailable"}</Label>
  </Page>;
}
