import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { runOnJS, useFrameCallback, useSharedValue, type FrameInfo } from "react-native-reanimated";
import { Button } from "@/components/ui/controls";
import { Label } from "@/components/ui/theme";
import { sampleLimit, summarizeIntervals, windowMs } from "./intervals";

const scenarios = ["Idle", "Forward", "Swipe back", "Cancel swipe", "Dialog", "Replace toast",
  "Open sheet", "Recover sheet", "Statistics periods", "Large history"];
type Session = { name: string };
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
  const commits = useRef(0);
  const worst = useRef(0);
  const finish = useCallback((values: number[]) => {
    if (!session || current.current !== session) return;
    current.current = null;
    const s = summarizeIntervals(values);
    const report = s ? s.n + " intervals / " + s.duration.toFixed(0) + " ms, " + s.frequency.toFixed(1) +
      " callbacks/s. Median / p95 / p99 / max ms " + [s.median, s.p95, s.p99, s.max].map(x => x.toFixed(2)).join(" / ") +
      ". Above 1.5x / 2.5x median " + s.long + " / " + s.severe + ". JS 50 ms timer max gap " +
      worst.current.toFixed(1) + " ms. React commits " + (__DEV__ ? commits.current : "unavailable") : "Discarded";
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
    current.current = { name };
    set(current.current);
  }
  return <Bench.Provider value={{ start, busy: !!session, results }}>
    <React.Profiler id="lab" onRender={() => { if (current.current) commits.current++; }}>{children}</React.Profiler>
    {session && <Window finish={finish} />}
  </Bench.Provider>;
}

export function BenchmarkControls({ profile }: { profile: string }) {
  const { start, busy, results } = useContext(Bench);
  const [index, select] = useState(0);
  return <>
    <Button secondary disabled={busy} label={"Next scenario / " + scenarios[index]}
      onPress={() => select((index + 1) % scenarios.length)} />
    <Button disabled={busy} label={busy ? "Sampling UI callbacks" : "Measure 8 seconds"}
      onPress={() => start((__DEV__ ? "Dev " : "Minified ") + profile + " / " + scenarios[index])} />
    {results.map((text, i) => <Label key={i}>{text}</Label>)}
  </>;
}
