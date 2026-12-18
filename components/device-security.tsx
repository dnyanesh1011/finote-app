import * as Bio from "expo-local-authentication";
import * as Capture from "expo-screen-capture";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppState, Modal, Platform, View } from "react-native";
import { useAuth } from "@/context/auth-context";
import { CaptureState, CaptureStatus, Covered, DeviceLock } from "@/context/device-lock";
import { capability, captureOwner, Delay, elapsed, readDelay } from "@/utils/device-lock";
import { LockScreen } from "./lock-screen";
import { useSelection } from "./ui/motion";
import { useColors } from "./ui/theme";

type Storage = {getItem:(key:string)=>Promise<string|null>;setItem:(key:string,value:string)=>Promise<void>};
const schedule = captureOwner();
let prompting=false;
let writes = Promise.resolve();
let generation = 0;
// Expo caches a key before awaiting the native call. Never reuse a failed key as proof.
const tags = new Set<string>();
export function DeviceSecurity({children,storage,review}:React.PropsWithChildren<{
  storage:Storage; review?:{allow:(key:string)=>Promise<void>;status:string};
}>) {
  const uid = useAuth().user?.uid;
  const [settled,settle]=useState(false);
  const [capture,status] = useState<CaptureState>();
  useLayoutEffect(()=>{
    let active=true;
    const request = {generation:++generation, protect:!review};
    let available:boolean|null=null;
    function publish(phase:CaptureState["phase"],message:string) {
      if (active) {
        if (phase !== "pending") settle(true);
        status({...request,available,phase,message});
      }
    }
    publish("pending","Checking capture support...");
    void schedule(async()=>{
      if (!active) return;
      available=await Capture.isAvailableAsync();
      if (!active) return;
      if (!available) return publish("error","Screen capture module unavailable. Protection unconfirmed.");
      publish("pending","Applying capture policy...");
      if (review) {
        for (const key of tags.size ? Array.from(tags) : ["finote-root"]) {
          await review.allow(key);
          tags.delete(key);
        }
      } else {
        const key="finote-root-"+request.generation;
        tags.add(key);
        await Capture.preventScreenCaptureAsync(key);
      }
      publish("acknowledged",review?.status ?? "Protection request acknowledged. Device enforcement unverified.");
    }).catch(()=>publish("error",available === null ? "Capture availability check failed." :
      "Native capture request failed. Protection unconfirmed."));
    return ()=>{active=false;};
  },[review]);
  return <CaptureStatus.Provider value={capture ?? {generation:0,protect:!review,available:null,phase:"pending",message:""}}>
    <Gate key={uid ? "account:"+uid : "guest"} uid={uid} storage={storage}
      capture={settled ? capture?.message ?? "" : ""}>{children}</Gate>
  </CaptureStatus.Provider>;
}

