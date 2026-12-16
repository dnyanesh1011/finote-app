import React from "react";
import { More } from "@/components/account";
import { useAuth } from "@/context/auth-context";
import { go } from "@/utils/account-routes";

export default function MoreRoute() {
  const { user } = useAuth();
  return user?.uid ? <More key={user.uid} user={user} go={go} /> : null;
}
