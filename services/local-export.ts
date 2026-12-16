import { StorageAccessFramework as files } from "expo-file-system/legacy";
import { Platform } from "react-native";
import { collection, getDocsFromServer, limit, orderBy, query, startAfter, where,
  type QueryDocumentSnapshot } from "firebase/firestore";
import { auth, firestore } from "@/config/firebase";
import { dateRange, transactionCsv } from "@/utils/utilities";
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
  const check = () => {
    if (!active() || !uid || auth.currentUser?.uid !== uid) throw new Error("Session changed.");
  };
  check();
  if (Platform.OS !== "android") throw new Error("Android only.");
  const choice = await files.requestDirectoryPermissionsAsync();
  if (!choice.granted) return "Save cancelled.";
  if (!choice.directoryUri.startsWith("content://com.android.externalstorage.documents/tree/"))
    return "Choose a local device folder. Cloud providers are disabled.";
  const items: Activity[] = [];
  let cursor: QueryDocumentSnapshot | undefined;
  do {
    check();
    const batch = await page(uid, cursor, range);
    items.push(...batch.items);
    cursor = batch.cursor;
    if (items.length > 10000) return "More than 10,000 rows. Choose a shorter period. Nothing saved.";
  } while (cursor);
  if (!items.length) return "No transactions found. Nothing saved.";
  const csv = transactionCsv(uid, items, range);
  check();
  const uri = await files.createFileAsync(choice.directoryUri, "Finote-" + Date.now(), "text/csv");
  check();
  await files.writeAsStringAsync(uri, csv);
  return "Saved " + items.length + " transactions to the selected folder.";
}