function Gate({children,uid,storage,capture}:React.PropsWithChildren<{uid?:string;storage:Storage;capture:string}>) {
  const {user,verifyPassword} = useAuth();
  const key = "finote.lock.v1." + encodeURIComponent(uid ?? "");
  const [ready,loaded] = useState(!uid);
  const [delay,select] = useState<Delay|null>(null);
  const [locked,lock] = useState(false);
  const [away,hide] = useState(AppState.currentState === "background");
  const [busy,wait] = useState(false);
  const [message,report] = useState("");
  const [unavailable,reason] = useState("Checking biometrics...");
  const tick=useSelection();
  const c=useColors();
  const [shown,show]=useState(false);
  const auto=useRef(false);
  const mounted=useRef(false);
  useLayoutEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  const generation = useRef(0);
  const running = useRef(false);
  const left = useRef<number|null>(null);
  useLayoutEffect(()=>{
    if (!uid) return;
    let active=true;
    const invalidate=()=>{ generation.current+=1; };
    void writes.then(()=>storage.getItem(key)).then(raw=>{
      if (!active) return;
      const saved=readDelay(raw);
      select(saved);
      lock(saved !== null);
    }).catch(()=>{
      if (active) { select(0); lock(true); report("Could not read security preferences. Verify to continue."); }
    }).finally(()=>{if(active) loaded(true);});
    return ()=>{active=false; invalidate();};
  },[key,uid,storage]);
  useEffect(()=>{
    if (!uid || away) return;
    let active=true;
    void Promise.all([Bio.hasHardwareAsync(),Bio.isEnrolledAsync(),Bio.getEnrolledLevelAsync()])
      .then(([hardware,enrolled,level])=>{
        if (active) reason(Platform.OS !== "android" ? "Biometric lock requires Android in this version." :
          capability(hardware,enrolled,level === Bio.SecurityLevel.BIOMETRIC_STRONG));
      }).catch(()=>{if(active) reason("Biometrics unavailable on this device.");});
    return ()=>{active=false;};
  },[uid,away]);
  useLayoutEffect(()=>{
    const listener=AppState.addEventListener("change",state=>{
      if (state === "background") {
        generation.current++;
        left.current ??= Date.now();
        hide(true);
        if (delay === 0) lock(true);
      } else if (state === "active") {
        if (delay !== null && left.current !== null && elapsed(delay,left.current,Date.now())) lock(true);
        left.current=null;
        hide(false);
      }
    });
    return ()=>listener.remove();
  },[delay]);
  async function authorize(next?:Delay|null, password?:string) {
    const fallback=password!==undefined;
    if (running.current || away || !uid || !ready || (!fallback && unavailable)) return;
    if (!fallback && prompting) return report("Finish the current biometric prompt and retry.");
    if (!fallback) prompting=true;
    if (next===undefined) auto.current=true;
    const stamp=generation.current;
    const current=()=>mounted.current && stamp===generation.current && AppState.currentState !== "background";
    running.current=true;
    wait(true); report("");
    try {
      const ok=fallback ? await verifyPassword(password) : (await Bio.authenticateAsync({
        promptMessage: next === undefined ? "Unlock Finote" : "Confirm security change",
        disableDeviceFallback:true,biometricsSecurityLevel:"strong",cancelLabel:"Cancel",
      })).success;
      if (!current()) return;
      if (!ok) return report("Verification incomplete. Try again.");
      if (next === undefined) { lock(false); tick(); return; }
      const task=writes.then(()=>storage.setItem(key,next === null ? "off" : String(next)));
      writes=task.catch(()=>undefined);
      await task;
      if (current()) select(next);
      else if (mounted.current) { select(next); lock(true); }
    } catch { if (current()) report("Unable to verify or save. Try again."); }
    finally {
      if (!fallback) prompting=false;
      running.current=false;
      if (mounted.current) wait(false);
    }
  }
  const covered=!capture || !ready || locked || away;
  useEffect(()=>{if (!covered) show(false);},[covered]);
  useEffect(()=>{
    if (!locked) auto.current=false;
    if (!locked || !shown || !capture || away || busy || !ready || unavailable || auto.current || delay===null) return;
    auto.current=true;
    void authorize();
  });
  return <DeviceLock.Provider value={{capture,unavailable,message,busy,delay,configure:next=>void authorize(next)}}>
    <Covered.Provider value={covered}>
      <View style={{flex:1,opacity:covered ? 0 : 1}} pointerEvents={covered ? "none" : "auto"}
        accessibilityElementsHidden={covered} importantForAccessibility={covered ? "no-hide-descendants" : "auto"}>
        {children}
      </View>
    </Covered.Provider>
    {covered && <Modal visible animationType="none" statusBarTranslucent navigationBarTranslucent
      onShow={()=>show(true)} onRequestClose={()=>{}}>
      <View style={{flex:1,backgroundColor:c.canvas}} accessibilityViewIsModal>
        {ready && locked && !away && <LockScreen passwordLinked={!!user?.passwordLinked} busy={busy}
          unavailable={unavailable} message={message} verify={password=>void authorize(undefined,password)} />}
      </View>
    </Modal>}
  </DeviceLock.Provider>;
}
