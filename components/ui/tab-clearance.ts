import { createContext, useContext } from "react";
import { space } from "./tokens";
export const TabHeight=createContext(0);
export const MeasureTab=createContext<(height:number)=>void>(()=>{});
export function tabPadding(height:number) {
  return {paddingBottom:height>0 ? Math.ceil(height)+space.md : space.xl};
}
export function useTabPadding() {
  return tabPadding(useContext(TabHeight));
}
