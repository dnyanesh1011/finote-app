import React from "react";
import { Search } from "@/components/discovery";
import { useAuth } from "@/context/auth-context";
import { useWallets } from "@/context/wallet-feed";
import { page } from "@/services/local-export";
import { back } from "@/utils/account-routes";
import { openActivity } from "@/utils/open-activity";

export default function SearchRoute() {
  const uid = useAuth().user?.uid;
  const wallets = useWallets();
  if (!uid) return null;
  return <Search key={uid} uid={uid} wallets={wallets.data} get={page} edit={openActivity} back={back} />;
}
