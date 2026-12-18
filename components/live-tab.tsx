import React,{useLayoutEffect,useRef} from "react";
import { View } from "react-native";
import Animated,{cancelAnimation,useAnimatedStyle,useSharedValue,withDelay,withSequence,withSpring,withTiming} from "react-native-reanimated";
import { House, Wallet } from "phosphor-react-native";
import { Lifecycle } from "@/context/lifecycle";
import { choreography, TabTravel, type Frame } from "@/utils/tab-motion";
import { glass } from "./ui/tokens";
import { useColors } from "./ui/theme";

const settle=choreography.capsule;
export function Capsule({frame,reduced}:{frame?:Frame;reduced:boolean}){
  const c=useColors();
  const observer=React.useContext(Lifecycle);
  const x=useSharedValue(0);
  const first=useRef(true);
  useLayoutEffect(()=>{
    if(!frame) return;
    x.value=first.current || reduced ? frame.x : withSpring(frame.x,settle,observer?.spring());
    first.current=false;
  },[frame,reduced,x,observer]);
  const style=useAnimatedStyle(()=>({transform:[{translateX:x.value}]}));
  return <Animated.View testID="dock-capsule" pointerEvents="none" style={[glass(c,"selection"),{
    position:"absolute",left:0,top:frame?.y??0,width:frame?.width??0,height:frame?.height??0,
    borderRadius:26,borderWidth:1,borderColor:c.accent+"38",borderTopColor:c.accent+"75",
  },style]} />;
}

type IconProps={name:string;selected:boolean;reduced:boolean;color:string};
function Part({name,selected,reduced,color,index}:{index:number}&IconProps) {
  const travel=React.useContext(TabTravel);
  const pulse=useSharedValue(0);
  const previous=useRef(selected);
  const bar=name==="statistics";
  const tile=name==="more";
  const depth=travel ? [0.2,0.32,0.24][index] : 0.63;
  useLayoutEffect(()=>{
    const entered=!previous.current && selected;
    const left=previous.current && !selected;
    previous.current=selected;
    if (travel && !reduced) {
      // Start from the current pose and let a new target supersede unfinished work.
      if (entered) pulse.value=withSequence(
        withTiming(1,{duration:choreography.compress}),
        withTiming(0,{duration:choreography.release}));
      else if (left) pulse.value=withTiming(0,{duration:choreography.release});
    } else if (reduced || !selected) {
      cancelAnimation(pulse);
      pulse.value=0;
    } else if (entered) {
      pulse.value=1;
      pulse.value=withDelay(bar ? index*32 : 0,withSpring(0,settle));
    }
  },[selected,reduced,bar,index,pulse,travel]);
  const style=useAnimatedStyle(()=>{
    const p=pulse.value;
    if(bar) return {transform:[{scaleY:1-depth*p}]};
    if(tile) return {transform:[{translateX:(index%2 ? 1:-1)*p*(travel ? 0.85 : 1.6)},{translateY:(index<2?-1:1)*p*(travel ? 0.85 : 1.6)}]};
    return {transform:[{translateY:name==="wallet"?(travel ? -1.8 : -3)*p:0},{scale:1-(name==="index"?(travel ? 0.075 : 0.14):0.03)*p}]};
  });
  if(bar || tile) return <Animated.View style={[{width:bar?5:9,height:bar?[11,21,15][index]:9,
    transformOrigin:"bottom",borderRadius:2.5,backgroundColor:color},style]} />;
  const Glyph=name==="wallet"?Wallet:House;
  return <Animated.View style={style}><Glyph size={23} weight={selected?"fill":"regular"} color={color}/></Animated.View>;
}
export const LiveTab=React.memo(function LiveTab(props:IconProps){
  const count=props.name==="more"?4:props.name==="statistics"?3:1;
  const press=useSharedValue(1);
  const style=useAnimatedStyle(()=>({transform:[{scale:press.value}]}));
  useLayoutEffect(()=>{press.value=props.reduced ? 1 : withTiming(props.selected?1:0.96,{duration:choreography.icon});},[press,props.reduced,props.selected]);
  return <Animated.View style={style} importantForAccessibility="no-hide-descendants">
    <View style={{width:23,height:23,flexDirection:"row",flexWrap:"wrap",gap:3,
      justifyContent:"center",alignContent:"center",alignItems:count===3?"flex-end":"center"}}>
      {Array.from({length:count},(_,index)=><Part key={index} index={index} {...props}/>)}
    </View>
  </Animated.View>;
});
