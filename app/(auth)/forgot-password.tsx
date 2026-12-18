import { RecoveryForm } from "@/components/account-credentials";
import { useAuth } from "@/context/auth-context";
import { back } from "@/utils/account-routes";

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  return <RecoveryForm request={forgotPassword} back={back} />;
}
