import { useLocalSearchParams } from "expo-router";
import React from "react";
import { Settings } from "@/components/account";
import { useAuth } from "@/context/auth-context";
import { back, go } from "@/utils/account-routes";

export default function SettingsRoute() {
  const {section}=useLocalSearchParams<{section?:string}>();
  const { user } = useAuth();
  return user?.uid ? <Settings securityOnly={section==="security"} go={go} key={user.uid} back={back} /> : null;
}
