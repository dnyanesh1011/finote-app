import { auth, firestore } from "@/config/firebase";
import { ResponseType, WalletType } from "@/types";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { z } from "zod";
import { uploadFileToCloudinary } from "./images-service";
import { runWalletDeletion } from "./wallet-operations";
import {
  isCloudinarySecureUrl,
  readTwoDecimalCurrencyCode,
} from "@/utils/money";

export { runWalletDeletion } from "./wallet-operations";

const walletInputSchema = z.object({
  id: z.string().trim().min(1).max(150).optional(),
  name: z.string().trim().min(1, "Enter a wallet name.").max(80),
  image: z.union([
    z.string().url().refine(isCloudinarySecureUrl, "Wallet images must be hosted securely on Cloudinary."),
    z.object({ uri: z.string().trim().min(1) }).passthrough(),
    z.number(),
    z.null(),
  ]),
  currencyCode: z.string().regex(/^[A-Z]{3}$/).optional(),
  uid: z.string().trim().min(1).optional(),
});

export const createOrUpdateWallet = async (
  walletData: Partial<WalletType>
): Promise<ResponseType> => {
  let uploadedImage = false;
  try {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error("Sign in before saving a wallet.");
    const parsed = walletInputSchema.safeParse(walletData);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);
    if (parsed.data.uid && parsed.data.uid !== uid) {
      throw new Error("Wallet owner does not match the signed-in user.");
    }

    let image = parsed.data.image;
    if (image && typeof image !== "string" && typeof image !== "number" && image.uri) {
      const upload = await uploadFileToCloudinary(image, "wallets");
      if (!upload.success || typeof upload.data !== "string") {
        throw new Error(upload.msg || "Wallet image upload failed.");
      }
      uploadedImage = true;
      image = upload.data;
    }

    if (parsed.data.id) {
      const walletRef = doc(firestore, "wallets", parsed.data.id);
      const snapshot = await getDoc(walletRef);
      if (!snapshot.exists()) throw new Error("Wallet not found.");
      if (snapshot.data().uid !== uid) {
        throw new Error("You do not have permission to change this wallet.");
      }
      await updateDoc(walletRef, {
        name: parsed.data.name,
        image,
      });
      return {
        success: true,
        data: { ...snapshot.data(), id: walletRef.id, name: parsed.data.name, image },
      };
    }

    const currencyCode = readTwoDecimalCurrencyCode({
      currencyCode: parsed.data.currencyCode ?? "USD",
    });
    const walletRef = doc(collection(firestore, "wallets"));
    const newWallet = {
      name: parsed.data.name,
      image,
      uid,
      amount: 0,
      totalIncome: 0,
      totalExpenses: 0,
      amountMinorUnits: 0,
      totalIncomeMinorUnits: 0,
      totalExpensesMinorUnits: 0,
      moneyVersion: 2,
      currencyCode,
      transactionCount: 0,
      created: new Date(),
    };
    await setDoc(walletRef, newWallet);
    return { success: true, data: { ...newWallet, id: walletRef.id } };
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Could not save this wallet.";
    if (uploadedImage) {
      console.error(
        "Wallet save failed after image upload; orphan cleanup may be required."
      );
      return {
        success: false,
        msg: `${msg} The wallet was not changed; the uploaded image may require cleanup.`,
        data: { orphanedUpload: true },
      };
    }
    return { success: false, msg };
  }
};

export const deleteWallet = async (walletId: string): Promise<ResponseType> => {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return { success: false, msg: "Sign in before deleting a wallet." };
  }
  return runWalletDeletion(firestore, uid, walletId);
};

export const deleteTransactionByWalletId = async (
  _walletId: string
): Promise<ResponseType> => ({
  success: false,
  msg: "Transactions must be deleted individually to keep wallet totals consistent.",
});
