import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CurrencyType } from "@/types";
import type { Activity } from "@/utils/dashboard";
import { searchLoaded } from "@/utils/utilities";

export type Quote = { rates: CurrencyType[]; received: number; updated: number | null };
export type LoadQuote = (code: string, signal: AbortSignal) => Promise<Quote>;
export function useQuote(code: string, load: LoadQuote) {
  const [attempt, change] = useState(0);
  const [result, set] = useState<{ code: string; attempt: number; quote?: Quote }>();
  useEffect(() => {
    set(undefined);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
      set({ code, attempt });
    }, 15000);
    void load(code, controller.signal).then(quote => {
      if (!controller.signal.aborted) set({ code, attempt, quote });
    }, () => {
      if (!controller.signal.aborted) set({ code, attempt });
    }).finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load, code, attempt]);
  const current = result?.code === code && result.attempt === attempt ? result : undefined;
  return { quote: current?.quote, loading: !current, retry: () => change(n => n + 1) };
}

export type GetPage<T> = (uid: string, cursor?: T) => Promise<{ items: Activity[]; cursor?: T }>;

export function useSearch<T>(uid: string, text: string, names: Map<string, string>, get: GetPage<T>) {
  const [term, apply] = useState("");
  const [state, set] = useState<{ uid: string; data: Activity[]; cursor?: T; loading: boolean; failed: boolean }>();
  const session = useRef({ sequence: 0, busy: false });
  useEffect(() => {
    const id = setTimeout(() => apply(text), 220);
    return () => clearTimeout(id);
  }, [text]);
  const request = useCallback(async (cursor?: T) => {
    const current = session.current;
    if (current.busy || !uid) return;
    current.busy = true;
    const generation = ++current.sequence;
    set(old => ({ uid, data: cursor && old?.uid === uid ? old.data : [], cursor, loading: true, failed: false }));
    try {
      const page = await get(uid, cursor);
      if (current.sequence !== generation) return;
      set(old => ({ uid, data: [...new Map([...(old?.data ?? []), ...page.items]
        .filter(t => t.uid === uid).map(t => [t.id, t])).values()],
        cursor: page.cursor, loading: false, failed: false }));
    } catch {
      if (current.sequence === generation) set(old => old && ({ ...old, loading: false, failed: true }));
    } finally {
      if (current.sequence === generation) current.busy = false;
    }
  }, [get, uid]);
  useEffect(() => {
    const current = session.current;
    void request();
    return () => { current.sequence++; current.busy = false; };
  }, [request]);
  const current = state?.uid === uid ? state : undefined;
  const items = useMemo(() => current && text === term ? searchLoaded(current.data, uid, term, names) : [],
    [current, uid, term, text, names]);
  return { items, total: current?.data.length ?? 0, more: !!current?.cursor,
    loading: !current || current.loading || text !== term, failed: current?.failed,
    next: () => request(current?.cursor) };
}
