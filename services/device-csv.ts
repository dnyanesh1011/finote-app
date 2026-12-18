import { StorageAccessFramework as files } from "expo-file-system/legacy";
import { Platform } from "react-native";
import { dateRange, transactionCsv } from "@/utils/utilities";
import type { Activity } from "@/utils/dashboard";

export async function saveDeviceCsv(uid: string, range: ReturnType<typeof dateRange>,
  check: () => void, load: () => Promise<Activity[]>) {
  check();
  if (Platform.OS !== "android") throw new Error("Android only.");
  const choice = await files.requestDirectoryPermissionsAsync();
  if (!choice.granted) return "Save cancelled.";
  if (!choice.directoryUri.startsWith("content://com.android.externalstorage.documents/tree/"))
    return "Choose a local device folder. Cloud providers are disabled.";
  check();
  const items = await load();
  if (items.length > 10000) return "More than 10,000 rows. Choose a shorter period. Nothing saved.";
  if (!items.length) return "No transactions found. Nothing saved.";
  const csv = transactionCsv(uid, items, range);
  check();
  const uri = await files.createFileAsync(choice.directoryUri, "Finote-" + Date.now(), "text/csv");
  check();
  await files.writeAsStringAsync(uri, csv);
  check();
  return "Saved " + items.length + " transactions to the selected folder.";
}
