import React from "react";
import { EditProfile } from "@/components/account";
import { useAuth } from "@/context/auth-context";
import { auth } from "@/config/firebase";
import { updateUser } from "@/services/user-service";
import { back } from "@/utils/account-routes";

export default function EditRoute() {
  const { user, setUser } = useAuth();
  const uid = user?.uid;
  if (!uid) return null;
  return <EditProfile key={uid} user={user} back={back} save={async name => {
    const result = await updateUser(uid, { name });
    if (!result.success || auth.currentUser?.uid !== uid) return false;
    setUser((current: typeof user) => current?.uid === uid ? { ...current, name } : current);
    return true;
  }} />;
}
