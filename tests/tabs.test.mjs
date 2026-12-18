import {Covered} from "../context/device-lock";
import {dockFrame,tabTransition,TabTravel,insetDistance,entryOffset} from "../utils/tab-motion";
import { tabPadding } from "../components/ui/tab-clearance";
import React, { act, createContext, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import Layout from "../app/(tabs)/_layout";
import CustomTabs from "../components/custom-tabs";

const Context = createContext({});
const nav = { navigate: vi.fn(), emit: vi.fn(() => ({})) };
const routes = ["index","statistics","wallet","more"].map(name => ({ name, key: name }));
vi.mock("@/context/auth-context", () => ({ useAuth: () => ({ user: { uid: "demo" } }) }));
vi.mock("@/context/preferences", () => ({ usePreferences: () => ({ scheme: "dark" }) }));
vi.mock("expo-router", () => {
  function Tabs({ tabBar, screenOptions, screenLayout, layout }) {
    nav.layout=layout;
    nav.scene=screenLayout;
    nav.options=screenOptions;
    return h(Context.Consumer, {}, insets => tabBar({ insets, navigation: nav, state: { routes, index: nav.index ?? 0 },
      descriptors: Object.fromEntries(routes.map(r => [r.key, { options: { title: r.name } }])) }));
  }
  Tabs.Screen = function Screen() { return null; };
  return { Tabs };
});
vi.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => React.useContext(Context) }));
vi.mock("react-native", () => ({ StyleSheet: { create: s => s }, Platform: { OS: "android" },
  Text: "Text", View: "View", Pressable: "Press" }));
vi.mock("expo-blur", () => ({ BlurView: "Blur" }));
vi.mock("react-native-reanimated", () => ({ default: { View: "View" },useAnimatedStyle:fn=>fn(),useSharedValue:value=>React.useRef({value}).current,cancelAnimation:vi.fn(),withSpring:v=>v,runOnUI:fn=>fn,withSequence:(...steps)=>steps.at(-1),withTiming:(v,c)=>{if(c.duration===210) nav.inset++;return v;},withDelay:(_,v)=>v }));
const glyph=vi.hoisted(()=>vi.fn());
vi.mock("phosphor-react-native", () => {
  function Icon(props){glyph();return h("i",props);}
  return {House:Icon,Wallet:Icon};
});
vi.mock("@/utils/styling", () => ({ scale: n => n, verticalScale: n => n }));
vi.mock("@/components/ui/theme", () => ({ useType:()=>({}), useColors: () => ({canvas:nav.canvas ?? "#07070B"}) }));
vi.mock("@/components/ui/motion", () => ({ usePressFeedback:()=>({press:vi.fn()}),useMotionPolicy: () => ({}), useSelection: () => vi.fn(), tabEnter: {} }));

