import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { Alert } from "react-native";
import type { createFeedback, Decision, Notice } from "@/utils/feedback";

export const FeedbackContext = createContext<ReturnType<typeof createFeedback> | null>(null);

export function useFeedback() {
  const store = useContext(FeedbackContext);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  return {
    active: () => mounted.current,
    notify(message: string, kind: Notice["kind"] = "success") {
      if (mounted.current) store?.notify({ kind, message });
    },
    confirm(request: Decision) {
      if (!mounted.current) return;
      let used = false;
      const once = (fn?: () => void) => () => {
        if (used || !mounted.current) return;
        used = true;
        fn?.();
      };
      const accept = once(request.accept);
      const reject = once(request.reject);
      if (store) {
        if (!store.ask({ ...request, accept, reject })) reject();
        return;
      }
      // Standalone previews and isolated route harnesses outside the application host.
      Alert.alert(request.title, request.message, [
        { text: request.cancel, style: "cancel", onPress: reject },
        { text: request.action, style: request.destructive ? "destructive" : "default", onPress: accept },
      ]);
    },
  };
}
