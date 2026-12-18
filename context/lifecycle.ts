import { createContext } from "react";

// Optional synthetic host hooks. No route, query or account data crosses this boundary.
export const Lifecycle=createContext<null|{
  mount:()=>void;
  subscribe:()=>void;
  unsubscribe:()=>void;
  spring:()=>((finished?:boolean)=>void)|undefined;
}>(null);
