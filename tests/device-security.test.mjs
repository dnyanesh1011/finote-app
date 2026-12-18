import { useSubmission } from "../hooks/use-submission";
import { exitGate } from "../utils/navigation-policy";
import { SecurityPanel } from "../dev/security-panel";
import { act, createElement as h, useContext } from "react";
import { create } from "react-test-renderer";
import { expect,it,vi } from "vitest";
import { DeviceSecurity } from "../components/device-security";
import { CaptureStatus,Covered, DeviceLock } from "../context/device-lock";
const env=vi.hoisted(()=>({uid:"a",available:vi.fn(async()=>true),prompt:vi.fn(),protect:vi.fn(),fallback:vi.fn()}));
vi.mock("react-native",()=>({
  AppState:{currentState:"active",addEventListener:(_,listener)=>{env.app=listener;return {remove:vi.fn()};}},
  KeyboardAvoidingView:"Keyboard",Modal:"Modal",ScrollView:"Scroll",View:"View",Platform:{OS:"android"},
}));
vi.mock("expo-screen-capture",()=>({isAvailableAsync:env.available,preventScreenCaptureAsync:env.protect}));
vi.mock("expo-local-authentication",()=>({hasHardwareAsync:async()=>true,isEnrolledAsync:async()=>true,
  getEnrolledLevelAsync:async()=>3,SecurityLevel:{BIOMETRIC_STRONG:3},authenticateAsync:env.prompt}));
vi.mock("@/context/auth-context",()=>({useAuth:()=>({user:{uid:env.uid,passwordLinked:true},verifyPassword:env.fallback})}));
vi.mock("@/components/ui/controls",()=>({Button:"Button",Field:"Field",Segments:"Segments"}));
vi.mock("@/components/ui/surfaces",()=>({Screen:"Screen",Reveal:"Reveal"}));
vi.mock("@/components/ui/theme",()=>({Label:"Label",useColors:()=>({})}));

vi.mock("expo-status-bar",()=>({StatusBar:"StatusBar"}));
vi.mock("phosphor-react-native",()=>({Fingerprint:"Fingerprint",LockKey:"LockKey"}));
vi.mock("@/context/preferences",()=>({usePreferences:()=>({scheme:"light"})}));
vi.mock("@/components/ui/motion",()=>({useSelection:()=>vi.fn()}));
it("covers startup, requires verified opt-in, ignores stale biometric success and keeps capture ownership",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  let tree;
  const read=Promise.withResolvers();
  const storage={getItem:vi.fn().mockReturnValueOnce(read.promise).mockResolvedValue("0"),setItem:vi.fn()};
  function Probe(){return h("Probe",{covered:useContext(Covered),api:useContext(DeviceLock)});}
  const render=()=>h(DeviceSecurity,{storage},h(Probe));
  const state=()=>tree.root.findByType("Probe").props;
  const unlock=()=>tree.root.findAllByType("Button")[0].props.onPress();
  try{
    await act(async()=>{tree=create(render());});
    expect(state().covered).toBe(true);
    await act(async()=>read.resolve(null));
    expect(state().covered).toBe(false);
    env.prompt.mockResolvedValueOnce({success:false}).mockResolvedValue({success:true});
    await act(async()=>state().api.configure(0));
    expect(storage.setItem).not.toHaveBeenCalled();
    await act(async()=>state().api.configure(0));
    expect(storage.setItem).toHaveBeenCalledWith("finote.lock.v1.a","0");
    await act(async()=>{env.app("background");env.app("active");});
    expect(state().covered).toBe(true);
    const late=Promise.withResolvers();
    env.prompt.mockReturnValueOnce(late.promise);
    await act(async()=>unlock());
    env.uid="b";
    await act(async()=>tree.update(render()));
    await act(async()=>late.resolve({success:true}));
    expect(state().covered).toBe(true);
    await act(async()=>unlock());
    expect(state().covered).toBe(false);
    expect(env.prompt).toHaveBeenCalledWith(expect.objectContaining({disableDeviceFallback:true,biometricsSecurityLevel:"strong"}));
    expect(env.protect).toHaveBeenCalledOnce();
  } finally {await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});

