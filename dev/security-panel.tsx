import React,{useContext,useState} from "react";
import { View } from "react-native";
import { CaptureStatus } from "@/context/device-lock";
import { Button, Segments } from "@/components/ui/controls";
import { Label } from "@/components/ui/theme";
import { space } from "@/components/ui/tokens";

const checks=["Screenshot","Recording","Recent apps"];
const outcomes=["Untested","Pass","Fail"] as const;
export function SecurityPanel({toggle}:{toggle:()=>void}) {
  const state=useContext(CaptureStatus);
  const [open,show]=useState(false);
  const [results,set]=useState<Record<string,typeof outcomes[number]>>({});
  return <View style={{gap:space.sm}}>
    <Button label="Security diagnostics" onPress={()=>show(!open)} />
    {open && <>
      <Label variant="section" accessibilityRole="header">Screen capture protection</Label>
      <Label>Requested policy / {state.protect ? "Protect" : "Allow"} / Generation {state.generation}</Label>
      <Label>Native module / {state.available === null ? "Unknown" : state.available ? "Available" : "Unavailable"}</Label>
      <Label accessibilityLiveRegion="polite" tone={state.phase==="error"?"expense":"ink"}>API {state.phase} / {state.message}</Label>
      <Label variant="label">{state.protect ? "Disable protection" : "Enable protection"}</Label>
      <Button disabled={state.phase==="pending"} label={state.protect ? "Allow synthetic screenshots" : "Test capture restrictions"} onPress={toggle} />
      <Label variant="caption">Test capture restrictions enables protection. Allow synthetic screenshots disables it. Wait for acknowledgement, close Tools and test Standard Home, then an open sheet. Check a recording and the recent-apps preview separately. Reopen Tools to rate each test. Pass means financial information stayed hidden.</Label>
      <Label variant="label">Manual results for this request only</Label>
      {checks.map(check=>{
        const key=state.generation+check;
        return <View key={key}>
          <Label>{check}</Label>
          <Segments options={outcomes} value={results[key] ?? "Untested"} onChange={value=>set(old=>({...old,[key]:value}))} />
        </View>;
      })}
    </>}
  </View>;
}
