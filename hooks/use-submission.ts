import { useLayoutEffect, useRef } from "react";

// Keep the lock through a successful dismissal, including the native exit transition.
export function useSubmission(owner: string | undefined, focused: () => boolean) {
  const initial = useRef(owner);
  const mounted = useRef(false);
  const locked = useRef(false);
  const valid = !!owner && owner === initial.current;
  useLayoutEffect(() => {
    mounted.current = valid;
    return () => { mounted.current = false; };
  }, [valid]);
  const active = () => mounted.current && focused();
  return {
    valid, active,
    begin() {
      if (!active() || locked.current) return false;
      locked.current = true;
      return true;
    },
    retry() { locked.current = false; },
  };
}
