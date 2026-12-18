import { saveDeviceCsv } from "./device-csv";
import { collection, getDocsFromServer, limit, orderBy, query, startAfter, where,
  type QueryDocumentSnapshot } from "firebase/firestore";
import { auth, firestore } from "@/config/firebase";
import { dateRange } from "@/utils/utilities";
import type { Activity } from "@/utils/dashboard";

export async function page(uid: string, cursor?: QueryDocumentSnapshot, range?: ReturnType<typeof dateRange>) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Session changed.");
  const size = range ? 250 : 50;
  const result = await getDocsFromServer(query(collection(firestore, "transactions"),
    where("uid", "==", uid),
    ...(range ? [where("date", ">=", range.start), where("date", "<", range.end)] : []),
    orderBy("date", "desc"), ...(cursor ? [startAfter(cursor)] : []), limit(size)));
  const items = result.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Activity[];
  if (auth.currentUser?.uid !== uid || items.some(item => item.uid !== uid)) throw new Error("Session changed.");
  return { items, cursor: items.length === size ? result.docs[size - 1] : undefined };
}

export async function saveExport(uid: string, from: string, through: string, active: () => boolean) {
  const range = dateRange(from, through);
  const owner = auth.currentUser;
  const check = () => {
    if (!active() || !uid || owner?.uid !== uid || auth.currentUser !== owner) throw new Error("Session changed.");
  };
  return saveDeviceCsv(uid, range, check, async () => {
    const items: Activity[] = [];
    let cursor: QueryDocumentSnapshot | undefined;
    do {
      check();
      const batch = await page(uid, cursor, range);
      items.push(...batch.items);
      cursor = batch.cursor;
      if (items.length > 10000) break;
    } while (cursor);
    return items;
  });
}
