import { DeviceLock } from "../context/device-lock";
import { Access } from "../components/auth-screen";
import Transaction from "../app/(modals)/transaction-modal";
import { Help } from "../components/help";
import { Button } from "../components/ui/controls";
import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { it, expect, vi } from "vitest";
import { AccountVisibility, PreferencesProvider, usePreferences } from "../context/preferences";
import { Picker } from "../components/ledger";
import { ExitContext } from "../hooks/use-draft-exit";
import { exitGate } from "../utils/navigation-policy";
import { PasswordForm, RecoveryForm } from "../components/account-credentials";
import { EditProfile, Profile, Settings, More } from "../components/account";
import { Exchange, Search } from "../components/discovery";
import { ThemeProvider, useColors } from "../components/ui/theme";
import { TransactionRow } from "../components/ui/finance";
import { themes } from "../components/ui/tokens";
const tx=vi.hoisted(()=>({login:vi.fn(),signUp:vi.fn(),save:vi.fn(),back:vi.fn(),type:"income"}));
vi.mock("@/context/auth-context",()=>({useAuth:()=>({login:tx.login,signUp:tx.signUp,user:{uid:"fixture"}})}));
vi.mock("@/context/wallet-feed",()=>({useWallets:()=>({error:tx.error,retry:tx.retry,data:[{id:"one",uid:"fixture",name:"Main",currencyCode:"INR",
  amount:100,amountMinorUnits:10000,moneyVersion:2,currencyOrigin:"created-v1"}]})}));
vi.mock("@/constants/data",()=>({expenseCategories:{food:{label:"Food",value:"food"}},transactionTypes:[]}));
vi.mock("@/services/transaction-service",()=>({createTransactionId:()=>"fixed",createOrUpdateTransaction:tx.save}));
vi.mock("expo-router",()=>({useLocalSearchParams:()=>({type:tx.type}),useNavigation:()=>({goBack:tx.back,isFocused:()=>true})}));
vi.mock("@react-native-community/datetimepicker",()=>({default:"Date"}));

const native = vi.hoisted(() => ({ dismiss: vi.fn(), focus: vi.fn() }));
vi.mock("react-native", () => ({
  AppState: { addEventListener: (_, fn) => { native.app = fn; return { remove: vi.fn() }; } },
  ActivityIndicator: "Spinner", Keyboard: { dismiss: native.dismiss }, AccessibilityInfo: { setAccessibilityFocus: native.focus },
  findNodeHandle: v => v?.tag, Platform: { OS: "android" }, KeyboardAvoidingView: "Avoid", Modal: "Modal",
  Text: "Text", TextInput: "Input", Pressable: "Pressable", View: "View", ScrollView: "Scroll", Switch: "Switch",
  StyleSheet: {}, useColorScheme: () => "dark", useWindowDimensions: () => ({ width: 320, fontScale: 2 }),
}));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "Safe" }));
vi.mock("expo-image", () => ({ Image: "Image" }));
vi.mock("expo-constants", () => ({ default: { expoConfig: { version: "1.0.0" } } }));
vi.mock("expo-font", () => ({ useFonts: () => [false] }));
vi.mock("@expo-google-fonts/inter/400Regular", () => ({ Inter_400Regular: 1 }));
vi.mock("@expo-google-fonts/inter/600SemiBold", () => ({ Inter_600SemiBold: 2 }));
vi.mock("react-native-reanimated", () => ({ default: { View: "Animated" },useSharedValue:value=>({value}),useAnimatedStyle:fn=>fn(),withTiming:v=>v }));
vi.mock("../components/ui/motion", () => ({
  enter: undefined, reflow: undefined, useMotionPolicy: () => ({ reduced: false }), useSelection: () => vi.fn(), usePressFeedback: () => ({ tick: vi.fn() }),
}));
vi.mock("../components/dashboard", () => ({ Row: () => null }));
vi.mock("@shopify/flash-list", () => ({ FlashList: ({ ListHeaderComponent }) => ListHeaderComponent }));
vi.mock("@/utils/styling", () => ({ verticalScale: n => n }));
vi.mock("phosphor-react-native", () => ({
  ArrowLeft: "i", ArrowUpRight: "i", CaretRight: "i", ChartBar: "i", ShieldCheck:"i", SignOut:"i", Info:"i",Question:"i", FileArrowDown: "i",
  GearSix: "i", MagnifyingGlass: "i", Percent: "i", UsersThree: "i", Wallet: "i",
}));

