import { Lifecycle } from "@/context/lifecycle";
import { defaultTravel,TabTravel,type Travel } from "@/utils/tab-motion";
import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { runOnJS, useFrameCallback, useSharedValue, type FrameInfo } from "react-native-reanimated";
import { Button } from "@/components/ui/controls";
import { Label } from "@/components/ui/theme";
import { sampleLimit, summarizeIntervals, windowMs } from "./intervals";

const scenarios = ["Idle", "Forward", "Reverse", "Rapid alternation", "Skipped tabs", "Dock and icons", "Modal entry and exit", "Theme change", "Swipe back", "Cancel swipe", "Dialog", "Replace toast",
  "Open sheet", "Recover sheet", "Statistics periods", "Large history"];
const profiles=["R4 Accepted","R5 A / Glide","R5 B / Inset"] as const;
type Session = { name:string; id:number; mounts:number; starts:number; stops:number; cancelled:number; springs:number };
const Profile=React.createContext({value:defaultTravel as Travel,choose:(_n:Travel)=>{}});
export function TravelControls() {
  const {value,choose}=useContext(Profile);
  const {busy}=useContext(Bench);
  return <>
    <Label variant="subsection">Tab motion / {profiles[value]}</Label>
    {profiles.map((label,index)=><Button key={label} label={label} secondary={index!==value}
      disabled={busy} onPress={()=>choose(index as Travel)} />)}
  </>;
}
const Bench = React.createContext({ start: (_name: string) => {}, busy: false, results: [] as string[] });

function Window({ finish }: { finish: (values: number[]) => void }) {
  const samples = useSharedValue<number[]>([]);
  const done = useSharedValue(false);
  useFrameCallback(useCallback((frame: FrameInfo) => {
    "worklet";
    const dt = frame.timeSincePreviousFrame;
    if (done.value || dt === null) return;
    if (dt > 0) samples.modify(values => { values.push(dt); return values; });
    if (frame.timeSinceFirstFrame >= windowMs || samples.value.length >= sampleLimit) {
      done.value = true;
      runOnJS(finish)(samples.value.slice());
    }
  }, [samples, done, finish]));
  return null;
}

export function Benchmark({ children }: React.PropsWithChildren) {
  const [session, set] = useState<Session | null>(null);
  const [results, save] = useState<string[]>([]);
  const current = useRef<Session | null>(null);
  const [value,choose]=useState<Travel>(defaultTravel);
  const sequence=useRef(0);
  // Keep the observer identity constant. Changing a sample must never restart listeners.
  const observer=React.useMemo(()=>{
    function interrupted(id:number) {
      if(current.current?.id===id) current.current.cancelled++;
    }
    return {
      mount(){if(current.current) current.current.mounts++;},
      subscribe(){if(current.current) current.current.starts++;},
      unsubscribe(){if(current.current) current.current.stops++;},
      spring(){
        if(!current.current) return;
        const id=current.current.id;
        current.current.springs++;
        return (finished?:boolean)=>{
          "worklet";
          if(finished===false) runOnJS(interrupted)(id);
        };
      },
    };
  },[]);
  const commits = useRef(0);
  const worst = useRef(0);
  const finish = useCallback((values: number[]) => {
    if (!session || current.current !== session) return;
    current.current = null;
    const s = summarizeIntervals(values);
    const report = s ? s.n + " intervals / " + s.duration.toFixed(0) + " ms, " + s.frequency.toFixed(1) +
      " callbacks/s. Median / p95 / p99 / max ms " + [s.median, s.p95, s.p99, s.max].map(x => x.toFixed(2)).join(" / ") +
      ". Above 1.5x / 2.5x median " + s.long + " / " + s.severe + ". JS 50 ms timer max gap " +
      worst.current.toFixed(1) + " ms. React commits " + (__DEV__ ? commits.current : "unavailable") +
      ". Tab mounts " + session.mounts + ". Feed starts / stops " + session.starts + " / " + session.stops +
      ". Capsule interruptions / starts " + session.cancelled + " / " + session.springs : "Discarded";
    save(old => [session.name + " | " + report, ...old].slice(0, 3));
    set(null);
  }, [session]);
  useEffect(() => {
    if (!session) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      worst.current = Math.max(worst.current, now - last);
      last = now;
    }, 50);
    const sub = AppState.addEventListener("change", status => { if (status !== "active") finish([]); });
    const timeout = setTimeout(() => finish([]), 15000);
    return () => { clearInterval(timer); clearTimeout(timeout); sub.remove(); };
  }, [session, finish]);
  function start(name: string) {
    if (current.current) return;
    commits.current = worst.current = 0;
    current.current = { name:profiles[value]+" / "+name,id:++sequence.current,mounts:0,starts:0,stops:0,cancelled:0,springs:0 };
    set(current.current);
  }
  return <Profile.Provider value={{value,choose}}><TabTravel.Provider value={value}>
    <Lifecycle.Provider value={observer}><Bench.Provider value={{ start, busy: !!session, results }}>
    <React.Profiler id="lab" onRender={() => { if (current.current) commits.current++; }}>{children}</React.Profiler>
    {session && <Window finish={finish} />}
  </Bench.Provider></Lifecycle.Provider></TabTravel.Provider></Profile.Provider>;
}

export function BenchmarkControls({ profile, close }: { profile: string; close?:()=>void }) {
  const { start, busy, results } = useContext(Bench);
  const [index, select] = useState(0);
  return <>
    <Button secondary disabled={busy} label={"Next scenario / " + scenarios[index]}
      onPress={() => select((index + 1) % scenarios.length)} />
    <Button disabled={busy} label={busy ? "Sampling UI callbacks" : "Measure 8 seconds"}
      onPress={() => { start((__DEV__ ? "Dev " : "Minified ") + profile + " / " + scenarios[index]); close?.(); }} />
    {results.map((text, i) => <Label key={i}>{text}</Label>)}
  </>;
}
