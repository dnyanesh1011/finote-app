import { doc, Firestore, runTransaction } from "firebase/firestore";
import { UserType } from "@/types";

type UserIdentity = {
  uid: string;
  email: string | null;
  name: string | null;
  image?: string | null;
};

export const ensureUserProfile = async (
  db: Firestore,
  identity: UserIdentity,
  initialName?: string,
  active: () => boolean = () => true
): Promise<NonNullable<UserType>> => {
  if (!identity.uid) throw new Error("Authenticated user ID is required.");
  const profileRef = doc(db, "users", identity.uid);
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(profileRef);
    if (!active()) throw new Error("Session changed.");
    if (!snapshot.exists()) {
      const profile = {
        uid: identity.uid,
        email: identity.email,
        name: initialName ?? identity.name,
        image: identity.image ?? null,
        createdAt: new Date(),
      };
      transaction.set(profileRef, profile);
      return profile;
    }

    const existing = snapshot.data();
    if (existing.uid && existing.uid !== identity.uid) {
      throw new Error("Profile owner does not match the authenticated user.");
    }
    if (initialName && !(typeof existing.name === "string" && existing.name.trim())) {
      transaction.update(profileRef, { name: initialName });
      return { ...existing, name: initialName, uid: identity.uid };
    }
    return {
      ...existing,
      uid: identity.uid,
      email: existing.email ?? identity.email,
      name: existing.name ?? identity.name,
    };
  });
};
