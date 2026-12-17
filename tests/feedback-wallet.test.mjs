import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import WalletModal from "../app/(modals)/wallet-modal";
import { FeedbackContext } from "../hooks/use-feedback";
import { ExitContext } from "../hooks/use-draft-exit";
import { exitGate } from "../utils/navigation-policy";
import { createFeedback } from "../utils/feedback";

const env = vi.hoisted(() => ({ write: vi.fn(), back: vi.fn(), save: vi.fn() }));
vi.mock("@react-native-async-storage/async-storage", () => ({ default: { getItem: async () => null, setItem: env.write } }));
vi.mock("@/config/runtime", () => ({ localTools: () => null }));
vi.mock("@/context/auth-context", () => ({ useAuth: () => ({ user: { uid: "synthetic" } }) }));
vi.mock("@/context/wallet-feed", () => ({ useWallets: () => ({ data: [] }) }));
vi.mock("@/services/wallet-service", () => ({ createWalletRequestId: () => "same-request", createOrUpdateWallet: env.save }));
vi.mock("expo-router", () => ({ useLocalSearchParams: () => ({}), useNavigation: () => ({ isFocused: () => true, goBack: env.back }) }));
vi.mock("react-native", () => ({ ScrollView: "Scroll" }));
vi.mock("@/components/ui/theme", () => ({ Label: "Label", ThemeProvider: "Theme" }));
vi.mock("@/components/ui/surfaces", () => ({ Header: "Header", Screen: "Screen" }));
vi.mock("@/components/ui/controls", () => ({ Field: "Field", Button: "Button" }));
vi.mock("@/components/ui/notice", () => ({ InlineNotice: "Notice" }));
vi.mock("@/components/ledger", () => ({ Picker: "Picker", inset: {}, section: {} }));
vi.mock("@/components/image-upload", () => ({ default: "Upload" }));
vi.mock("@/utils/analytics", () => ({ walletCurrency: () => null }));

it("holds success through delayed wallet acknowledgement and retries an interrupted result with the same request", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const store = createFeedback("synthetic");
  const gate = exitGate();
  let tree, settle, attempt;
  env.write.mockResolvedValue(undefined);
  env.save.mockImplementation(() => new Promise(resolve => { settle = resolve; }));
  try {
    await act(async () => { tree = create(h(FeedbackContext.Provider, { value: store },
      h(ExitContext.Provider, { value: gate }, h(WalletModal)))); });
    const press = () => tree.root.findByProps({ label: "Create wallet" }).props.onPress();
    await act(async () => { await press(); });
    expect(tree.root.findByType("Notice").props.message).toMatch(/wallet name/);
    await act(async () => {
      tree.root.findByType("Field").props.onChangeText("Travel");
      tree.root.findByType("Picker").props.onChange("INR");
    });
    await act(async () => { attempt = press(); void press(); });
    expect(env.save).toHaveBeenCalledTimes(1);
    expect(gate.request()).toBe("block");
    expect(tree.root.findByType("Notice").props.kind).toBe("pending");
    expect(store.snapshot().toast).toBeUndefined();
    await act(async () => { settle({ success: false, msg: "Save status unknown" }); await attempt; });
    expect(tree.root.findByType("Field").props.value).toBe("Travel");
    expect(tree.root.findByType("Notice").props.message).toMatch(/before retrying/);
    expect(store.snapshot().toast).toBeUndefined();
    expect(env.back).not.toHaveBeenCalled();
    await act(async () => { attempt = press(); });
    expect(env.save.mock.calls.map(call => call[1])).toEqual(["same-request", "same-request"]);
    await act(async () => { settle({ success: true }); await attempt; });
    expect(env.write).toHaveBeenLastCalledWith("pending-wallet-v1.synthetic", "");
    expect(store.snapshot().toast?.message).toBe("Wallet created");
    expect(env.back).toHaveBeenCalledTimes(1);
    expect(gate.request()).toBe("leave");
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
