import { PasswordForm } from "@/components/account-credentials";
import { Page } from "@/components/account";
import { InlineNotice } from "@/components/ui/notice";
import { useAuth } from "@/context/auth-context";
import { back } from "@/utils/account-routes";

export default function ChangePasswordModal() {
  const { user, updatePassword } = useAuth();
  if (!user?.uid) return null;
  return user.passwordLinked ? <PasswordForm email={user.email ?? ""} key={user.uid} update={updatePassword} back={back} /> :
    <Page title="Security" back={back}><InlineNotice kind="info" message="Password changes are unavailable for this sign-in method." /></Page>;
}
