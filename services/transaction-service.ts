import { auth, firestore } from "@/config/firebase";
import { ResponseType, TransactionType } from "@/types";
import {
  createTransactionId as createId,
  runFinancialDeletion,
  runFinancialOperation,
  uploadTransactionImage,
} from "./financial-operations";

export { fetchMonthlyStats, fetchWeeklyStats, fetchYearlyStats } from "./transaction-statistics";

export const createTransactionId = (): string => createId(firestore);

export const createOrUpdateTransaction = (
  transactionData: Partial<TransactionType>,
  submissionId?: string
): Promise<ResponseType> => {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return Promise.resolve({
      success: false,
      msg: "Sign in before saving a transaction.",
    });
  }
  return runFinancialOperation(firestore, uid, transactionData, {
    submissionId,
    uploadImage: uploadTransactionImage,
  });
};

export const deleteTransaction = (
  transactionId: string,
  revision: number
): Promise<ResponseType> => {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return Promise.resolve({
      success: false,
      msg: "Sign in before deleting a transaction.",
    });
  }
  return runFinancialDeletion(firestore, uid, transactionId, revision);
};
