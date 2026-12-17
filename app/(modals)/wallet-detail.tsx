import { localTools } from "@/config/runtime";
import React from "react";
import { router, useLocalSearchParams, useNavigation } from "expo-router";

import { Button } from "@/components/ui/controls";
import { Screen } from "@/components/ui/surfaces";
import { Pending } from "@/components/ledger";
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
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const wallets = useWallets();
  const selected = wallets.data.find(w => w.id === id && w.uid === uid);
  const history = useHistory(uid, selected?.id);
  const select = () => {
    if (navigation.isFocused()) navigation.goBack();
  };
  if (!selected) return <Screen>
    <Pending feed={wallets} label="wallet" />
    <Button label="All wallets" onPress={select} />
  </Screen>;
  return <Wallets wallets={wallets} selected={selected} select={select} history={history}
    review={Review && selected ? <Review key={selected.id} wallet={selected} /> : null}
    edit={openActivity} form={(scheme, walletId) => router.push({
      pathname: "/(modals)/wallet-modal", params: { scheme, ...(walletId ? { id: walletId } : {}) },
    })} />;
}
