import { BenchmarkControls, TravelControls } from "./motion-benchmark";
import { RestoreGestureTiming } from "@/utils/motion-profile";
import { SecurityPanel } from "./security-panel";
import { previousMaterial } from "./previous-material";
import { Covered } from "@/context/device-lock";
import { allowScreenCaptureAsync } from "expo-screen-capture";
import { DeviceSecurity } from "@/components/device-security";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, runTransaction } from "firebase/firestore";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/controls";
import { MaterialOverride, Label, useColors } from "@/components/ui/theme";
import { FeedbackExamples } from "./feedback-examples";
import { Screen } from "@/components/ui/surfaces";
import Dashboard from "@/components/dashboard";
import { auth, firestore, host, session } from "./local-firebase";
import lab from "./lab.json";

export const storage = {
  getItem: (key: string) => AsyncStorage.getItem("lab." + key),
  setItem: (key: string, value: string) => AsyncStorage.setItem("lab." + key, value),
};
type Scenario = keyof typeof lab.scenarios;
const kinds = Object.keys(lab.scenarios) as Scenario[];
const CaptureMode = createContext({protect:false,toggle:()=>{},classic:false,compare:()=>{},simulation:"",simulate:(_value:string)=>{}});
const allowReview = {allow:(key:string)=>allowScreenCaptureAsync(key), status:"Capture allowed for local review."};
export function LabSecurity({ children }: React.PropsWithChildren) {
  const [simulation, simulate] = useState("");
  const [classic,compare]=useState(false);
  const [protect,choose] = useState(false);
  return <CaptureMode.Provider value={{protect,classic,compare:()=>compare(old=>!old),simulation,simulate,toggle:()=>choose(old=>!old)}}>
    <MaterialOverride.Provider value={classic ? previousMaterial : undefined}>
    <DeviceSecurity storage={storage} review={protect ? undefined : allowReview}>{children}</DeviceSecurity>
    </MaterialOverride.Provider>
  </CaptureMode.Provider>;
}
const Tools = createContext({ examples:false, simulation: "", recover: () => {} });

export function Entry() {
  return useContext(Tools).examples ? <FeedbackExamples /> : null;
}

export function HomeView(props: React.ComponentProps<typeof Dashboard>) {
  const { simulation, recover } = useContext(Tools);
  useEffect(() => {
    if (simulation !== "loading") return;
    const timer = setTimeout(recover, 4500);
    return () => clearTimeout(timer);
  }, [simulation, recover]);
  if (!simulation) return <Dashboard {...props} />;
  const state = { loading: simulation === "loading", error: simulation === "error" ? "Simulated" : null, retry: recover };
  return <Dashboard {...props} wallets={{ ...props.wallets, ...state }} transactions={{ ...props.transactions, ...state }} />;
}

