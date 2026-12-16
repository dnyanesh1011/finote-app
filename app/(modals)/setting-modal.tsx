import React from "react";
import { Settings } from "@/components/account";
import { useAuth } from "@/context/auth-context";
import { back } from "@/utils/account-routes";

export default function SettingsRoute() {
  const { user } = useAuth();
  return user?.uid ? <Settings key={user.uid} back={back} /> : null;
}
