import React from "react";
import { Profile } from "@/components/account";
import { useAuth } from "@/context/auth-context";
import { back, go } from "@/utils/account-routes";

export default function ProfileRoute() {
  const { user, logout, retryProfile } = useAuth();
  return user?.uid ? <Profile retryProfile={retryProfile} key={user.uid} user={user} go={go} back={back}
    logout={async () => (await logout()).success} /> : null;
}
