import React, { createContext, useContext, useMemo } from "react";
import { orderBy, where } from "firebase/firestore";
import { useFirestoreData } from "@/hooks/use-firestore-data";
import { useAuth } from "./auth-context";
import type { WalletType } from "@/types";

type WalletFeed = ReturnType<typeof useFirestoreData<WalletType>>;
const Feed = createContext<WalletFeed | null>(null);

export function WalletProvider({ children }: React.PropsWithChildren) {
  const uid = useAuth().user?.uid;
  const constraints = useMemo(() => uid
    ? [where("uid", "==", uid), orderBy("created", "desc")] : [], [uid]);
  const { data, loading, error, retry, cached, disconnected } = useFirestoreData<WalletType>("wallets", constraints, !!uid,true);
  const value = useMemo(() => ({ data, loading, error, retry, cached, disconnected }), [data, loading, error, retry, cached, disconnected]);
  return <Feed.Provider value={value}>{children}</Feed.Provider>;
}

export function useWallets() {
  const feed = useContext(Feed);
  if (!feed) throw new Error("Missing wallet provider");
  return feed;
}
