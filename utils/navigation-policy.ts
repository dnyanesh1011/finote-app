// Values in logical pixels and seconds. A flick must clear two activation distances.
export const swipe = { inset: 28, activate: 16, vertical: 10, projection: 0.14, parallax: 0.08 };

// Native hit testing uses local panel coordinates, once at pointer down.
export function swipeBounds(width: number, leftInset = 0) {
  const start = Math.max(swipe.inset, leftInset);
  return { left: -start, width: Math.max(0, width / 2 - start) };
}

export function completeSwipe(x: number, velocity: number, width: number) {
  "worklet";
  if (width <= 0 || x < 2 * swipe.activate || velocity < -400) return false;
  return x + Math.max(0, velocity) * swipe.projection >= width * 0.45;
}

export function eligible(name: string, previous: string | undefined, owner?: string) {
  return !!owner && name.startsWith("(modals)/") &&
    (previous === "(tabs)" || !!previous?.startsWith("(modals)/"));
}

export function canPan(allowed: boolean, focused: boolean, reduced: boolean, keyboard: boolean) {
  return allowed && focused && !reduced && !keyboard;
}

export function exitGate() {
  let phase: "idle" | "prompt" | "leaving" = "idle";
  let pending = false;
  const listeners = new Set<() => void>();
  return {
    dirty: false,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    busy: () => pending,
    get pending() { return pending; },
    set pending(next: boolean) {
      if (next === pending) return;
      pending = next;
      listeners.forEach(fn => fn());
    },
    begin() {
      if (phase !== "idle" || this.pending) return false;
      this.pending = true;
      return true;
    },
    request() {
      if (phase !== "idle" || this.pending) return "block";
      if (this.dirty) {
        phase = "prompt";
        return "ask";
      }
      phase = "leaving";
      return "leave";
    },
    decide(discard: boolean) {
      if (phase !== "prompt") return false;
      phase = discard ? "leaving" : "idle";
      return discard;
    },
  };
}
