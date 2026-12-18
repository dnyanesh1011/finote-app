import { firestore, auth } from "@/config/firebase";
import { doc, runTransaction } from "firebase/firestore";
import { nameError } from "@/utils/account-security";
import type { UserDataType, ResponseType } from "../types";

export async function updateUser(uid: string, updatedData: UserDataType, active: () => boolean): Promise<ResponseType> {
  const owner = auth.currentUser;
  const name = updatedData.name.trim();
  if (!uid || !owner || owner.uid !== uid || nameError(name) || !active()) return { success: false };
  try {
    const ref = doc(firestore, "users", uid);
    await runTransaction(firestore, async transaction => {
      const snapshot = await transaction.get(ref);
      if (!active() || auth.currentUser !== owner || (snapshot.exists() && snapshot.data().uid && snapshot.data().uid !== uid))
        throw new Error("Session changed.");
      if (snapshot.exists()) transaction.update(ref, { name });
      else transaction.set(ref, { uid, name, email: owner.email, image: null, createdAt: new Date() });
    });
    return { success: active() && auth.currentUser === owner };
  } catch {
    return { success: false };
  }
}
