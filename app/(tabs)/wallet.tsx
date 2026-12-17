import React from "react";
import { router } from "expo-router";
import { Wallets } from "@/components/wallets";
import { useAuth } from "@/context/auth-context";
import { useWallets } from "@/context/wallet-feed";
import { openActivity } from "@/utils/open-activity";

const select = (id: string) => router.push({ pathname: "/(modals)/wallet-detail", params: { id } });

export default function WalletRoute() {
  const uid = useAuth().user?.uid;
  const wallets = useWallets();
  return uid ? <Wallets key={uid} wallets={wallets} select={select}
    history={{ data: [], loading: false, error: null, retry: () => {} }}
    edit={openActivity} form={scheme => router.push({
      pathname: "/(modals)/wallet-modal", params: { scheme },
    })} /> : null;
}
