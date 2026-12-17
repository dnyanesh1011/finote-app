import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useColorScheme } from "react-native";

export type Preferences = {
  theme: "system" | "light" | "dark";
  haptics: boolean;
  reduceMotion: boolean;
  locale: "currency" | "en-IN" | "en-US";
};
export type Storage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};
export const defaults: Preferences = { theme: "system", haptics: true, reduceMotion: false, locale: "currency" };
const deviceKey = "finote.preferences.v1";
const readJSON = (raw: string | null) => {
  try { return JSON.parse(raw ?? "null"); } catch { return null; }
};
export function decodePreferences(raw: string | null): Preferences {
  const value = readJSON(raw);
  return {
    theme: value?.theme === "light" || value?.theme === "dark" ? value.theme : "system",
    locale: value?.locale === "en-IN" || value?.locale === "en-US" ? value.locale : "currency",
    haptics: typeof value?.haptics === "boolean" ? value.haptics : defaults.haptics,
    reduceMotion: value?.reduceMotion === true,
  };
}

type Device = Preferences & {
  systemReduced?: boolean;
  scheme: "dark" | "light"; update: (patch: Partial<Preferences>, acknowledged?: () => void) => void; failed: boolean;
};
const DeviceContext = createContext<Device | null>(null);
const AmountContext = createContext<{
  hidden: boolean; setHidden: (hidden: boolean) => void; failed: boolean; ready: boolean;
} | null>(null);

// Serialize changes, including a quick logout and return to the same account.
let pending = Promise.resolve();
function save(storage: Storage, key: string, data: unknown) {
  const next = pending.then(() => storage.setItem(key, JSON.stringify(data)));
  pending = next.catch(() => undefined);
  return next;
}

export function PreferencesProvider({ storage, children }: React.PropsWithChildren<{ storage: Storage }>) {
  const system = useColorScheme();
  const [settings, set] = useState<Preferences | null>(null);
  const current = useRef(defaults);
  const [failed, failure] = useState(false);
  useEffect(() => {
    let active = true;
    void pending.then(() => storage.getItem(deviceKey)).then(raw => {
      if (active) set(current.current = decodePreferences(raw));
    }, () => { if (active) { set(defaults); failure(true); } });
    return () => { active = false; };
  }, [storage]);
  const update = useCallback((patch: Partial<Preferences>, acknowledged?: () => void) => {
    const next = decodePreferences(JSON.stringify({ ...current.current, ...patch }));
    current.current = next;
    set(next);
    void save(storage, deviceKey, next).then(() => {
      if (current.current !== next) return;
      failure(false);
      acknowledged?.();
    }, () => { if (current.current === next) failure(true); });
  }, [storage]);
  const value = useMemo<Device | null>(() => settings && ({
    ...settings, failed, update, scheme: settings.theme === "system"
      ? system === "light" ? "light" : "dark" : settings.theme,
  }), [settings, system, failed, update]);
  return value ? <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider> : null;
}

export function AccountVisibility({ storage, uid, children }: React.PropsWithChildren<{
  storage: Storage; uid?: string;
}>) {
  const key = uid ? "finote.hidden.v1." + encodeURIComponent(uid) : "";
  const [state, set] = useState({ key: "", hidden: true, failed: false });
  useEffect(() => {
    let active = true;
    set({ key: "", hidden: true, failed: false });
    if (key) void pending.then(() => storage.getItem(key)).then(raw => {
      if (active) set({ key, hidden: raw !== null && readJSON(raw) !== false, failed: false });
    }, () => { if (active) set({ key, hidden: true, failed: true }); });
    return () => { active = false; };
  }, [key, storage]);
  const ready = !!key && state.key === key;
  const setHidden = useCallback((hidden: boolean) => {
    if (!ready) return;
    set({ key, hidden, failed: false });
    void save(storage, key, hidden).catch(() => {
      set(old => old.key === key && old.hidden === hidden ? { ...old, failed: true } : old);
    });
  }, [key, ready, storage]);
  const value = useMemo(() => ({ hidden: !ready || state.hidden, failed: ready && state.failed,
    setHidden, ready }), [state, ready, setHidden]);
  return <AmountContext.Provider value={value}>{children}</AmountContext.Provider>;
}

export const usePreferences = () => useContext(DeviceContext);

export function MotionBoundary({ children, systemReduced }: React.PropsWithChildren<{ systemReduced: boolean }>) {
  const prefs = usePreferences()!;
  const value = useMemo(() => ({ ...prefs, systemReduced }), [prefs, systemReduced]);
  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}
export function useVisibility() {
  const persisted = useContext(AmountContext);
  const [hidden, setHidden] = useState(false);
  return persisted ?? { hidden, setHidden, ready: true, failed: false };
}

export function useAppearance() {
  const prefs = usePreferences();
  const [local, setLocal] = useState<"dark" | "light">("dark");
  const update = prefs?.update;
  const change = useCallback((theme: "dark" | "light") =>
    update ? update({ theme }) : setLocal(theme), [update]);
  return { scheme: prefs?.scheme ?? local, change };
}