function Display() {
  return h("Display", { canvas: useColors().canvas },
    h(Settings, { back: vi.fn() }),
    h(More, { user: { name: "Test", email: "test@example.invalid" }, go: vi.fn() }),
    h(TransactionRow, { minor: 500, currency: "USD", direction: "expense", title: "Coffee", detail: "Today" }));
}
function App() {
  return h(ThemeProvider, { scheme: usePreferences().scheme }, h(Display));
}

it("propagates appearance and masks financial content in visible and accessibility text", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const storage = { getItem: async () => null, setItem: vi.fn(async () => {}) };
  let tree;
  try {
    await act(async () => {
      tree = create(h(PreferencesProvider, { storage },
        h(AccountVisibility, { storage, uid: "demo" }, h(App))));
    });
    const text = () => JSON.stringify(tree.toJSON());
    expect(text()).toContain("Open profile, Test");
    expect(text()).toContain("Security and privacy");
    expect(text()).not.toContain("Local PIN unavailable");
    await act(async()=>tree.root.findByProps({accessibilityLabel:"Security details"}).props.onPress());
    expect(text()).toContain("Search transactions");
    expect(text()).toContain("Local PIN unavailable");
    expect(text()).not.toContain("Enable PIN");
    expect(text()).toContain("About Finote");
    expect(text()).not.toContain('"accessibilityLabel":"Wallets"');
    expect(text()).not.toContain('"accessibilityLabel":"Statistics"');
    expect(text()).toContain("Export transactions");
    expect(text()).toContain("USD 5.00");
    const segments = tree.root.findAllByType("Pressable").filter(n => n.props.accessibilityRole === "radio");
    expect(segments[1].props.style({pressed:true}).backgroundColor).toBeUndefined();
    await act(async()=>segments.forEach((item,i)=>item.props.onLayout({
      nativeEvent:{layout:{x:4,y:i*48,width:160,height:48}},
    })));
    const highlight=tree.root.findByProps({testID:"segment-highlight"});
    for(const i of [1,2,0,1]){
      await act(async()=>segments[i].props.onPress());
      expect(tree.root.findAllByProps({testID:"segment-highlight"})).toEqual([highlight]);
      expect(segments.filter(item=>item.props.accessibilityState.checked)).toEqual([segments[i]]);
      expect(segments[i].props.style({pressed:true}).backgroundColor).toBeUndefined();
    }
    expect(tree.root.findByType("Display").props.canvas).toBe(themes.light.canvas);
    const privacy = tree.root.findAllByType("Switch").find(n => n.props.accessibilityLabel === "Hide financial amounts");
    expect(privacy.props.thumbColor).toBe(themes.light.surface);
    expect(privacy.props.trackColor.true).toBe(themes.light.action);
    await act(async () => privacy.props.onValueChange(true));
    expect(text()).not.toContain("USD 5.00");
    expect(text()).toContain("Coffee, Today, expense, Hidden");
  } finally {
    act(() => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

it("labels search, marks stale exchange timestamps and presents retry on failure", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const quote = async () => ({ received: Date.now(), updated: Date.UTC(2020, 0, 1),
    rates: [{ code: "INR", value: 80 }] });
  const rates = load => h(Exchange, { back: vi.fn(), load, sources: ["USD"] });
  let tree;
  try {
    await act(async () => {
      tree = create(h(Search, { uid: "a", wallets: [], back: vi.fn(), get: async () => ({ items: [] }) }));
    });
    expect(tree.root.findByType("Input").props.accessibilityLabel).toBe("Find transactions");
    await act(async () => tree.update(rates(quote)));
    expect(JSON.stringify(tree.toJSON())).toContain("Stale rate");
    expect(JSON.stringify(tree.toJSON())).toContain("2020-01-01T00:00:00.000Z");
    await act(async () => tree.update(rates(async () => { throw new Error("private request"); })));
    expect(JSON.stringify(tree.toJSON())).toContain("Try again");
    expect(JSON.stringify(tree.toJSON())).not.toContain("private request");
  } finally {
    act(() => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

it("dismisses the keyboard and returns accessibility focus to the picker after Android Back", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", callback => { callback(); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  let tree;
  try {
    await act(async () => {
      tree = create(h(Picker, { label: "Currency", value: "USD", options: [{ id: "USD", name: "USD" }],
        onChange: vi.fn() }), { createNodeMock: () => ({ tag: 47 }) });
    });
    await act(async () => tree.root.findByType("Pressable").props.onPress());
    expect(native.dismiss).toHaveBeenCalledOnce();
    await act(async () => tree.root.findByType("Modal").props.onRequestClose());
    expect(native.focus).toHaveBeenCalledWith(47);
    expect(tree.root.findAllByType("Modal")).toHaveLength(0);
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
it("blocks rapid identical actions but allows an immediate reversal", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const onPress = vi.fn();
  const button = label => h(Button, { label, onPress });
  let tree;
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  try {
    await act(async () => { tree = create(button("Hide")); });
    const press = () => tree.root.findByType("Pressable").props.onPress();
    press();
    press();
    expect(onPress).toHaveBeenCalledOnce();
    await act(async () => tree.update(button("Show")));
    press();
    expect(onPress).toHaveBeenCalledTimes(2);
    now.mockReturnValue(1500);
    press();
    expect(onPress).toHaveBeenCalledTimes(3);
  } finally {
    now.mockRestore();
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
const identity = { uid: "private-id", name: "Test", email: "test@example.invalid", passwordLinked: true, emailVerified: false };
async function renderAccount(component, props, verify) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const gate = exitGate();
  const back = vi.fn();
  let tree;
  try {
    await act(async () => {
      tree = create(h(ThemeProvider, { scheme: "dark" }, h(ExitContext.Provider, { value: gate },
        h(component, { user: identity, back, ...props }))));
    });
    const field = label => tree.root.findAllByType("Input").find(node => node.props.accessibilityLabel === label).props;
    const action = label => tree.root.findAllByType(Button).find(node => node.props.label === label).props;
    const press = label => tree.root.findAllByType("Pressable").find(node => node.props.accessibilityLabel === label).props;
    await verify({ tree, press, gate, back, field, action, text: () => JSON.stringify(tree.toJSON()) });
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
}
it("keeps a name draft on cancel and failure, blocking duplicate submissions and pending exits", async () => {
  const ack = Promise.withResolvers();
  const save = vi.fn(() => ack.promise);
  await renderAccount(EditProfile, { save }, async ({ gate, back, action, field, text }) => {
    expect(action("Save name").disabled).toBe(true);
    await act(async () => field("Display name").onChangeText("   "));
    expect(action("Save name").disabled).toBe(true);
    await act(async () => field("Display name").onChangeText("Updated"));
    expect(gate.request()).toBe("ask");
    gate.decide(false);
    const submit = action("Save name").onPress;
    await act(async () => { void submit(); void submit(); });
    expect(save).toHaveBeenCalledOnce();
    expect(gate.request()).toBe("block");
    await act(async () => ack.resolve(false));
    expect(text()).toContain("Save unconfirmed");
    expect(field("Display name").value).toBe("Updated");
    expect(back).not.toHaveBeenCalled();
    save.mockResolvedValueOnce(true);
    await act(async () => action("Save name").onPress());
    expect(back).toHaveBeenCalledOnce();
    expect(gate.dirty).toBe(false);
  });
});
it("provides recovery guidance without exposing internal identifiers or offering deletion", async () => {
  await renderAccount(Profile, { logout: vi.fn(), go: vi.fn() }, ({ text }) => {
    expect(text()).toContain(identity.email);
    expect(text()).toContain("Email not verified");
    expect(text()).toContain("Account deletion is unavailable");
    expect(text()).not.toContain(identity.uid);
    expect(text()).not.toContain("Delete account");
  });
});
it("does not offer password changes without a linked password", async () => {
  await renderAccount(Profile, { user: { ...identity, passwordLinked: false } }, ({ text }) => {
    expect(text()).not.toContain("Change password");
    expect(text()).toContain("unavailable for this sign-in method");
  });
});
it("secures inputs, clears background and submitted credentials, and waits for password acknowledgement", async () => {
  const ack = Promise.withResolvers();
  const update = vi.fn(() => ack.promise);
  await renderAccount(PasswordForm, { update }, async ({ gate, field, back, action, text }) => {
    const fill = async repeat => act(async () => {
      field("Current password").onChangeText("current");
      field("New password").onChangeText("Cedar9River");
      field("Confirm new password").onChangeText(repeat);
    });
    expect(field("Current password").secureTextEntry).toBe(true);
    await fill("different");
    await act(async () => action("Update password").onPress());
    expect(text()).toContain("do not match");
    expect(update).not.toHaveBeenCalled();
    await act(async () => action("Show current password").onPress());
    expect(field("Current password").secureTextEntry).toBe(false);
    await act(async () => native.app("background"));
    expect(field("Current password").secureTextEntry).toBe(true);
    expect(field("New password").value).toBe("");
    await fill("Cedar9River");
    const submit = action("Update password").onPress;
    await act(async () => { void submit(); void submit(); });
    expect(gate.request()).toBe("block");
    expect(field("Current password").value).toBe("");
    expect(update).toHaveBeenCalledOnce();
    expect(back).not.toHaveBeenCalled();
    await act(async () => ack.resolve({ success: true }));
    expect(back).toHaveBeenCalledOnce();
    expect(gate.dirty).toBe(false);
  });
});
it("makes a single recovery request and never promises delivery", async () => {
  const ack = Promise.withResolvers();
  const request = vi.fn(() => ack.promise);
  await renderAccount(RecoveryForm, { request }, async ({ field, action, text }) => {
    await act(async () => action("Request reset link").onPress());
    expect(request).not.toHaveBeenCalled();
    await act(async () => field("Email address").onChangeText(identity.email));
    const submit = action("Request reset link").onPress;
    await act(async () => { void submit(); void submit(); });
    expect(request).toHaveBeenCalledOnce();
    await act(async () => ack.resolve({ success: true }));
    expect(text()).toContain("Delivery is not confirmed");
    expect(text()).not.toContain(identity.email);
  });
});
it("loads separate mask settings and keeps amounts out of accessible labels after switching back", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const values = new Map();
  const storage = { getItem: async key => values.get(key) ?? null, setItem: async (key, value) => values.set(key, value) };
  const app = uid => h(PreferencesProvider, { storage }, h(AccountVisibility, { uid, storage }, h(App)));
  let tree;
  try {
    await act(async () => { tree = create(app("one")); });
    await act(async () => tree.root.findByProps({ accessibilityLabel: "Hide financial amounts" }).props.onValueChange(true));
    await act(async () => tree.update(app("two")));
    expect(JSON.stringify(tree.toJSON())).toContain("USD 5.00");
    await act(async () => tree.update(app("one")));
    expect(JSON.stringify(tree.toJSON())).not.toContain("USD 5.00");
    expect([...values.values()]).toEqual(["true"]);
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

it("routes the native Profile press and releases a failed password attempt for retry", async () => {
  const go = vi.fn();
  await renderAccount(Profile, {go}, async ({press}) => {
    await act(async () => press("Change password").onPress());
    expect(go).toHaveBeenCalledWith("password");
  });
  const update = vi.fn().mockResolvedValueOnce({success:false,msg:"Reconnect"}).mockResolvedValue({success:true});
  await renderAccount(PasswordForm,{update}, async ({press,field,text,back}) => {
    for (const attempt of [1,2]) {
      await act(async () => {
        field("Current password").onChangeText("current");
        for (const label of ["New password","Confirm new password"]) field(label).onChangeText("Cedar9River");
      });
      await act(async () => {
        if (attempt === 1) press("Update password").onPress();
        else await field("Confirm new password").onSubmitEditing();
      });
      expect(update).toHaveBeenCalledTimes(attempt);
      if (attempt === 1) expect(text()).toContain("Reconnect");
    }
    expect(back).toHaveBeenCalledOnce();
  });
});

it("searches offline article content and expands accessible instructions",async()=>{
  await renderAccount(Help,{},async({press,field,text})=>{
    expect(text()).toContain("Create an account");
    expect(field("Search help").placeholder).toMatch(/wallets/);
    await act(async()=>field("Search help").onChangeText("external cameras"));
    expect(text()).not.toContain("Create an account");
    await act(async()=>press("Screen capture, expand").onPress());
    expect(text()).toContain("cannot stop external cameras");
    expect(text()).toContain('"showsVerticalScrollIndicator":false');
    expect(text()).toContain('"showsHorizontalScrollIndicator":false');
  });
});

for(const type of ["income","expense"]) it("counts primary "+type+" actions and sends exact acknowledged amount",async()=>{
  tx.type=type;
  tx.save.mockResolvedValue({success:true});
  vi.stubGlobal("requestAnimationFrame",callback=>{callback();return 1;});
  vi.stubGlobal("cancelAnimationFrame",vi.fn());
  await renderAccount(Transaction,{},async({field,press,gate})=>{
    let taps=0;
    const tap=async label=>{await act(async()=>press(label).onPress());taps++;};
    expect(gate.dirty).toBe(false);
    await act(async()=>field("Amount INR").onFocus({}));
    taps++;
    await act(async()=>field("Amount INR").onChangeText("0.29"));
    expect(gate.request()).toBe("ask");
    gate.decide(false);
    if(type==="expense"){
      await tap("Expense category, Choose, change");
      await tap("Food");
    }
    await tap("Save "+type);
    expect(taps).toBe(type==="expense"?4:2);
    expect(tx.save).toHaveBeenCalledWith(expect.objectContaining({type,amount:0.29,walletId:"one",currencyCode:"INR"}),"fixed");
    expect(gate.dirty).toBe(false);
  });
});

it("allows an existing short password on sign in and rejects it during registration",async()=>{
  for(const register of [false,true]){
    tx.login.mockResolvedValue({success:true});
    await renderAccount(Access,{register},async({action,field,text})=>{
      await act(async()=>{
        if(register) field("Display name").onChangeText("Sample");
        field("Email address").onChangeText("test@example.invalid");
        field("Password").onChangeText("legacy");
      });
      expect(field("Password").secureTextEntry).toBe(true);
      await act(async()=>action(register?"Create account":"Sign in").onPress());
      expect(tx.login).toHaveBeenCalledOnce();
      expect(tx.signUp).not.toHaveBeenCalled();
      if(register) expect(text()).toContain("8 to 4096");
    });
  }
});

vi.mock("expo-linear-gradient",()=>({LinearGradient:()=>null}));

it("routes security and privacy separately and expands About",async()=>{
  const go=vi.fn();
  await renderAccount(More,{go,logout:vi.fn()},async({press,text})=>{
    await act(async()=>press("Security and privacy").onPress());
    expect(go).toHaveBeenCalledWith("security");
    await act(async()=>press("About Finote").onPress());
    expect(text()).toContain("Personal finance");
    expect(press("Sign out").accessibilityRole).toBe("button");
  });
});

it("warns for delayed locking and keeps lab status out of Settings",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const storage={getItem:async()=>null,setItem:vi.fn()};
  const render=delay=>h(PreferencesProvider,{storage},h(AccountVisibility,{storage,uid:"demo"},
    h(DeviceLock.Provider,{value:{delay,capture:"Synthetic diagnostics",configure:vi.fn()}},h(App))));
  let tree;
  try {
    await act(async()=>{tree=create(render(0));});
    for(const delay of [0,1,5,0]){
      await act(async()=>tree.update(render(delay)));
      const text=JSON.stringify(tree.toJSON());
      expect(text.includes("Anyone can reopen")).toBe(delay>0);
      expect(text).not.toContain("Synthetic diagnostics");
    }
  } finally {await act(async()=>tree?.unmount());vi.unstubAllGlobals();}
});

it("uses the same calendar day for picker, visible label and saved UTC date",async()=>{
  tx.type="income";
  tx.save.mockClear().mockResolvedValue({success:true});
  await renderAccount(Transaction,{},async({tree,field,action,text})=>{
    const dateButton=tree.root.findAllByType("Pressable").find(n=>n.props.accessibilityLabel?.startsWith("Date /"));
    await act(async()=>dateButton.props.onPress());
    // Model local midnight on January 15 at UTC+05:30 regardless of the host time zone.
    const picked=new Date("2026-01-14T18:30:00Z");
    picked.getFullYear=()=>2026; picked.getMonth=()=>0; picked.getDate=()=>15;
    await act(async()=>tree.root.findByType("Date").props.onChange({},picked));
    expect(text()).toContain("Jan 15, 2026");
    await act(async()=>field("Amount INR").onChangeText("0.29"));
    await act(async()=>action("Save income").onPress());
    expect(tx.save.mock.calls[0][0].date.toISOString()).toBe("2026-01-15T00:00:00.000Z");
  });
});

it("blocks pending exits, freezes the focused note and retains the exact draft for retry",async()=>{
  tx.type="income";
  tx.back.mockClear();
  const ack=Promise.withResolvers();
  tx.save.mockReset().mockReturnValueOnce(ack.promise).mockResolvedValue({success:true});
  await renderAccount(Transaction,{},async({field,action,press,gate,text})=>{
    await act(async()=>press("Add note").onPress());
    await act(async()=>{field("Amount INR").onChangeText("0.29");field("Note (optional)").onChangeText("Pending");});
    const submit=action("Save income").onPress;
    await act(async()=>{void submit();void submit();});
    expect(tx.save).toHaveBeenCalledOnce();
    expect(gate.request()).toBe("block");
    expect(field("Note (optional)").editable).toBe(false);
    await act(async()=>ack.resolve({success:false,msg:"internal transport detail"}));
    expect(text()).not.toContain("internal transport detail");
    expect(field("Amount INR").value).toBe("0.29");
    expect(field("Note (optional)").value).toBe("Pending");
    expect(tx.back).not.toHaveBeenCalled();
    await act(async()=>action("Save income").onPress());
    expect(tx.save.mock.calls[1]).toEqual(tx.save.mock.calls[0]);
    expect(tx.back).toHaveBeenCalledOnce();
  });
});

it("contains wallet listener errors and provides a local retry",async()=>{
  tx.error="private transport detail";
  tx.retry=vi.fn();
  try{
    await renderAccount(Transaction,{},async({action,text})=>{
      expect(text()).not.toContain(tx.error);
      await act(async()=>action("Retry loading wallets").onPress());
      expect(tx.retry).toHaveBeenCalledOnce();
    });
  } finally {delete tx.error;delete tx.retry;}
});
it("does not dismiss replacement navigation after an old submission resolves",async()=>{
  tx.type="income";
  const ack=Promise.withResolvers();
  tx.save.mockReset().mockReturnValue(ack.promise);
  tx.back.mockClear();
  await renderAccount(Transaction,{},async({action,field,gate})=>{
    await act(async()=>field("Amount INR").onChangeText("0.29"));
    await act(async()=>{void action("Save income").onPress();});
    expect(gate.pending).toBe(true);
  });
  await renderAccount(Transaction,{},async({gate,field})=>{
    await act(async()=>ack.resolve({success:true}));
    expect(tx.back).not.toHaveBeenCalled();
    expect(gate.pending).toBe(false);
    expect(field("Amount INR").value).toBe("");
  });
});
