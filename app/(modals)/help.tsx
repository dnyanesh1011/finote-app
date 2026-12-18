import { Help } from "@/components/help";
import { back } from "@/utils/account-routes";
import { useAuth } from "@/context/auth-context";
export default function HelpRoute(){
  return useAuth().user?.uid ? <Help back={back} /> : null;
}
