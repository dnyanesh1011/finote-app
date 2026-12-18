import { createContext } from "react";
import type { Delay } from "@/utils/device-lock";
export const Covered = createContext(false);
export const DeviceLock = createContext<null|{
  capture:string; unavailable:string; message:string; busy:boolean; delay:Delay|null;
  configure:(next:Delay|null)=>void;
}>(null);

export type CaptureState = {
  generation:number; protect:boolean; available:boolean|null;
  phase:"pending"|"acknowledged"|"error"; message:string;
};
export const CaptureStatus = createContext<CaptureState>({
  generation:0, protect:true, available:null, phase:"pending", message:"Checking capture support..."
});
