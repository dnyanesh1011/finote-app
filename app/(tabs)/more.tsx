import { localTools } from "@/config/runtime";
import React from "react";
import { More } from "@/components/account";
import { useAuth } from "@/context/auth-context";
import { go } from "@/utils/account-routes";

const Extra = localTools()?.Entry;

export default function MoreRoute() {
  const { user,logout } = useAuth();
  return user?.uid ? <More logout={async()=>(await logout()).success} extra={Extra ? <Extra /> : null} key={user.uid} user={user} go={go} /> : null;
}
