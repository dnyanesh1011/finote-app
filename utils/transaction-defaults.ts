import { Wallet, walletCurrency } from "./analytics";
import { readMoneyMinorUnits } from "./money";

export function eligibleWallet(wallet: Wallet, uid?: string) {
  if (!uid || !wallet.id || uid !== wallet.uid || !walletCurrency(wallet)) return false;
  try { return readMoneyMinorUnits(wallet) >= 0; } catch { return false; }
}

// Volatile convenience hints only. Never retain amounts or account data on disk.
export function transactionHints() {
  let last: {uid:string; id:string; currency:string; counts:Map<string,number>} | undefined;
  return {
    remember(wallet:Wallet, uid:string, category?:string) {
      if (!eligibleWallet(wallet,uid)) return;
      const counts = last?.uid === uid ? last.counts : new Map<string,number>();
      if (category) counts.set(category,(counts.get(category) ?? 0)+1);
      last = { uid,id:wallet.id,currency:wallet.currencyCode!,counts };
    },
    pick(wallets:Wallet[],uid?:string) {
      const eligible = wallets.filter(w=>eligibleWallet(w,uid));
      if (last && last.uid === uid) return eligible.find(w=>w.id === last?.id && w.currencyCode === last.currency);
      return eligible.length === 1 ? eligible[0] : undefined;
    },
    frequency(uid:string|undefined, category:string) {
      return last && last.uid === uid ? last.counts.get(category) ?? 0 : 0;
    },
  };
}
export const hints = transactionHints();
