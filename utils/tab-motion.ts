import type { BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";

import {createContext} from "react";
import {enterCurve} from "./motion-profile";

export type Travel=0|1|2;
export const defaultTravel:Travel=1; // Physically accepted Glide
export const TabTravel=createContext<Travel>(defaultTravel);
export const choreography={
  baseline:260, glide:245, inset:210, icon:170, compress:68, release:125,
  capsule:{mass:0.8,damping:30,stiffness:420,overshootClamping:true},
} as const;

export function insetDistance(width:number,delta:number) {
  return Math.sign(delta)*Math.min(40,Math.max(0,width)*0.1);
}

// A different scene enters on reversal. Carry unfinished travel across same-direction taps.
export function entryOffset(current:number,distance:number) {
  "worklet";
  if(current*distance<=0) return distance;
  return Math.sign(distance)*Math.min(Math.abs(distance),Math.abs(current));
}

export function tabTransition(width:number,reduced:boolean,travel:Travel=defaultTravel):BottomTabNavigationOptions {
  if (reduced || width<=0 || travel===2) return {animation:"none"};
  return {
    animation:"shift",
    transitionSpec:{animation:"timing",config:travel===1
      ? {duration:choreography.glide,easing:enterCurve}
      : {duration:choreography.baseline,easing:(t:number)=>1-(1-t)**3}},
    sceneStyleInterpolator:({current:{progress}})=>({
      sceneStyle:{
        transform:[{translateX:progress.interpolate({
          inputRange:[-1,0,1],outputRange:[-width,0,width],extrapolate:"clamp",
        })}],
      },
    }),
  };
}
export type Frame={x:number;y:number;width:number;height:number};
export function dockFrame(previous:Record<string,Frame>,key:string,frame:Frame){
  const old=previous[key];
  if (frame.width<=0 || frame.height<=0 || (old && old.x===frame.x && old.y===frame.y &&
      old.width===frame.width && old.height===frame.height)) return previous;
  return {...previous,[key]:frame};
}