export function Shell({ children }: React.PropsWithChildren) {
  const covered = React.useContext(Covered);
  const capture = useContext(CaptureMode);
  const v2=useContext(RestoreGestureTiming);
  const [motionOpen,showMotion]=useState(false);
  const { user } = useAuth();
  const router = useRouter();
  const c = useColors();
  const [examples,expose]=useState(false);
  const [visible, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const {simulation,simulate}=capture;
  const lock = useRef(false);
  const email = user?.email;
  const current = kinds.find(kind => email?.startsWith(kind + "-") && email.endsWith("@example.invalid"));
  const name = current ? lab.scenarios[current] : user ? "Manual login" : "Signed out";
  const recover = React.useCallback(() => simulate(""), [simulate]);
  const [resetKind, setResetKind] = useState<Scenario>();
  const open = () => { setResetKind(undefined); fail(""); show(true); };

  // One phone can exercise a stale form through the normal client rules.
  async function changeStandardNote() {
    const owner = auth.currentUser;
    if (current !== "standard" || !owner || lock.current || user?.uid !== owner.uid) return;
    lock.current = true;
    setBusy(true);
    fail("");
    try {
      const ref = doc(firestore, "transactions", owner.uid + "-0-17");
      await runTransaction(firestore, async tx => {
        const row = (await tx.get(ref)).data();
        if (!row || row.uid !== owner.uid || auth.currentUser !== owner) throw new Error();
        const revision = row.revision + 1;
        tx.update(ref, { revision, description: "Lab entry 18 / updated " + revision });
      });
      show(false);
    } catch {
      fail("Open a fresh Standard scenario and check the local connection.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  async function select(kind: Scenario, reset = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    fail("");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch("http://" + host + ":" + lab.control + (reset ? "/reset/" : "/open/") + kind,
        { method: "POST", headers: { "x-finote-session": session }, signal: controller.signal });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (result.project !== lab.project || typeof result.email !== "string" ||
          !result.email.startsWith(kind + "-") || !result.email.endsWith("@example.invalid")) throw new Error();
      if (auth.currentUser?.email !== result.email)
        await signInWithEmailAndPassword(auth, result.email, "FinoteDemo1!");
      simulate(kind === "loading" || kind === "error" ? kind : "");
      show(false);
      router.replace("/(tabs)");
    } catch {
      fail("Could not open this local account. Check Metro and emulator connectivity. If you changed the password, sign in manually or reset this scenario.");
    } finally {
      clearTimeout(timer);
      setBusy(false);
      lock.current = false;
    }
  }

  return <Tools.Provider value={{ examples, simulation, recover }}>
    <SafeAreaView edges={["top"]} style={{ backgroundColor: c.surface }}>
      <Pressable accessibilityRole="button" accessibilityLabel={"Developer Tools, local lab, " + name}
        style={{ minHeight: 48, alignItems: "center", justifyContent: "center" }} onPress={open}>
        <Label tone="accent" variant="label">LOCAL LAB / {name} / Tools</Label>
      </Pressable>
    </SafeAreaView>
    <View style={{ flex: 1 }}>{children}</View>
    <Modal visible={visible && !covered} animationType="none" onRequestClose={() => { if (!lock.current) show(false); }}>
      <Screen>
        <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 16, gap: 12 }}>
          <Label variant="heading">Developer Tools</Label>
          <Button secondary label={examples ? "Hide feedback examples in More" : "Show feedback examples in More"}
            onPress={()=>expose(value=>!value)} />
          <Button secondary label="Tab motion laboratory" onPress={()=>showMotion(old=>!old)} />
          {motionOpen && <>
            <TravelControls />
            <BenchmarkControls profile={v2 ? "Performance v2" : "Alternative timing"} close={()=>show(false)} />
          </>}
          <SecurityPanel toggle={capture.toggle} />
          <Label variant="label">Material comparison</Label>
          <Button secondary label={capture.classic ? "Use refined materials" : "Use previous materials"} onPress={capture.compare} />
          <Button label="Return to app" onPress={()=>show(false)} />
          <Label>{lab.project} / {host}</Label>
          <Label>{email ?? "Choose an account to sign in."}</Label>
          <Label tone="muted">Synthetic data only. Switching leaves the current screen. Loading and error simulate Home responses.</Label>
          {busy && <Label accessibilityLiveRegion="polite">Preparing local account...</Label>}
          {!!error && <Label accessibilityRole="alert" tone="expense">{error}</Label>}
          {current === "standard" && <Button secondary disabled={busy}
            label="Simulate another edit to Lab entry 18" onPress={changeStandardNote} />}
          {kinds.map(kind => <View key={kind} style={{ gap: 4 }}>
            <Button disabled={busy} label={lab.scenarios[kind]} onPress={() => select(kind)} />
            {resetKind === kind ? <>
              <Label accessibilityRole="alert">Replace this scenario with a new synthetic account? Changes remain in the previous emulator account until shutdown.</Label>
              <Button disabled={busy} label="Keep account" onPress={() => setResetKind(undefined)} />
              <Button disabled={busy} secondary label="Reseed" onPress={() => { setResetKind(undefined); void select(kind, true); }} />
            </> : <Button disabled={busy} secondary label={"Reset " + lab.scenarios[kind]} onPress={() => setResetKind(kind)} />}
          </View>)}
          <Button secondary disabled={busy} label="Close" onPress={() => show(false)} />
        </ScrollView>
      </Screen>
    </Modal>
  </Tools.Provider>;
}

export { CurrencyReview } from "./currency-review";

export { Comparison } from "./feedback-examples";
