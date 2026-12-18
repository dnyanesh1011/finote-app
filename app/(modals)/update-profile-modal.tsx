import React from "react";
import { EditProfile } from "@/components/account";
import { useAuth } from "@/context/auth-context";
import { back } from "@/utils/account-routes";

export default function EditRoute() {
  const { user, saveName } = useAuth();
  const uid = user?.uid;
  if (!uid) return null;
  return <EditProfile key={uid} user={user} back={back} save={saveName} />;
}
