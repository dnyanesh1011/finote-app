import { localTools } from "@/config/runtime";
import React, { useCallback, useState } from "react";
import { BackHandler } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { Wallets } from "@/components/wallets";
import { useAuth } from "@/context/auth-context";
import { useWallets } from "@/context/wallet-feed";
import { useHistory } from "@/hooks/use-ledger";
import { openActivity } from "@/utils/open-activity";

const Review = localTools()?.CurrencyReview;

export default function WalletRoute() {
  const uid = useAuth().user?.uid;
  return uid ? <Owner key={uid} uid={uid} /> : null;
}

function Owner({ uid }: { uid: string }) {
  const [id, select] = useState("");
  const wallets = useWallets();
  const focused = useIsFocused();
  const selected = wallets.data.find(w => w.id === id && w.uid === uid);
  const history = useHistory(uid, focused ? selected?.id : undefined);
  useFocusEffect(useCallback(() => {
    if (!selected) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => { select(""); return true; });
    return () => back.remove();
  }, [selected]));
  return <Wallets wallets={wallets} selected={selected} select={select} history={history}
    review={Review && selected && focused ? <Review key={selected.id} wallet={selected} /> : null}
    edit={openActivity} form={(scheme, walletId) => router.push({
      pathname: "/(modals)/wallet-modal", params: { scheme, ...(walletId ? { id: walletId } : {}) },
    })} />;
}
