import React, { useMemo } from "react";
import { router } from "expo-router";
import { limit, orderBy, where } from "firebase/firestore";
import Dashboard from "@/components/dashboard";
import { useAuth } from "@/context/auth-context";
import { useFirestoreData } from "@/hooks/use-firestore-data";
import type { TransactionType, WalletType } from "@/types";
import { ActivityRow, Direction, editParams } from "@/utils/dashboard";

const search = () => router.push("/(modals)/search-modal");
const create = (type: Direction) =>
  router.push({ pathname: "/(modals)/transaction-modal", params: { type } });
const edit = (item: ActivityRow) => {
  const params = editParams(item);
  if (params) router.push({ pathname: "/(modals)/transaction-modal", params });
};

export default function Home() {
  const { user } = useAuth();
  const uid = user?.uid;
  const recent = useMemo(() => uid
    ? [where("uid", "==", uid), orderBy("date", "desc"), limit(30)] : [], [uid]);
  const owned = useMemo(() => uid
    ? [where("uid", "==", uid), orderBy("created", "desc")] : [], [uid]);
  const transactions = useFirestoreData<TransactionType>("transactions", recent, !!uid);
  const { data, loading, error, retry } = useFirestoreData<WalletType>("wallets", owned, !!uid);
  const wallets = useMemo(() => ({ data, loading, error, retry }), [data, loading, error, retry]);

  if (!uid) return null;
  return <Dashboard key={uid} name={user.name?.trim().split(/\s+/)[0] ?? ""}
    wallets={wallets} transactions={transactions} create={create} edit={edit} search={search} />;
}
