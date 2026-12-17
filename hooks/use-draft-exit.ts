import { createContext, useContext, useLayoutEffect } from "react";
import { exitGate } from "@/utils/navigation-policy";

export const ExitContext = createContext<ReturnType<typeof exitGate> | null>(null);

export function useDraftExit(dirty: boolean) {
  const gate = useContext(ExitContext);
  useLayoutEffect(() => {
    if (!gate) return;
    gate.dirty = dirty;
    return () => { gate.dirty = false; };
  }, [dirty, gate]);
  return {
    begin: () => gate?.begin() ?? true,
    retry() { if (gate) gate.pending = false; },
    saved() { if (gate) gate.pending = gate.dirty = false; },
  };
}