it("shows the security panel, request generation and pending native outcome without asserting physical success",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  let tree;
  const ack=Promise.withResolvers();
  const storage={getItem:async()=>null};
  const toggle=vi.fn();
  const allow=vi.fn();
  const review={allow,status:"Review only"};
  function Probe(){return h("Status",{state:useContext(CaptureStatus)},h(SecurityPanel,{toggle}));}
  const render=mode=>h(DeviceSecurity,{storage,review:mode},h(Probe));
  const status=()=>tree.root.findByType("Status").props.state;
  const button=label=>tree.root.findAllByType("Button").find(n=>n.props.label===label).props;
  try {
    await act(async()=>{ tree=create(render(review)); });
    expect(status()).toMatchObject({protect:false,available:true,phase:"acknowledged"});
    const generation=status().generation;
    await act(async()=>button("Security diagnostics").onPress());
    button("Test capture restrictions").onPress();
    expect(toggle).toHaveBeenCalledOnce();
    env.protect.mockReturnValueOnce(ack.promise);
    await act(async()=>tree.update(render()));
    expect(status()).toMatchObject({protect:true,available:true,phase:"pending"});
    expect(button("Allow synthetic screenshots").disabled).toBe(true);
    await act(async()=>ack.resolve());
    expect(status().generation).toBeGreaterThan(generation);
    expect(status().phase).toBe("acknowledged");
    expect(tree.root.findAllByType("Segments").map(n=>n.props.value)).toEqual(["Untested","Untested","Untested"]);
    await act(async()=>tree.update(render(review)));
    expect(allow).toHaveBeenCalled();
    env.protect.mockRejectedValueOnce(new Error("private details"));
    await act(async()=>tree.update(render()));
    expect(status().phase).toBe("error");
    expect(status().message).not.toContain("private details");
    await act(async()=>tree.update(render(review)));
    env.available.mockResolvedValueOnce(false);
    await act(async()=>tree.update(render()));
    expect(status()).toMatchObject({phase:"error",available:false});
  } finally {await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});

it("auto-prompts once per lock, stays covered on cancellation and requires explicit online fallback",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const storage={getItem:async()=>"0",setItem:vi.fn()};
  env.prompt.mockReset().mockResolvedValue({success:false});
  let tree;
  try{
    await act(async()=>{tree=create(h(DeviceSecurity,{storage},h("Content")));});
    const show=()=>tree.root.findByType("Modal").props.onShow();
    const button=label=>tree.root.findAllByType("Button").find(n=>n.props.label===label).props;
    await act(async()=>show());
    await act(async()=>{show();env.app("active");});
    expect(env.prompt).toHaveBeenCalledOnce();
    expect(tree.root.findAllByType("Field")).toHaveLength(0);
    expect(tree.root.findByType("Content").parent.props.pointerEvents).toBe("none");
    await act(async()=>button("Unlock with biometrics").onPress());
    expect(env.prompt).toHaveBeenCalledTimes(2);
    await act(async()=>button("Use account password").onPress());
    expect(tree.root.findByType("Field").props.secureTextEntry).toBe(true);
    await act(async()=>tree.root.findByType("Field").props.onChangeText("synthetic"));
    env.fallback.mockResolvedValueOnce(true);
    await act(async()=>button("Verify online and unlock").onPress());
    expect(tree.root.findAllByType("Modal")).toHaveLength(0);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(env.fallback).toHaveBeenCalledOnce();
  }finally{await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});
it("keeps a pending submission single-flight through repeated immediate locks and delayed completion",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const storage={getItem:async()=>"0",setItem:vi.fn()};
  const ack=Promise.withResolvers();
  const gate=exitGate();
  const dispatched=vi.fn(()=>ack.promise);
  env.prompt.mockReset().mockResolvedValue({success:true});
  function Form(){
    const submission=useSubmission(env.uid,()=>true);
    async function save(){
      if (!gate.begin() || !submission.begin()) return;
      await dispatched();
      if(submission.active()) gate.pending=false;
    }
    return h("Form",{save,covered:useContext(Covered)});
  }
  let tree;
  const form=()=>tree.root.findByType("Form").props;
  const unlock=()=>act(async()=>tree.root.findByType("Modal").props.onShow());
  try {
    await act(async()=>{tree=create(h(DeviceSecurity,{storage},h(Form)));});
    await unlock();
    expect(form().covered).toBe(false);
    await act(async()=>{void form().save();});
    for(let cycle=0;cycle<12;cycle++){
      await act(async()=>env.app("background"));
      expect(form().covered).toBe(true);
      await act(async()=>env.app("active"));
      expect(gate.request()).toBe("block");
      await act(async()=>{void form().save();});
      if(cycle===11){
        await act(async()=>ack.resolve());
        expect(form().covered).toBe(true);
        expect(gate.pending).toBe(false);
      }
      await unlock();
      expect(form().covered).toBe(false);
    }
    expect(dispatched).toHaveBeenCalledOnce();
  } finally {await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});
