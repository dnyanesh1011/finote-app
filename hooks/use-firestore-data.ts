import { firestore } from "@/config/firebase";
import {
  collection,
  DocumentData,
  onSnapshot,
  query,
  Query,
  QueryConstraint,
} from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";

export const useFirestoreData = <T = DocumentData>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  enabled: boolean = true
) => {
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
  }>({ query: null, data: [], error: null, loading: true });

  useEffect(() => {
    let active = true;
    if (!enabled || !firestoreQuery) {
      setResult({ query: firestoreQuery, data: [], error: null, loading: false });
      return () => {
        active = false;
      };
    }

    setResult({ query: firestoreQuery, data: [], error: null, loading: true });

    const unsubscribe = onSnapshot(
      firestoreQuery,
      (snapshot) => {
        if (!active) return;
        const fetchedData = snapshot.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        })) as (T & { id: string })[];
        if (active) {
          setResult({
            query: firestoreQuery,
            data: fetchedData,
            error: null,
            loading: false,
          });
        }
      },
      (err) => {
        if (!active) return;
        console.error("Firestore subscription failed", err.code);
        if (active) {
          setResult({
            query: firestoreQuery,
            data: [],
            error: err.message,
            loading: false,
          });
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [enabled, firestoreQuery, attempt]);

  if (result.query !== firestoreQuery) {
    return {
      retry,
      data: [],
      loading: enabled && Boolean(firestoreQuery),
      error: null,
    };
  }
  return { retry, data: result.data, loading: result.loading, error: result.error };
};
