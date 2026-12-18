import { Lifecycle } from "../context/lifecycle";
import React,{act,createElement as h} from "react";
import {create} from "react-test-renderer";
import {expect,it,vi} from "vitest";
import StatisticsRoute from "../app/(tabs)/statistics";
const state=vi.hoisted(()=>({uid:"a",active:"statistics",feeds:[],mounts:0,renders:0}));
vi.mock("@/context/auth-context",()=>({useAuth:()=>({user:{uid:state.uid}})}));
vi.mock("@/context/wallet-feed",()=>({useWallets:()=>({data:[]})}));
vi.mock("@/utils/open-activity",()=>({openActivity:vi.fn()}));
vi.mock("@react-navigation/native",()=>({useNavigationState:select=>select({index:0,routes:[{name:state.active}]})}));
vi.mock("@/config/firebase",()=>({firestore:{}}));
vi.mock("react-native",()=>({AppState:{addEventListener:()=>({remove:vi.fn()})}}));
vi.mock("@/components/statistics",()=>({Statistics:({transactions,change})=>{
  React.useEffect(()=>{state.mounts++;},[]);
  state.renders++;
  return h("Report",{transactions,change});
}}));
vi.mock("firebase/firestore",()=>({
  collection:(_,name)=>name,query:(name,...filters)=>({name,filters}),
  where:(...args)=>args,orderBy:(...args)=>args,Timestamp:{fromMillis:n=>n},
  onSnapshot(query,...args){
    const [next,fail]=args.slice(-2);
    const stop=vi.fn();
    state.feeds.push({query,stop,fail,send:(id,cached=false)=>next({metadata:{fromCache:cached},docs:[{id,data:()=>({uid:state.uid})}]})});
    return stop;
  },
}));
it("retains one report through repeated tab departures and invalidates on period or UID change",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  let tree;
  const visit=async name=>act(async()=>{
    state.active=name;
    if(tree) tree.update(h(StatisticsRoute)); else tree=create(h(StatisticsRoute));
  });
  const props=()=>tree.root.findByType("Report").props;
  try{
    await visit("statistics");
    expect(props().transactions.loading).toBe(true);
    const first=state.feeds[0];
    await act(async()=>first.send("initial"));
    let reloads=0;
    for(const name of ["wallet","statistics","more","statistics","index","statistics","wallet","index","more","wallet","statistics"]){
      await visit(name);
      if(props().transactions.loading) reloads++;
    }
    console.info("report probe",state.mounts,state.renders,state.feeds.length,reloads);
    expect(state.mounts).toBe(1);
    expect(state.renders).toBe(3);
    expect(state.feeds).toHaveLength(1);
    expect(reloads).toBe(0);
    expect(props().transactions.data[0].id).toBe("initial");
    await act(async()=>first.send("initial",true));
    expect(props().transactions.cached).toBe(true);
    await act(async()=>first.send("updated"));
    expect(props().transactions.cached).toBe(false);
    await act(async()=>first.fail({code:"unavailable"}));
    expect(props().transactions.disconnected).toBe(true);
    expect(props().transactions.data[0].id).toBe("updated");
    await act(async()=>props().change("monthly"));
    expect(first.stop).toHaveBeenCalledOnce();
    expect(props().transactions.data).toEqual([]);
    const monthly=state.feeds.at(-1);
    await act(async()=>monthly.send("month"));
    await act(async()=>monthly.fail({code:"permission-denied",message:"Denied"}));
    expect(props().transactions.data).toEqual([]);
    expect(props().transactions.error).toBeTruthy();
    state.uid="b";
    await visit("statistics");
    expect(monthly.stop).toHaveBeenCalledOnce();
    expect(state.mounts).toBe(2);
    expect(props().transactions.loading).toBe(true);
    await act(async()=>monthly.send("obsolete"));
    expect(props().transactions.data).toEqual([]);
  } finally {await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});

it("bounds subscriptions through 120 warm parent updates, transient failure, retry and owner replacement",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  Object.assign(state,{uid:"warm",feeds:[],mounts:0,renders:0});
  let tree,starts=0,stops=0,peak=0,commits=0;
  const observer={subscribe(){starts++;peak=Math.max(peak,starts-stops);},unsubscribe(){stops++;}};
  const render=()=>h(Lifecycle.Provider,{value:observer},h(React.Profiler,{id:"report",onRender:()=>commits++},h(StatisticsRoute)));
  const feed=()=>tree.root.findByType("Report").props.transactions;
  try {
    await act(async()=>{tree=create(render());});
    await act(async()=>state.feeds[0].send("first"));
    const initial=feed().data;
    const before=commits;
    for(let n=0;n<120;n++){
      state.active=["index","statistics","more","statistics","wallet","statistics"][n%6];
      await act(async()=>tree.update(render()));
      expect(feed().data).toBe(initial);
      expect(feed().loading).toBe(false);
    }
    console.info("Warm report probe",commits-before,state.mounts,state.renders,starts,stops,peak);
    expect([state.mounts,state.renders,starts,stops,peak]).toEqual([1,3,1,0,1]);
    const old=state.feeds[0];
    await act(async()=>old.fail({code:"unavailable"}));
    await act(async()=>feed().retry());
    expect(feed().data).toBe(initial);
    await act(async()=>{old.send("obsolete");state.feeds[1].send("reconnected");});
    expect(feed().data[0].id).toBe("reconnected");
    expect(feed().disconnected).toBeFalsy();
    state.uid="replacement";
    await act(async()=>tree.update(render()));
    expect(feed().data).toEqual([]);
    expect([starts,stops,peak]).toEqual([3,2,1]);
  } finally {await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
  expect(stops).toBe(starts);
});
