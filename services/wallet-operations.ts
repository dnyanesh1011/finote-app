import {
  collection,
  doc,
  Firestore,
  getDocs,
  query,
  runTransaction,
  where,
} from "firebase/firestore";
import { ResponseType } from "@/types";

export const runWalletDeletion = async (
  db: Firestore,
  uid: string,
  walletId: string
): Promise<ResponseType> => {
  try {
    if (!uid) throw new Error("Sign in before deleting a wallet.");
    if (!walletId || walletId.includes("/")) {
      throw new Error("Invalid wallet identifier.");
    }
    const walletRef = doc(db, "wallets", walletId);
    await runTransaction(db, async (transaction) => {
      const walletSnapshot = await transaction.get(walletRef);
      if (!walletSnapshot.exists()) throw new Error("Wallet not found.");
      const wallet = walletSnapshot.data();
      if (wallet.uid !== uid) {
        throw new Error("You do not have permission to delete this wallet.");
      }
      if (!Number.isSafeInteger(wallet.transactionCount)) {
        const history = await getDocs(
          query(
            collection(db, "transactions"),
            where("uid", "==", uid),
            where("walletId", "==", walletId)
          )
        );
        if (!history.empty) {
          throw new Error("This wallet contains transactions and cannot be deleted.");
        }
        throw new Error(
          "Wallet history cannot be verified safely; deletion is disabled for this wallet."
        );
      }
      if (wallet.transactionCount !== 0) {
        throw new Error("This wallet contains transactions and cannot be deleted.");
      }
      throw new Error("Wallet deletion is disabled pending trusted history verification.");
    });
    return { success: true };
  } catch (error) {
    return {
      success: false,
      msg: error instanceof Error ? error.message : "Could not delete this wallet.",
    };
  }
};
