import { beforeEach, it, expect, vi } from "vitest";
import { saveExport } from "../services/local-export";
const state = vi.hoisted(() => ({
  auth: {}, get: vi.fn(), pick: vi.fn(), create: vi.fn(), write: vi.fn(),
}));
vi.mock("@/config/firebase", () => ({ auth: state.auth, firestore: {} }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(), query: (...args) => args, where: (...args) => args,
  limit: vi.fn(), orderBy: vi.fn(), getDocsFromServer: state.get,
}));
vi.mock("expo-file-system/legacy", () => ({ StorageAccessFramework: {
  requestDirectoryPermissionsAsync: state.pick, createFileAsync: state.create, writeAsStringAsync: state.write,
} }));
vi.mock("react-native", () => ({ Platform: { OS: "android" } }));
const save = () => saveExport("a", "2026-01-01", "2026-01-31", () => true);
const rows = uid => ({ docs: [{ id: "row", data: () => ({ uid, type: "income", walletId: "wallet",
  date: new Date("2026-01-02"), amount: 1 }) }] });
beforeEach(() => {
  vi.resetAllMocks();
  state.auth.currentUser = { uid: "a" };
  state.pick.mockResolvedValue({ granted: true, directoryUri: "content://com.android.externalstorage.documents/tree/local" });
  state.get.mockResolvedValue(rows("a"));
  state.create.mockResolvedValue("local-file");
});
it("rejects another owner before the picker or a mismatched server row before writing", async () => {
  state.auth.currentUser = { uid: "b" };
  await expect(save()).rejects.toThrow();
  expect(state.pick).not.toHaveBeenCalled();
  state.auth.currentUser = { uid: "a" };
  state.get.mockResolvedValueOnce(rows("b"));
  await expect(save()).rejects.toThrow();
  expect(state.write).not.toHaveBeenCalled();
});
it("blocks an account replacement even with the same UID before writing", async () => {
  state.create.mockImplementationOnce(async () => { state.auth.currentUser = { uid: "a" }; return "file"; });
  await expect(save()).rejects.toThrow(/Session/);
  expect(state.create).toHaveBeenCalledOnce();
  expect(state.write).not.toHaveBeenCalled();
});
it("confirms the local write before success and never claims an interrupted write", async () => {
  state.write.mockRejectedValueOnce(new Error("Storage unavailable"));
  await expect(save()).rejects.toThrow();
  await expect(save()).resolves.toContain("Saved 1");
  expect(state.get.mock.calls[0][0]).toContainEqual(["uid", "==", "a"]);
});
it("rejects cloud destinations before reading records", async () => {
  state.pick.mockResolvedValueOnce({ granted: true, directoryUri: "content://external.cloud/tree" });
  await expect(save()).resolves.toContain("Cloud providers are disabled");
  expect(state.get).not.toHaveBeenCalled();
});
