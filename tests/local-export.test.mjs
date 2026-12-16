import { beforeEach, expect, it, vi } from "vitest";
import { saveExport, page } from "../services/local-export";
import { fixtures } from "../dev/dashboard-fixtures";

const mocks = vi.hoisted(() => ({
  auth: { currentUser: { uid: "demo" } }, get: vi.fn(), pick: vi.fn(), create: vi.fn(), write: vi.fn(),
}));
vi.mock("@/config/firebase", () => ({ auth: mocks.auth, firestore: {} }));
vi.mock("react-native", () => ({ Platform: { OS: "android" } }));
vi.mock("expo-file-system/legacy", () => ({ StorageAccessFramework: {
  requestDirectoryPermissionsAsync: mocks.pick, createFileAsync: mocks.create, writeAsStringAsync: mocks.write,
} }));
vi.mock("firebase/firestore", () => ({
  collection: (_, name) => name, query: (...args) => args, limit: n => n, where: (...args) => args,
  orderBy: (...args) => args, startAfter: doc => doc.id, getDocsFromServer: mocks.get,
}));
const local = "content://com.android.externalstorage.documents/tree/primary%3ATest";
const run = () => saveExport("demo", "2026-12-01", "2026-12-31", () => true);
const snapshot = items => ({ docs: items.map(item => ({ id: item.id, data: () => item })) });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.currentUser = { uid: "demo" };
  mocks.pick.mockResolvedValue({ granted: true, directoryUri: local });
  mocks.create.mockResolvedValue(local + "/file");
});

it("does not fetch or write on cancellation or a non-local document provider", async () => {
  mocks.pick.mockResolvedValueOnce({ granted: false });
  await run();
  mocks.pick.mockResolvedValueOnce({ granted: true, directoryUri: "content://cloud.example/tree/id" });
  await run();
  expect(mocks.get).not.toHaveBeenCalled();
  expect(mocks.create).not.toHaveBeenCalled();
});

it("checks the owner before reads and again after a delayed response", async () => {
  await expect(page("other")).rejects.toThrow();
  expect(mocks.get).not.toHaveBeenCalled();
  mocks.get.mockImplementationOnce(async () => {
    mocks.auth.currentUser = null;
    return snapshot(fixtures(1));
  });
  await expect(run()).rejects.toThrow();
  expect(mocks.write).not.toHaveBeenCalled();
});

it("saves all pages of the selected range and keeps search pages bounded", async () => {
  const rows = fixtures(251);
  for (const t of rows) t.date = new Date("2026-12-10T00:00:00Z");
  mocks.get.mockResolvedValueOnce(snapshot(rows.slice(0, 250))).mockResolvedValueOnce(snapshot(rows.slice(250)));
  expect(await run()).toContain("251 transactions");
  expect(mocks.get.mock.calls[0][0]).toContainEqual(["uid", "==", "demo"]);
  expect(mocks.get.mock.calls[1][0]).toContain("fixture-249");
  expect(mocks.write.mock.calls[0][1].trim().split("\r\n")).toHaveLength(252);
  mocks.get.mockResolvedValueOnce(snapshot([]));
  await page("demo");
  expect(mocks.get.mock.calls[2][0]).toContain(50);
});
