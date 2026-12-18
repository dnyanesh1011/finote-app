import { Lifecycle } from "@/context/lifecycle";
import { firestore } from "@/config/firebase";
import {
  collection,
  DocumentData,
  onSnapshot,
  query,
  Query,
  QueryConstraint,
} from "firebase/firestore";
import { useContext, useCallback, useEffect, useMemo, useState } from "react";

export const useFirestoreData = <T = DocumentData>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  enabled: boolean = true,
  trackFreshness = false
) => {
  const observer=useContext(Lifecycle);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  const firestoreQuery = useMemo<Query<DocumentData> | null>(
    () =>
      collectionName && constraints.length > 0
        ? query(collection(firestore, collectionName), ...constraints)
        : null,
    [collectionName, constraints]
  );
  const [result, setResult] = useState<{
    query: Query<DocumentData> | null;
    data: (T & { id: string })[];
    error: string | null;
    loading: boolean;
    cached?:boolean;
    disconnected?:boolean;
  }>({ query: null, data: [], error: null, loading: true });

  useEffect(() => {
    let active = true;
    if (!enabled || !firestoreQuery) {
      setResult({ query: firestoreQuery, data: [], error: null, loading: false });
      return () => {
        active = false;
      };
    }

    setResult(previous => previous.query===firestoreQuery && previous.disconnected
      ? previous : { query: firestoreQuery, data: [], error: null, loading: true });

    let first=true;
    const unsubscribe = onSnapshot(
      firestoreQuery,
      {includeMetadataChanges:trackFreshness},
      (snapshot) => {
        if (!active) return;
        const cached=trackFreshness && !!(snapshot.metadata?.fromCache || snapshot.metadata?.hasPendingWrites);
        const initial=first;
        first=false;
        if (!initial && trackFreshness && snapshot.docChanges?.().length === 0) {
          setResult(previous=>previous.query===firestoreQuery && !previous.loading && !previous.error
            ? {...previous,cached,disconnected:false}
            : {query:firestoreQuery,data:[],error:null,loading:false,cached});
          return;
        }
        const fetchedData = snapshot.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        })) as (T & { id: string })[];
        if (active) {
          setResult({
            query: firestoreQuery,
            data: fetchedData, cached,
            error: null,
            loading: false,
          });
        }
      },
      (err) => {
        if (!active) return;
        console.error("Firestore subscription failed", err.code);
        if (active) {
          setResult(previous=>trackFreshness && collectionName==="transactions" && err.code==="unavailable" && previous.query===firestoreQuery &&
            !previous.loading && !previous.error && previous.data.length>0
            ? {...previous,cached:true,disconnected:true}
            : {
            query: firestoreQuery,
            data: [],
            error: err.message,
            loading: false,
          });
        }
      }
    );

    observer?.subscribe();
    return () => {
      observer?.unsubscribe();
      active = false;
      unsubscribe();
    };
  }, [enabled, firestoreQuery, attempt, trackFreshness, collectionName, observer]);

  if (result.query !== firestoreQuery) {
    return {
      retry,
      data: [],
      loading: enabled && Boolean(firestoreQuery),
      error: null,
    };
  }
  return { retry, cached: result.cached,disconnected:result.disconnected, data: result.data, loading: result.loading, error: result.error };
};