it("renders the actual hook-using tab bar from a context consumer and honors navigation events", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("React", React);
  let tree;
  try {
    await act(async () => { tree = create(h(Context.Provider, { value: { bottom: 44 } }, h(Layout))); });
    const viewport=tree.root.findAllByType("View")[0];
    await act(async()=>viewport.props.onLayout({nativeEvent:{layout:{width:400}}}));
    expect(nav.options.transitionSpec).toEqual(tabTransition(400,false,1).transitionSpec);
    expect(nav.options.sceneStyle.backgroundColor).toBe("#07070B");
    let scene;
    try {
      nav.focused=false;
      await act(async()=>{scene=create(nav.scene({children:"Retained"}));});
      const view=scene.root.findByType("View");
      expect(view.props.style.backgroundColor).toBe(nav.options.sceneStyle.backgroundColor);
      expect(view.props.importantForAccessibility).toBe("no-hide-descendants");
      expect(view.props.pointerEvents).toBe("none");
      nav.focused=true;
      await act(async()=>scene.update(nav.scene({children:"Retained"})));
      expect(view.props.pointerEvents).toBe("auto");
      expect(view.props.accessibilityElementsHidden).toBe(false);
    } finally { await act(async()=>scene?.unmount()); }
    expect(tree.root.findByType(CustomTabs)).toBeTruthy();
    const bar = tree.root.findByType(CustomTabs).findAllByType("View");
    expect(bar[0].props.style.position).toBe("absolute");
    expect(bar[0].props.pointerEvents).toBe("box-none");
    expect(bar[0].props.style.paddingBottom).toBe(44);
    expect(bar[1].props.style.position).not.toBe("absolute");
    expect(bar[1].props.style.flexShrink).toBe(0);
    const tabs = tree.root.findAllByType("Press");
    expect(tabs).toHaveLength(4);
    expect(tabs[0].props.accessibilityState.selected).toBe(true);
    tabs[0].props.onPress();
    nav.emit.mockReturnValueOnce({ defaultPrevented: true });
    tabs[1].props.onPress();
    expect(nav.navigate).not.toHaveBeenCalled();
    tabs[2].props.onPress();
    expect(nav.navigate).toHaveBeenCalledWith("wallet", undefined);
    tabs[3].props.onLongPress();
    expect(nav.emit).toHaveBeenLastCalledWith({ type: "tabLongPress", target: "more" });
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

it("clears the measured floating bar including larger font and safe-area heights",()=>{
  for (const height of [64,101.25,166]) expect(tabPadding(height).paddingBottom).toBeGreaterThan(height);
  expect(tabPadding(0).paddingBottom).toBe(24);
});

vi.mock("@react-navigation/native",()=>({useIsFocused:()=>nav.focused}));

it("uses the signed native progress with measured width and instant reduced mode",()=>{
  const spec=tabTransition(400,false);
  expect(spec.transitionSpec.config.duration).toBe(245);
  const scene=spec.sceneStyleInterpolator({current:{progress:{interpolate:config=>config}}}).sceneStyle;
  expect(scene.transform[0].translateX.outputRange).toEqual([-400,0,400]);
  expect(scene).not.toHaveProperty("opacity");
  expect(tabTransition(800,true)).toEqual({animation:"none"});
  const frame={x:5,y:6,width:67,height:48};
  const frames=dockFrame({},"wallet",frame);
  expect(dockFrame(frames,"wallet",{...frame})).toBe(frames);
  expect(dockFrame(frames,"wallet",{...frame,width:0})).toBe(frames);
});
it.each([0,1,2])("keeps one capsule and stable icon nodes through interruptions in profile %i",async travel=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  let tree;
  const render=index=>h(TabTravel.Provider,{value:travel},h(Context.Provider,{value:{bottom:10}},h(CustomTabs,{state:{index,routes},
    navigation:nav,descriptors:Object.fromEntries(routes.map(route=>[route.key,{options:{}}]))})));
  const tabs=()=>tree.root.findAllByType("Press");
  const indicator=()=>tree.root.findByProps({testID:"dock-capsule"});
  try{
    await act(async()=>{tree=create(render(0));});
    await act(async()=>tabs().forEach((node,i)=>node.props.onLayout({nativeEvent:{layout:{x:6+i*82,width:82,height:50,y:5}}})));
    glyph.mockClear();
    const original=indicator();
    const icons=tree.root.findAllByType("i");
    for(const index of [1,2,3,2,1,0,3,1,2,2,0,1,0,1]){
      await act(async()=>tree.update(render(index)));
      expect(indicator()).toBe(original);
      expect(tabs().filter(t=>t.props.accessibilityState.selected)).toEqual([tabs()[index]]);
      expect(tree.root.findAllByType("i")[0]).toBe(icons[0]);
    }
    expect(glyph).toHaveBeenCalledTimes(13);
    expect(original.props.style[1].width).toBe(82);
  }finally{await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});
it("compares signed scene bounds for the same forward, reverse and skipped routes",()=>{
  const spec=tabTransition(400,false);
  const ease=spec.transitionSpec.config.easing;
  const position=p=>spec.sceneStyleInterpolator({current:{progress:{
    interpolate:({outputRange})=>p*outputRange[2],
  }}}).sceneStyle.transform[0].translateX;
  let from=0;
  for(const to of [1,2,3,2,1,0,3,1,2,2,0,1,0,1]){
    const direction=Math.sign(to-from);
    if(!direction) continue;
    for(const t of [0,0.125,0.25,0.5,0.75,1]){
      const out=-direction*ease(t), incoming=direction*(1-ease(t));
      expect(Math.abs(position(incoming)-position(out))).toBeCloseTo(400);
      expect(Math.abs(incoming*80-out*80)).toBeCloseTo(80);
      expect(position(out)*direction).toBeLessThanOrEqual(0);
    }
    from=to;
  }
});

it("retargets partial signed progress without alpha or a stale final translation",()=>{
  const spec=tabTransition(400,false);
  let focus=0;
  const progress=[0,1,1,1];
  for(const [next,t] of [[1,.2],[0,.1],[3,.15],[1,.24],[2,.1],[3,.1],[0,1]]){
    const previous=focus;
    focus=next;
    const fraction=spec.transitionSpec.config.easing(t);
    progress.forEach((start,index)=>{
      const target=Math.sign(index-focus);
      progress[index]=index===previous||index===focus ? start+(target-start)*fraction : target;
      const style=spec.sceneStyleInterpolator({current:{progress:{
        interpolate:({outputRange})=>progress[index]*outputRange[2],
      }}}).sceneStyle;
      expect(style.opacity).toBeUndefined();
      expect(style.transform[0].translateX).toBeCloseTo(progress[index]*400);
    });
    expect(Math.abs(progress[focus])).toBeLessThan(1);
  }
  expect(progress).toEqual([0,1,1,1]);
});

it("bounds inset motion, carries same-direction progress and changes sides on reversal",()=>{
  expect(insetDistance(320,3)).toBe(32);
  expect(insetDistance(860,-3)).toBe(-40);
  expect(entryOffset(17,40)).toBe(17);
  expect(entryOffset(17,-40)).toBe(-40);
  expect(entryOffset(-40,-32)).toBe(-32);
  expect(entryOffset(0,0)).toBe(0);
});
it.each([0,1,2])("uses opaque monotone travel and snaps under reduced motion in %i",profile=>{
  expect(tabTransition(400,true,profile)).toEqual({animation:"none"});
  expect(tabTransition(0,false,profile)).toEqual({animation:"none"});
  const spec=tabTransition(400,false,profile);
  if(profile===2) return expect(spec.animation).toBe("none");
  const scene=spec.sceneStyleInterpolator({current:{progress:{interpolate:x=>x}}}).sceneStyle;
  expect(scene.opacity).toBeUndefined();
  expect(scene.transform[0].translateX.outputRange).toEqual([-400,0,400]);
  const {easing,duration}=spec.transitionSpec.config;
  expect(duration).toBe(profile ? 245 : 260);
  const samples=Array.from({length:101},(_,i)=>easing(i/100));
  expect(samples).toEqual([...samples].sort((a,b)=>a-b));
  expect(samples[0]).toBe(0);
  expect(samples.at(-1)).toBe(1);
});
it("runs the inset only for new navigator selections without remounting content",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  nav.inset=0;
  nav.focused=true;
  let tree,plane;
  try{
    await act(async()=>{tree=create(h(TabTravel.Provider,{value:2},h(Context.Provider,{value:{bottom:0}},h(Layout))));});
    const viewport=tree.root.findAllByType("View")[0];
    await act(async()=>viewport.props.onLayout({nativeEvent:{layout:{width:360}}}));
    const render=index=>nav.layout({state:{index},children:nav.scene({children:"Retained"})});
    await act(async()=>{plane=create(render(0));});
    const original=plane.root.findByType("View");
    for(const index of [1,1,3,0,2]){
      await act(async()=>plane.update(render(index)));
      expect(plane.root.findByType("View")).toBe(original);
      expect(original.props.style[0].backgroundColor).toBe(nav.options.sceneStyle.backgroundColor);
    }
    expect(nav.inset).toBe(4);
  } finally {await act(async()=>{plane?.unmount();tree?.unmount();});vi.unstubAllGlobals();}
});

it("keeps Glide selection and one dock across theme and privacy interruptions",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  let tree;
  const render=covered=>h(Covered.Provider,{value:covered},h(Context.Provider,{value:{bottom:8}},h(Layout)));
  try{
    await act(async()=>{tree=create(render(false));});
    await act(async()=>tree.root.findAllByType("View")[0].props.onLayout({nativeEvent:{layout:{width:400}}}));
    const capsule=tree.root.findByProps({testID:"dock-capsule"});
    for(let i=0;i<60;i++){
      nav.index=[1,0,3,1,2,0][i%6];
      nav.canvas=i%2 ? "#07070B" : "#F6F6FA";
      const covered=i%5===0;
      await act(async()=>tree.update(render(covered)));
      expect(nav.options.animation).toBe(covered?"none":"shift");
      expect(nav.options.sceneStyle.backgroundColor).toBe(nav.canvas);
      expect(tree.root.findByProps({testID:"dock-capsule"})).toBe(capsule);
      const tabs=tree.root.findAllByType("Press");
      expect(tabs.filter(t=>t.props.accessibilityState.selected)).toEqual([tabs[nav.index]]);
    }
  }finally{delete nav.index;delete nav.canvas;await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});
